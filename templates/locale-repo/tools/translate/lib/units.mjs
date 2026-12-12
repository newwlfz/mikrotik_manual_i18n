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

import {REPO} from './paths.mjs';
import {
  splitBlockSpans,
  normalize,
  fenceMask,
  codeParagraphs,
  isTranslatableProse,
} from './blocks.mjs';
import {splitAdmonitions, bodyParagraphs, isTranslatableAdmonition} from './admonitions.mjs';
import {splitTranslatableHeadingParts, isPlannableHeading} from './headings.mjs';
import {lookupBlock} from './tm.mjs';
import {languageText} from './prose.mjs';
import {CJK} from './legacy.mjs';
import {matchPolicyBlock} from './policy-blocks.mjs';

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

/** Text segments of a body that are still English prose (fence-aware). */
export function pendingSegments(body) {
  // A heading verify would report as English debt is a unit of its own, even
  // when it is one token (`isTranslatableProse` rejects `## Configuration` and
  // the unconfigured `## History` alike). Split it off before the gate so a
  // glued paragraph is not re-sent with it; lib/headings.mjs delegates to
  // verify's own `isTranslatableHeading`, so the two gates cannot diverge.
  const parts = splitTranslatableHeadingParts(planParts(body));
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
      !isPlannableHeading(text)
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
export function isDeliberatelyEnglish(
  block,
  {forced = new Set(), englishOnly = [], locks = new Set(), tm = null, patch = null, section = ''} = {},
) {
  const key = normalize(block);
  if (forced.has(key)) return false;
  // A policy block (config/policy-blocks.yml) is never "deliberately English":
  // an identity memory entry or a lock may only say the model repeated the
  // input, and accepting that would ship the legal notice untranslated. The
  // planner skips it separately once the policy's own check is satisfied.
  if (matchPolicyBlock(block, {section})) return false;
  if (englishOnly.some((prefix) => String(block).startsWith(prefix))) return true;
  if (isFencedAdmonition(block)) return false;
  if (patch && patch.keepEnglish.has(key)) return true;
  if (locks.has(key)) return true;
  if (!tm) return false;
  const value = lookupBlock(tm, block);
  return value !== null && normalize(value) === normalize(block);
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
