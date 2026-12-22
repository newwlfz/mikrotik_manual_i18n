/**
 * The planner's unit model, shared with `verify`.
 *
 * A page is "pending" when at least one *unit* is still English: a prose block,
 * a half-English admonition, or a heading `verify` also counts as debt. The
 * translate planner and the structural verifier must use one definition, or a
 * page with no work is reported as a missing overlay forever (verify) while the
 * planner never queues it (translate).
 *
 * Keep this module free of repository state: callers pass the memory and the
 * keep-English context in, so `verify` can ask the same question without
 * starting a translation run.
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import {DEFAULT_TARGET_LOCALE, REPO} from './paths.mjs';
import {
  splitBlockSpans,
  normalize,
  fenceMask,
  codeParagraphs,
  isTranslatableProse,
  matchesEnglishOnly,
  englishOnlyMatch,
  naturalLanguageWords,
  longestNaturalWordRun,
  stripPolicyNames,
  tableRowsUntranslated,
} from './blocks.mjs';
import {splitAdmonitions, bodyParagraphs, isTranslatableAdmonition} from './admonitions.mjs';
import {splitTranslatableHeadingParts, isPlannableHeading} from './headings.mjs';
import {hasProse, parseTables} from './arg-tables.mjs';
import {lookupBlock} from './tm.mjs';
import {languageText} from './prose.mjs';
import {CJK} from './legacy.mjs';
import {matchPolicyBlock} from './policy-blocks.mjs';
import {scriptClassForLocale, scriptCount} from './scripts.mjs';
import {productNames} from './keep-english.mjs';

/** A body split into separators and addressable blocks (see `planParts`). */
export function planParts(body) {
  const parts = [];
  let cursor = 0;
  for (const span of splitBlockSpans(body)) {
    if (span.start > cursor) parts.push({kind: 'sep', value: body.slice(cursor, span.start)});
    parts.push({
      kind: 'text',
      value: body.slice(span.start, span.end),
      admonition: Boolean(splitAdmonitions(span.text)),
      code: span.code,
    });
    cursor = span.end;
  }
  if (cursor < body.length) parts.push({kind: 'sep', value: body.slice(cursor)});
  // Re-joining must reproduce the page exactly; a drift here would rewrite
  // whitespace on every translated page.
  if (parts.map((part) => part.value).join('') !== body) {
    throw new Error('planParts lost bytes');
  }
  return parts;
}

/** A complete admonition whose body (or title) carries a fenced code sample. */
export function isFencedAdmonition(block) {
  const parts = splitAdmonitions(block);
  return Boolean(parts && parts.tail !== '' && fenceMask(block).some(Boolean));
}

/**
 * An admonition whose body still carries English paragraph(s) next to Chinese.
 *
 * The unit is the whole container: sending the mixed text makes the model return
 * one consistent translation, and `processItem` stores it under the English
 * source block, so `apply` can replace the mixed container.
 */
export function isPartlyEnglishAdmonition(text) {
  const parts = splitAdmonitions(text);
  if (!parts || !parts.tail) return false;
  const english = (value) => {
    const flat = String(value).replace(/\s+/g, ' ').trim();
    if (!flat || CJK.test(languageText(flat))) return false;
    return (flat.match(/[A-Za-z]{2,}/g) || []).length >= 5;
  };
  // A command sample inside the warning is not prose. Counting it would make
  // every translated fenced admonition look "partly English" forever, so each
  // run would re-send it.
  const code = codeParagraphs(parts.body);
  return (
    bodyParagraphs(parts.body).some((paragraph) => !code.has(paragraph) && english(paragraph)) ||
    english(parts.title || '')
  );
}

/**
 * `planParts`, with argument tables kept whole.
 *
 * `<ArgTable>`/`<ArgTableRow>` descriptions are prose inside a JSX element:
 * the block-level prose test sees a `<` and calls the whole table structure,
 * so every description stayed English forever while the page was reported
 * `full`. The row text is the only translatable part; the tags (and the
 * `arg`/`typ` attributes) are structure and must never reach the model.
 *
 * The ordinary splitter cuts on line breaks, which also cuts a row whose
 * `typ` attribute spans lines, so the table cannot be reassembled from its
 * fragments. A table region is therefore emitted here as its exact sequence:
 * header/tags as structure parts and each row description as one marked text
 * part. Everything outside a table goes through `planParts` unchanged, and
 * re-joining the result reproduces the body byte for byte.
 */
export function planPartsWithTables(body) {
  const source = String(body ?? '');
  const tables = parseTables(source);
  if (tables.length === 0) return planParts(source);
  const parts = [];
  let cursor = 0;
  for (const table of tables) {
    if (table.start > cursor) parts.push(...planParts(source.slice(cursor, table.start)));
    parts.push({kind: 'text', value: source.slice(table.start, table.headerEnd)});
    let at = table.headerEnd;
    for (const row of table.rows) {
      if (row.start > at) parts.push({kind: 'text', value: source.slice(at, row.start)});
      parts.push({kind: 'text', value: row.open});
      if (row.text) {
        parts.push({kind: 'text', value: source.slice(row.start + row.open.length, row.start + row.open.length + row.text.length), tableCell: 'arg-table-row'});
      }
      if (row.close) parts.push({kind: 'text', value: row.close});
      at = row.end;
    }
    if (table.end > at) parts.push({kind: 'text', value: source.slice(at, table.end)});
    cursor = table.end;
  }
  if (cursor < source.length) parts.push(...planParts(source.slice(cursor)));
  if (parts.map((part) => part.value).join('') !== source) {
    throw new Error('planPartsWithTables lost bytes');
  }
  return parts;
}

/** Text segments of a body that are still English prose (fence-aware). */
export function pendingSegments(body, {locale = DEFAULT_TARGET_LOCALE, englishOnly = null} = {}) {
  const policyEntries = englishOnly ?? englishOnlyEntries();
  // A heading verify would report as English debt is a unit of its own, even
  // when it is one token (`isTranslatableProse` rejects `## Configuration` and
  // the unconfigured `## History` alike). Split it off before the gate so a
  // glued paragraph is not re-sent with it; lib/headings.mjs delegates to
  // verify's own `isTranslatableHeading`, so the two gates cannot diverge.
  const parts = splitTranslatableHeadingParts(planPartsWithTables(body), {locale});
  const indices = [];
  const blocks = [];
  const admonitions = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.kind === 'sep') continue;
    // A fenced block is code, never a translation unit; `planParts` guarantees a
    // part never mixes code with prose.
    if (part.code) continue;
    const text = part.value;
    // A table-cell text part carries no tags: the row element stayed in the
    // surrounding structure parts. Parameter values and enum spellings
    // (`managed`, `yes/no`, `BGP VPLS`) are not prose and stay English; a
    // description sentence is a normal unit.
    if (part.tableCell) {
      if (hasProse(text)) {
        indices.push(i);
        blocks.push(text);
      }
      continue;
    }
    // A table where only some rows were translated still contains Han
    // characters, so the prose test below answers "already Chinese" and the
    // remaining English rows are never planned again. Count the English rows
    // instead: parameter tables stay deliberately English, everything else is
    // judged row by row, so an untranslated row cannot hide behind a
    // translated sibling.
    if (tableRowsUntranslated(text, {names: policyNames(locale)}).length > 0) {
      indices.push(i);
      blocks.push(text);
      continue;
    }
    // An admonition that already carries target text and whose remaining
    // English is terminology (no phrase: `WAN 端口`, `DHCP Client`,
    // `client hello`) is done. The strict residual rule below would queue it
    // forever: the model has nothing to translate and answers with the input.
    if (admonitionResidualIsTerminology(text, {locale, englishOnly: policyEntries})) continue;
    // A block that already carries target-script text and whose only remaining
    // English is policy wording (product/platform names, glossary terms) is
    // done. Queueing it made the model answer with the same mixed text on every
    // batch, and the page never converged.
    if (residualEnglishIsPolicy(text, {locale, englishOnly: policyEntries})) continue;
    // A half-English admonition is invisible to `isTranslatableProse` (the part
    // already contains Chinese), so the very warning that `verify` reports could
    // never be queued. Treat it as a unit to translate as a whole.
    // The heading test is verify's own verdict: `must_translate` is a data
    // decision made before every exemption, and an unconfigured but translatable
    // single-token heading is accepted too. Exempt/translated headings return
    // false and are never emitted as units.
    if (
      !isTranslatableProse(text) &&
      !isPartlyEnglishAdmonition(text) &&
      !isPlannableHeading(text, {locale}) &&
      // `config/force-translate.yml` is the operator override: a notation-shaped
      // line that is really a label ("Read-only values:") is queued anyway.
      // Without this, the planner skipped it while `verify` counted it as
      // English debt, so the release gate could never pass.
      !forcedBlocks().has(normalize(text))
    ) {
      continue;
    }
    indices.push(i);
    blocks.push(text);
    // Admonitions are counted apart from prose so a run can say how many warning
    // bodies are waiting, instead of hiding them inside the block total.
    if (isTranslatableAdmonition(text)) admonitions.push(text);
  }
  return {parts, indices, blocks, admonitions};
}

/**
 * Blocks that stay English on purpose.
 *
 * `forced` wins over everything (config/force-translate.yml), then the
 * documented intentional-English sources: prefix list, keep-English ledger,
 * page patch and an identity memory entry ("technical notation, keep English").
 * A fenced admonition is never notation: it carries prose and a command sample,
 * so an identity entry for it is a failed earlier attempt, not a decision.
 */
export function deliberatelyEnglishReason(
  block,
  {
    forced = new Set(),
    englishOnly = [],
    locks = new Set(),
    tm = null,
    patch = null,
    section = '',
    locale = DEFAULT_TARGET_LOCALE,
  } = {},
) {
  const key = normalize(block);
  if (forced.has(key)) return null;
  // A policy block (config/policy-blocks.yml) is never "deliberately English":
  // an identity memory entry or a lock may only say the model repeated the
  // input, and accepting that would ship the legal notice untranslated. The
  // planner skips it separately once the policy's own check is satisfied.
  if (matchPolicyBlock(block, {section})) return null;
  const policy = englishOnlyMatch(block, englishOnly, {names: policyNames(locale)});
  if (policy) return policy.rule;
  if (isFencedAdmonition(block)) return null;
  if (patch && patch.keepEnglish.has(key)) return 'page-patch';
  // A mixed table is not deliberately English. An identity entry or a lock was
  // taken when the model repeated the whole table, but the rows that stayed
  // English are still prose: honouring the entry would hide them forever.
  if (tableRowsUntranslated(block, {names: policyNames(locale)}).length > 0) return null;
  if (locks.has(key)) return 'keep-english-lock';
  if (!tm) return null;
  const value = lookupBlock(tm, block);
  return value !== null && normalize(value) === normalize(block) ? 'tm-identity' : null;
}

/**
 * Boolean form of `deliberatelyEnglishReason`.
 *
 * The reason string is the audit trail: a skip without one is a bug the
 * planner's ledger reports as `unidentified`, never a silent success.
 */
export function isDeliberatelyEnglish(block, options = {}) {
  return deliberatelyEnglishReason(block, options) !== null;
}

/** `config/force-translate.yml` blocks, read once per process. */
let forcedCache = null;
export function forcedBlocks() {
  if (forcedCache) return forcedCache;
  const file = path.join(REPO, 'config/force-translate.yml');
  const parsed = fs.existsSync(file) ? YAML.parse(fs.readFileSync(file, 'utf8')) || {} : {};
  forcedCache = new Set((parsed.blocks || []).map((block) => normalize(String(block))));
  return forcedCache;
}

// ---------------------------------------------------------------------------
// Deliberately-English data and residual policy names
// ---------------------------------------------------------------------------

let englishOnlyConfigCache = null;

/**
 * `config/english-only-blocks.yml`, read once per process.
 *
 * `prefixes` is the block policy shared with `verify` and the description
 * rules; `policy-words` is the short list of product/platform designations that
 * may survive inside an otherwise translated block (`Windows`, `Linux`, ...).
 * Both are data: a new notation class or platform name is added to the YAML.
 */
function englishOnlyConfig() {
  if (englishOnlyConfigCache) return englishOnlyConfigCache;
  const file = path.join(REPO, 'config/english-only-blocks.yml');
  let parsed = {};
  try {
    parsed = fs.existsSync(file) ? YAML.parse(fs.readFileSync(file, 'utf8')) || {} : {};
  } catch {
    parsed = {};
  }
  const list = (value) =>
    (Array.isArray(value) ? value : []).filter(
      (entry) => entry !== null && entry !== undefined,
    );
  englishOnlyConfigCache = {
    prefixes: list(parsed.prefixes),
    policyWords: (Array.isArray(parsed['policy-words']) ? parsed['policy-words'] : [])
      .map((word) => String(word).trim())
      .filter(Boolean),
  };
  return englishOnlyConfigCache;
}

/** The `prefixes` policy entries (literal prefixes and `re:` patterns). */
export function englishOnlyEntries() {
  return englishOnlyConfig().prefixes;
}

/** The `policy-words` designations that may stay English inside a translation. */
export function englishOnlyPolicyWords() {
  return englishOnlyConfig().policyWords;
}

const policyNameCache = new Map();

/**
 * Names that may remain in English inside an otherwise translated block.
 *
 * Two data sources, no code list:
 *   - glossary self-mappings (`RouterOS`, `VLAN`, hardware models, ...): the
 *     locale's own statement that the English spelling is the agreed wording;
 *   - `english-only-blocks.yml#policy-words`: platform/product designations
 *     that are not glossary terms (`Windows`, `Linux`, `CPE`, ...).
 * Longest first, so `CPE RouterMode` is removed before `CPE`.
 */
export function policyNames(locale = DEFAULT_TARGET_LOCALE) {
  const key = locale || DEFAULT_TARGET_LOCALE;
  if (policyNameCache.has(key)) return policyNameCache.get(key);
  const names = new Set(englishOnlyPolicyWords());
  for (const name of productNames(key).products || []) names.add(name);
  const list = [...names].filter(Boolean).sort((left, right) => right.length - left.length);
  policyNameCache.set(key, list);
  return list;
}

/** Does `text` carry text in the locale's own writing system? */
export function targetScriptPresent(text, locale = DEFAULT_TARGET_LOCALE) {
  const value = String(text ?? '');
  const script = scriptClassForLocale(locale);
  if (scriptCount(value, script) > 0) return true;
  // CJK punctuation (`（）：。`) is target-script evidence even without a Han
  // character: `（Windows）` is a Chinese wrapper around an English name.
  return script === 'CJK' && /[\u3000-\u303f\uff00-\uffef]/.test(value);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Is a block that already carries target text finished?
 *
 * Removes every policy name (whole-token, case-insensitive) and asks whether an
 * ordinary English word is left. `本设备支持 Windows。` and `（Windows）` are
 * done; `使用 Windows 配置 interface` is not (`interface` is not policy).
 * A block with no target text at all is never skipped: it is either real
 * English or notation, which `isTranslatableProse` decides.
 */
export function residualEnglishIsPolicy(
  block,
  {locale = DEFAULT_TARGET_LOCALE, englishOnly = null} = {},
) {
  const text = String(block ?? '');
  if (!text.trim()) return false;
  const names = policyNames(locale);
  if (matchesEnglishOnly(text, englishOnly ?? englishOnlyEntries(), {names})) return true;
  if (!targetScriptPresent(text, locale)) return false;
  let rest = text;
  for (const name of names) {
    if (name.length < 2) continue;
    rest = rest.replace(
      new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`, 'gi'),
      ' ',
    );
  }
  return naturalLanguageWords(rest).length === 0;
}

/**
 * Why a block counts as deliberately English, for the gate and its audit.
 *
 * One verdict object instead of two independent booleans: `intentional` is the
 * historical decision, `rule` is the policy id that produced it, and
 * `unidentified` is the fail-closed case (a match that cannot name its rule).
 * `verify` treats `unidentified` as debt and counts it, so it can never be
 * mistaken for a clean policy skip.
 */
export function intentionalEnglishVerdict(
  text,
  {englishOnly = [], locale = DEFAULT_TARGET_LOCALE} = {},
) {
  const names = policyNames(locale);
  const match = englishOnlyMatch(text, englishOnly, {names});
  if (match?.rule) return {intentional: true, rule: match.rule, unidentified: false};
  if (matchesEnglishOnly(text, englishOnly, {names})) {
    return {intentional: false, rule: null, unidentified: true};
  }
  return {intentional: false, rule: null, unidentified: false};
}

/**
 * Is one line of a block notation rather than language?
 *
 * Used only to decide whether a short English-only unit inside an already
 * translated admonition is a sentence. A table row, a heading, a list item that
 * is a `key: value` pair or a couple of words, and a bare `key: value` line are
 * notation; an ordinary prose line is not.
 */
function isNotationLine(line, names) {
  const text = String(line ?? '').trim();
  if (!text) return true;
  if (/^\|/.test(text)) return true;
  if (/^#{1,6}\s/.test(text)) return true;
  const item = /^(?:[-*+]|\d+[.)])\s+(.*)$/.exec(text);
  const value = item ? item[1].trim() : text;
  const pair = /^([^:\n]+):\s*(.*)$/.exec(value);
  if (pair) {
    const keyTokens = pair[1].trim().split(/\s+/).filter(Boolean);
    const valueTokens = pair[2].trim().split(/\s+/).filter(Boolean);
    // `ip4 firewall: enabled;` is a config pair; `Note: this is important` is
    // a sentence whose first word happens to precede a colon.
    if (keyTokens.length <= 3 && valueTokens.length <= 2) return true;
  }
  if (item) return naturalLanguageWords(stripPolicyNames(value, names)).length <= 2;
  return false;
}

/**
 * Is a mixed admonition finished: target text present and no English phrase
 * left after the policy names are removed?
 *
 * The strict rule (`residualEnglishIsPolicy`) treats a single leftover word as
 * debt. Inside an admonition that is already translated that is too strict:
 * `DHCP Client`, `firewall: enabled`, `client hello` are terminology or config
 * values, and the model cannot improve them - it returned the same container
 * every batch until the page stalled (`model-kept-english-after-retry`). A run
 * of three or more consecutive English words, on the other hand, is a phrase or
 * a sentence that must still be translated, so it keeps the block pending.
 */
export function admonitionResidualIsTerminology(
  block,
  {locale = DEFAULT_TARGET_LOCALE, englishOnly = null} = {},
) {
  const parts = splitAdmonitions(block);
  if (!parts || parts.tail === '') return false;
  if (!targetScriptPresent(block, locale)) return false;
  const names = policyNames(locale);
  const entries = englishOnly ?? englishOnlyEntries();
  const code = codeParagraphs(parts.body);
  for (const unit of [parts.title, ...bodyParagraphs(parts.body)]) {
    const text = String(unit ?? '').trim();
    if (!text || code.has(text)) continue;
    // The container line is structure, not language.
    if (/^:::/.test(text)) continue;
    if (matchesEnglishOnly(text, entries, {names})) continue;
    const rest = stripPolicyNames(text, names);
    // Three consecutive words are a phrase or a sentence.
    if (longestNaturalWordRun(rest) >= 3) return false;
    // An English-only unit with three ordinary words in total is a sentence
    // too, even when identifiers break the run ("Add VLAN-10 to bridge1") -
    // unless every line is notation: a list item, a table row, a heading or a
    // `key: value` pair (`- ip4 firewall: enabled;`).
    if (
      !targetScriptPresent(text, locale) &&
      rest.split(/\s+/).filter(Boolean).length >= 3 &&
      text.split('\n').some((line) => line.trim() && !isNotationLine(line, names))
    ) {
      return false;
    }
  }
  return true;
}
