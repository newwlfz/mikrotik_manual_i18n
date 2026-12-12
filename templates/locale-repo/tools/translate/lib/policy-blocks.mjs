/**
 * Blocks that are intentionally bilingual, declared as data.
 *
 * Some legal notices are required to keep the original wording next to a
 * translation: an ETSI compliance statement on a hardware page is a sentence in
 * the reader's language followed by the same statement in the languages the
 * manufacturer published it in. Judging such a block with the ordinary
 * "did the target script appear?" rule accepts a full translation that dropped
 * the legally required original, while judging the untouched original as
 * "still English" keeps the page pending forever.
 *
 * `config/policy-blocks.yml` is the policy: no product, section or phrase is
 * named in this code. An entry matches a block by section, admonition type and
 * literal phrases, and states what an acceptable answer must keep:
 *
 *   - `targetScript`: the target writing system must appear in the answer
 *     (proved against the source, so a block that already carries some CJK
 *     cannot pass by repeating it);
 *   - `preservesSource`: a substantial verbatim run of the source must survive
 *     (the legal original), so a translation-only answer fails.
 *
 * Only matching blocks are judged this way, and a matching block still fails
 * when no target-language text was added: the policy widens what counts as
 * *translated*, never what counts as *English*.
 *
 * A missing or malformed data file yields no policy at all, so a translation
 * run keeps its previous behaviour instead of crashing.
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import {REPO} from './paths.mjs';
import {splitAdmonitions} from './admonitions.mjs';
import {normalize} from './blocks.mjs';
import {scriptClassForLocale, scriptCount} from './scripts.mjs';
import {wordsOf, longestCommonRun} from './text-metrics.mjs';

export const POLICY_BLOCKS_FILE = 'config/policy-blocks.yml';
export const POLICY_SCHEMA = 1;

/**
 * Minimum verbatim source run (in words) an answer must keep.
 *
 * Six words is longer than any product name or stock phrase (`MikroTik device`,
 * `ETSI regulations`) and short enough for one clause of a legal notice. A
 * source shorter than that is judged against half its words, with a floor of
 * two, because there is no six-word run to find.
 */
export const MIN_SOURCE_RUN = 6;

/** A slug, so an entry id is also safe in a log line and a JSON key. */
const ID = /^[a-z][a-z0-9-]*$/;

const asList = (value) =>
  (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
    .map((entry) => String(entry))
    .filter((entry) => entry.trim() !== '');

/**
 * One entry, validated and with its optional fields defaulted.
 *
 * An entry with no match predicate is dropped rather than allowed: "match every
 * block" is exactly the blanket acceptance the policy must not become.
 */
function compileEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').trim();
  if (!ID.test(id)) return null;
  const match = raw.match && typeof raw.match === 'object' ? raw.match : {};
  const compiledMatch = {
    section: asList(match.section),
    admonitionType: match.admonitionType ? String(match.admonitionType) : null,
    containsAny: asList(match.containsAny),
    containsAll: asList(match.containsAll),
  };
  const hasPredicate =
    compiledMatch.section.length > 0 ||
    compiledMatch.admonitionType !== null ||
    compiledMatch.containsAny.length > 0 ||
    compiledMatch.containsAll.length > 0;
  if (!hasPredicate) return null;
  const require = raw.require && typeof raw.require === 'object' ? raw.require : {};
  return {
    id,
    reason: String(raw.reason ?? '').trim(),
    match: compiledMatch,
    require: {
      targetScript: require.targetScript !== false,
      preservesSource: require.preservesSource !== false,
    },
  };
}

let cache = null;

/**
 * The compiled policy, read once per process.
 *
 * `file` is injectable for tests; production always reads the repository copy.
 */
export function loadPolicyBlocks({file = path.join(REPO, POLICY_BLOCKS_FILE), reload = false} = {}) {
  if (cache && !reload && cache.file === file) return cache.policy;
  let parsed = {};
  try {
    if (fs.existsSync(file)) parsed = YAML.parse(fs.readFileSync(file, 'utf8')) || {};
    else parsed = {};
  } catch {
    // A broken policy file must never break a translation run.
    parsed = {};
  }
  const entries = (Array.isArray(parsed.blocks) ? parsed.blocks : []).map(compileEntry).filter(Boolean);
  const policy = {schema: Number(parsed.schema) || POLICY_SCHEMA, blocks: entries};
  cache = {file, policy};
  return policy;
}

/** Reset the module cache (tests that write a fixture config). */
export function resetPolicyBlocksCache() {
  cache = null;
}

/** Does one configured section selector name `section`? Exact, or a `prefix/` match. */
function sectionMatches(selectors, section) {
  const name = String(section ?? '').trim();
  return selectors.some((selector) => {
    if (selector.endsWith('/')) return name.startsWith(selector);
    return name === selector;
  });
}

/**
 * The first policy entry that governs `block`, or null.
 *
 * Predicates are conjunctive across fields (`section` AND `admonitionType` AND
 * `containsAny` AND `containsAll`); inside `containsAny` one phrase is enough,
 * inside `containsAll` every phrase must occur. Matching is literal and
 * case-sensitive: the data file spells the legal marker exactly.
 */
export function matchPolicyBlock(block, {section = '', policy = loadPolicyBlocks()} = {}) {
  const text = String(block ?? '');
  if (!text.trim()) return null;
  const admonition = splitAdmonitions(text);
  for (const entry of policy.blocks) {
    const {match} = entry;
    if (match.section.length > 0 && !sectionMatches(match.section, section)) continue;
    if (match.admonitionType !== null && admonition?.type !== match.admonitionType) continue;
    if (match.containsAny.length > 0 && !match.containsAny.some((phrase) => text.includes(phrase))) {
      continue;
    }
    if (match.containsAll.length > 0 && !match.containsAll.every((phrase) => text.includes(phrase))) {
      continue;
    }
    return entry;
  }
  return null;
}

/**
 * How much of the source survives verbatim in the answer.
 *
 * `run` is the longest consecutive word run the two texts share; `required` is
 * the policy minimum (or half the source for a very short source). Boilerplate
 * punctuation, tags and code spans are not words, so they cannot inflate the
 * count.
 */
export function sourcePreservation(source, output, {minRun = MIN_SOURCE_RUN} = {}) {
  const sourceWords = wordsOf(source);
  const outputWords = wordsOf(output);
  const required =
    sourceWords.length === 0
      ? 0
      : sourceWords.length < minRun
        ? Math.max(2, Math.ceil(sourceWords.length / 2))
        : minRun;
  const run = longestCommonRun(sourceWords, outputWords);
  return {run, required, sourceWords: sourceWords.length, ok: run >= required};
}

/**
 * Judge one policy block.
 *
 * Returns `{applicable, ok, id, reason, metrics}`. `applicable` is false for a
 * Latin-script target: a bilingual Latin answer cannot be told apart from the
 * source by character counting, so the ordinary assessment stays in charge
 * there instead of this policy claiming a verdict it cannot support.
 */
export function assessPolicyBlock(entry, {source, output, locale = 'zh-Hans'} = {}) {
  const script = scriptClassForLocale(locale);
  const metrics = {id: entry.id, script, source_script_chars: 0, output_script_chars: 0};
  if (!entry) return {applicable: false, ok: false, id: null, reason: null, metrics};
  if (script === 'Latin') return {applicable: false, ok: false, id: entry.id, reason: null, metrics};

  const sourceText = String(source ?? '');
  const outputText = String(output ?? '');
  metrics.source_script_chars = scriptCount(sourceText, script);
  metrics.output_script_chars = scriptCount(outputText, script);

  if (entry.require.targetScript && metrics.output_script_chars <= metrics.source_script_chars) {
    return {applicable: true, ok: false, id: entry.id, reason: 'not_translated', metrics};
  }

  if (entry.require.preservesSource) {
    const preserved = sourcePreservation(sourceText, outputText);
    Object.assign(metrics, preserved);
    if (!preserved.ok) {
      return {applicable: true, ok: false, id: entry.id, reason: 'not_translated', metrics};
    }
  }

  return {applicable: true, ok: true, id: entry.id, reason: null, metrics};
}

/**
 * Is an *overlay* block already acceptable under the policy?
 *
 * The planner sees only the overlay, so the English source is recovered from
 * the page: the longest source block governed by the same entry that the
 * overlay still contains (a bilingual answer keeps it), else the first matching
 * source block (the English sentence may have been replaced by its
 * translation). When no source is available the block is its own source, which
 * still enforces "the answer must carry the target script".
 */
export function policySatisfiedBlock(
  block,
  {section = '', locale = 'zh-Hans', sourceBlocks = [], policy = loadPolicyBlocks()} = {},
) {
  const entry = matchPolicyBlock(block, {section, policy});
  if (!entry) return false;
  // `sourceBlocks` may be a thunk: the planner only splits the English source
  // when a policy block actually occurs, and most pages have none.
  const sources = typeof sourceBlocks === 'function' ? sourceBlocks() : sourceBlocks;
  const candidates = (sources || []).filter((candidate) => matchPolicyBlock(candidate, {section, policy}));
  const contained = candidates
    .filter((candidate) => normalize(block).includes(normalize(candidate)))
    .sort((a, b) => b.length - a.length)[0];
  const source = contained ?? candidates[0] ?? block;
  return assessPolicyBlock(entry, {source, output: block, locale}).ok;
}

/**
 * The instruction for one policy block.
 *
 * Deliberately names the shape of the answer (translated sentence first, the
 * original legal wording after it) and forbids translating the original: an
 * answer that only translates is rejected by `preservesSource`, so the prompt
 * has to say what to keep, not just "translate".
 */
export function policyPrompt(entry, locale, block) {
  const target = String(locale ?? '').trim() || 'the target language';
  return (
    `This block is a legally required compliance notice that is intentionally bilingual.\n` +
    `Rewrite it for a reader of ${target}:\n` +
    `- Translate the notice sentence into ${target} and put the translation first.\n` +
    `- Keep the original legal wording (English and every other language it contains) ` +
    `byte for byte after it. Do not translate, reword, reorder, shorten or drop the original.\n` +
    `- Keep the Markdown container (for example :::warning ... :::), every code span, link ` +
    `target and tag exactly as in the input.\n` +
    `- Output only the rewritten block, with no preface and no explanation.\n\n${block}`
  );
}

/** The one stricter retry after the policy rejected an answer. */
export function policyRetryPrompt(entry, locale, block, reason) {
  const what =
    reason === 'not_translated'
      ? `The previous answer was not acceptable: it either added no ${String(locale).split(/[-_]/)[0]} text ` +
        'or it dropped the original legal wording.'
      : 'The previous answer was not acceptable.';
  return (
    `${what}\n` +
    `Write the notice in the target language first, then repeat the complete original wording unchanged.\n\n${block}`
  );
}
