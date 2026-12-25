/**
 * Deterministic acceptance test for one translated block.
 *
 * The release gate can only see a page *after* it was written: a model that
 * answered with a meta reply ("please paste the English paragraph…"), with the
 * English source, or with a paragraph that lost its `<ArgTableRow>` skeleton
 * used to be accepted, written into the overlay, and re-sent forever. This
 * module is the same judgement at the write-back path, before the bytes reach
 * the repository, so a bad answer is retried or dropped instead of persisted.
 *
 * Fail-closed and ordered: the first rule that fires names the reason:
 *
 *   empty         output is empty/whitespace;
 *   echo          output is the source once fences, inline code and whitespace
 *                 are stripped (the model returned the input);
 *   meta_reply    the output dropped every code identifier / MDX tag the source
 *                 had, or it matches one of the documented meta phrases;
 *   structure     fences, inline code spans, link targets or MDX tags are not
 *                 preserved;
 *   not_translated the target writing system did not gain characters over the
 *                 source (or a Latin target repeats the source sentence);
 *   length_ratio  output/source character ratio is outside [0.2, 3.0].
 *
 * Only prose is measured for the language signal: code spans/fences, URLs, MDX
 * tags and identifier-like tokens are removed first, so keeping `ArgTableRow`
 * or `ether1` in English never counts as an untranslated sentence.
 */

import {fenceMask, mdxTagSequence, inlineCodeEntries, collapseWhitespace} from './blocks.mjs';
import {scriptClassForLocale, scriptCount, letterCount} from './scripts.mjs';
import {charLength, wordsOf, containsRun, longestCommonRun, sentencesOf} from './text-metrics.mjs';
import {matchPolicyBlock, assessPolicyBlock} from './policy-blocks.mjs';
import {jsxAttributeEntries, jsxPropsVerdict} from './jsx-props.mjs';

// Re-exported for the selftest and any other consumer: the script map is part
// of this module's documented verdict, even though it now lives in scripts.mjs
// so the policy gate can share it.
export {scriptClassForLocale};

/** Ratios outside this window are not a translation of the block. */
export const LENGTH_RATIO_MIN = 0.2;
export const LENGTH_RATIO_MAX = 3;

/**
 * The length floor for a *short* source in a non-Latin target script.
 *
 * Chinese is denser than English: "Negative temperature:" is 21 characters and
 * its correct translation "负温度：" is 4, a ratio of 0.19 that the ordinary
 * 0.2 floor rejects. The floor exists to catch a one-word answer for a
 * paragraph, so it can be lower when the source is short and the answer already
 * carries several characters of the target writing system: a source of this
 * size cannot hide a paragraph, and the language rule above has already
 * required target-script characters that the source did not have. Technical
 * CLI/table descriptions around 50-120 characters compress the same way
 * (`command that should be executed in the background` 49 -> 9, 0.18;
 * `Whether data is transmitted in both directions at the same time.` 64 -> 11,
 * 0.17; 107-113 character frame counters -> ~20, ~0.18-0.20), so the lenient
 * window reaches 120 characters. At 120+ the ordinary floor applies unchanged,
 * and a Latin target keeps it for every length (both sides measure comparable
 * text).
 */
export const SHORT_SOURCE_CHARS = 120;
export const SHORT_SOURCE_LENGTH_RATIO_MIN = 0.1;
/** Target-script characters a short answer needs before the lower floor applies. */
export const SHORT_SOURCE_SCRIPT_CHARS = 2;

/**
 * Meta/boilerplate phrases a model writes *instead of* translating.
 *
 * Deliberately small, and only a hit when the source itself does not contain
 * the phrase: a real page may document "paste the command", and its translation
 * may legitimately quote it. The identifier rule below is the primary signal;
 * this list catches the short, identifier-free replies.
 */
export const META_PHRASES = [
  '请粘贴',
  '请提供要翻译',
  '以下是翻译',
  '这是翻译',
  '我将翻译',
  '我还没有收到需要翻译的内容',
  '没有收到需要翻译的内容',
  '请提供需要翻译的',
  '请把需要翻译的',
  '请发送需要翻译的',
  '未提供需要翻译的',
  '英文原文（或文件路径）',
  'paste the',
  'i will translate',
  'here is the translation',
  'please send the documentation text',
];

/**
 * Refusal/meta replies that vary sentence by sentence.
 *
 * The same model answers the same missing-content situation with many wordings:
 * "我还没有收到需要翻译的内容", "你发来的内容只有一串字段名", "请把需要翻译的
 * 文档内容发给我", "本次消息中没有包含…". This list keeps the *kind* of reply
 * (a request for the source, a claim that no source arrived, a first-person
 * promise to translate) instead of enumerating every sentence. Each pattern is
 * tested against the English source too, so a documentation sentence that
 * legitimately talks about sending files or translating content is not rejected
 * when the source carried the same phrase. Only meta talk about the translation
 * task itself belongs here.
 */
export const META_PATTERNS = [
  /(?:还|尚)?(?:没有|未|没)(?:收到|包含|提供)[^。]{0,30}(?:需要|要)翻译的/u,
  /(?:请|麻烦)?(?:把|将|提供|发送)[^。]{0,40}(?:需要|要)翻译的[^。]{0,30}(?:内容|文本|文档|原文|正文|块|脚本|消息)/u,
  /(?:请|麻烦)(?:把|将)[^。]{0,60}(?:英文原文|原文块|整段文档|文档块|文档内容|文档正文)[^。]{0,30}发给我/u,
  /收到(?:内容|文档|原文)?后我会/u,
  /你发来的(?:内容|文档|消息)[^。]{0,20}(?:只有|没有)/u,
  /(?:本次|当前|这条)消息中(?:没有|只有)/u,
  /(?:haven't|have not|did not|didn't) receive[^.]{0,50}to translate/iu,
  /(?:no|nothing)[^.]{0,30}to translate/iu,
  /please (?:send|provide|paste|share)[^.]{0,100}(?:to translate|translated|for translation)/iu,
  /i(?:'ll| will) (?:preserve|translate)[^.]{0,100}/iu,
];

/** Every fenced region, fence lines included, in document order. */
function fenceRegions(text) {
  const source = String(text ?? '');
  const lines = source.split('\n');
  const mask = fenceMask(source);
  const regions = [];
  let start = -1;
  for (let index = 0; index < lines.length; index++) {
    if (mask[index]) {
      if (start === -1) start = index;
    } else if (start !== -1) {
      regions.push(lines.slice(start, index).join('\n'));
      start = -1;
    }
  }
  if (start !== -1) regions.push(lines.slice(start).join('\n'));
  return regions;
}

/** The text with fenced regions blanked, so later regexes never read code. */
function outsideFences(text) {
  const lines = String(text ?? '').split('\n');
  const mask = fenceMask(String(text ?? ''));
  return lines.map((line, index) => (mask[index] ? ' '.repeat(line.length) : line)).join('\n');
}

/**
 * Contents of every inline code span, in order.
 *
 * `inlineCodeEntries` is the one parser the writer also uses: it lets a span
 * wrap across lines and skips fenced code. The value is whitespace-normalised
 * because MDX renders a line ending inside a span as a space, so a re-wrapped
 * `` `tar --dereference\n--hard-dereference` `` is the same code.
 */
function inlineCodeSpans(text) {
  return inlineCodeEntries(text).map((entry) => collapseWhitespace(entry.value));
}

/** The text with inline code (and therefore the code's own backticks) blanked. */
function maskInlineCode(text) {
  const source = String(text ?? '');
  const chars = source.split('');
  for (const entry of inlineCodeEntries(source)) {
    for (let at = entry.start; at < entry.end; at++) {
      if (chars[at] !== '\n') chars[at] = ' ';
    }
  }
  return chars.join('');
}

/** Markdown/HTML link targets, in order (titles are dropped). */
function linkTargets(text) {
  const source = maskInlineCode(outsideFences(text));
  const targets = [];
  for (const match of source.matchAll(/!?\[[^\]]*\]\(\s*([^)\s]+)/g)) targets.push(match[1]);
  for (const match of source.matchAll(/\b(?:href|src)\s*=\s*"([^"]*)"/gi)) targets.push(match[1]);
  for (const match of source.matchAll(/^\s*\[[^\]]+\]:\s*(\S+)/gm)) targets.push(match[1]);
  return targets;
}

function multisetCounts(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  return counts;
}

function sameMultiset(left, right) {
  if (left.length !== right.length) return false;
  const a = multisetCounts(left);
  const b = multisetCounts(right);
  if (a.size !== b.size) return false;
  for (const [value, count] of a) if (b.get(value) !== count) return false;
  return true;
}

/** Values of `left` that `right` lacks, and vice versa (counts respected). */
function multisetDiff(left, right) {
  const remaining = multisetCounts(right);
  const missing = [];
  for (const value of left) {
    const count = remaining.get(value) || 0;
    if (count > 0) remaining.set(value, count - 1);
    else missing.push(value);
  }
  const leftCounts = multisetCounts(left);
  const extra = [];
  for (const value of right) {
    const count = leftCounts.get(value) || 0;
    if (count > 0) leftCounts.set(value, count - 1);
    else extra.push(value);
  }
  return {missing, extra};
}

function sameSequence(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/**
 * Source identifiers a meta reply typically drops.
 *
 * Inline code, MDX tag names and camelCase words (`ArgTableRow`, `RouterOS`).
 * The camelCase rule needs a lowercase letter before the capital, so an
 * acronym such as `MDX` is not treated as an identifier.
 */
function sourceIdentifiers(text) {
  const ids = new Set();
  for (const span of inlineCodeSpans(text)) {
    const value = span.trim();
    if (value.length >= 2) ids.add(value);
  }
  for (const tag of mdxTagSequence(text)) ids.add(tag.slice(tag.indexOf(':') + 1));
  for (const match of outsideFences(text).matchAll(/\b[A-Za-z][a-z]+[A-Z][A-Za-z0-9]*\b/g)) {
    ids.add(match[0]);
  }
  return [...ids];
}

/** Flattened, lower-cased text used only for meta-phrase matching. */
function phraseKey(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every match of one meta pattern in the already-normalised text. */
function allMatches(text, pattern) {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  return [...String(text ?? '').matchAll(new RegExp(pattern.source, flags))].map((match) => match[0]);
}

/**
 * How often the documented meta phrases occur in `text`.
 *
 * Exported so the overlay health check can count meta replies in an existing
 * overlay (and compare them with the English source) without duplicating the
 * list.
 */
export function metaPhraseOccurrences(text) {
  const key = phraseKey(text);
  let total = 0;
  for (const phrase of META_PHRASES) {
    const needle = phrase.toLowerCase();
    if (!needle) continue;
    let from = 0;
    for (;;) {
      const at = key.indexOf(needle, from);
      if (at < 0) break;
      total += 1;
      from = at + needle.length;
    }
  }
  for (const pattern of META_PATTERNS) total += allMatches(key, pattern).length;
  return total;
}

/**
 * The first meta phrase of `output` that `source` does not itself contain.
 *
 * Exported so the overlay health check and the verifier can apply the same
 * refusal rule without keeping a second phrase list.
 */
export function metaPhrase(output, source) {
  const outKey = phraseKey(output);
  const srcKey = phraseKey(source);
  for (const phrase of META_PHRASES) {
    const needle = phrase.toLowerCase();
    if (outKey.includes(needle) && !srcKey.includes(needle)) return phrase;
  }
  for (const pattern of META_PATTERNS) {
    for (const match of allMatches(outKey, pattern)) {
      if (!srcKey.includes(match)) return match.trim();
    }
  }
  return null;
}

/**
 * Echo key: fence lines and code markers are removed (they are formatting, not
 * language), the code content is kept, then whitespace is collapsed. Equal keys
 * mean "the model returned the input", whatever it did to the markers.
 */
function echoKey(text) {
  return String(text ?? '')
    .split('\n')
    .filter((line) => !/^\s*(?:`{3,}|~{3,})/.test(line))
    .join('\n')
    .replace(/`+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Prose only: no fences, inline code, link targets, MDX/HTML tags, URLs or
 * identifier-like tokens. Used by the language signal, never by the structure
 * check (which must see the code it protects).
 */
function proseOnly(text) {
  let prose = maskInlineCode(outsideFences(text));
  prose = prose.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
  // A tag is structure, but its attribute literals may be rendered text:
  // `<SectionCardList items={[{title: 'Quick Guides'}]} />` shows the card
  // titles, so dropping the whole tag would leave the block with no language
  // signal at all and accept an untranslated answer.
  prose = prose.replace(/<[^>]*>/g, (tag) =>
    ` ${jsxAttributeEntries(tag)
      .flatMap((entry) => entry.leaves.map((leaf) => leaf.value))
      .join(' ')} `,
  );
  prose = prose.replace(/https?:\/\/\S+/g, ' ');
  prose = prose.replace(/[^\s]+/g, (token) => (isIdentifierToken(token) ? ' ' : token));
  return prose;
}

/** A token that is a version, path, command, acronym or mixed-case name. */
function isIdentifierToken(raw) {
  const token = String(raw).replace(/^[("'“”‘’[\]{}<>.,;:!?]+|[)"'“”‘’[\]{}<>.,;:!?]+$/g, '');
  if (!token) return false;
  // A token that carries non-ASCII text is language, not notation. A translated
  // bold label (`**常用服务器变量：**`) or a translated unit glued to an
  // identifier (`rx-rate=128000（无突发）`) would otherwise be dropped whole as
  // "identifier-like" because of the `*` or `=` around it, hiding the target
  // script and rejecting a genuine translation as `not_translated`.
  if (/[^\x00-\x7F]/.test(token)) return false;
  if (/^\d/.test(token)) return true;
  if (/\d/.test(token) && /[A-Za-z]/.test(token)) return true;
  if (/[_/\\@#$%^&*+=~|]/.test(token)) return true;
  if (/^[A-Z0-9-]{2,}$/.test(token)) return true;
  if (/[a-z][A-Z]/.test(token)) return true;
  return false;
}

/**
 * A source sentence (or a long shared run) that the output repeats unchanged.
 *
 * This is the Latin-target half of the language signal: a German or French
 * translation cannot be detected by counting Latin characters (both sides are
 * Latin), so the test asks whether the model copied an English sentence. Short
 * phrases (proper nouns, headings of one or two words) are deliberately not
 * enough.
 */
function sharedSourceText(sourceProse, outputProse) {
  const outputWords = wordsOf(outputProse);
  if (outputWords.length === 0) return null;
  for (const sentence of sentencesOf(sourceProse)) {
    const words = wordsOf(sentence);
    if (words.length < 4) continue;
    if (containsRun(outputWords, words)) return sentence;
  }
  const sourceWords = wordsOf(sourceProse);
  if (sourceWords.length >= 8) {
    const run = longestCommonRun(sourceWords, outputWords);
    if (run >= Math.max(8, Math.ceil(sourceWords.length * 0.8))) return sourceWords.slice(0, run).join(' ');
  }
  return null;
}

/**
 * Structure promise: the source's fences, inline code, link targets and MDX
 * tag sequence all survive. `repairMdxTags` in blocks.mjs can repair a broken
 * tag sequence for the writer, but an assessment must not call a repaired
 * answer accepted: it re-runs on the repaired text.
 */
function compareStructure(source, output, locale = null) {
  const sourceFences = fenceRegions(source);
  const outputFences = fenceRegions(output);
  const sourceCode = inlineCodeSpans(source);
  const outputCode = inlineCodeSpans(output);
  const sourceLinks = linkTargets(source);
  const outputLinks = linkTargets(output);
  const sourceTags = mdxTagSequence(source);
  const outputTags = mdxTagSequence(output);
  // Attribute literals are structure too: keys, `href`s, icons and type names
  // must survive, and every natural-language leaf must come back translated.
  const jsx = jsxPropsVerdict(source, output, {locale});
  const codeDiff = multisetDiff(sourceCode, outputCode);
  const linkDiff = multisetDiff(sourceLinks, outputLinks);
  // The tag multiset diff is what the retry prompt names: the sequence test is
  // the acceptance rule, but "missing open:ArgTableRow" is what the model can
  // act on.
  const tagDiff = multisetDiff(sourceTags, outputTags);
  const metrics = {
    fences: {source: sourceFences.length, output: outputFences.length, preserved: sameSequence(sourceFences, outputFences)},
    inline_code: {
      source: sourceCode.length,
      output: outputCode.length,
      // Every source span must survive; an EXTRA span is not a broken promise.
      // A Chinese sentence that repeats a variable ("前 `n` 行或后 `n` 行" for
      // "the first or last `n` lines") is a faithful translation, and rejecting
      // it kept the page's English block pending forever.
      preserved: codeDiff.missing.length === 0,
      missing: codeDiff.missing.slice(0, 8),
      extra: codeDiff.extra.slice(0, 8),
    },
    link_targets: {
      source: sourceLinks.length,
      output: outputLinks.length,
      preserved: sameMultiset(sourceLinks, outputLinks),
      missing: linkDiff.missing.slice(0, 8),
      extra: linkDiff.extra.slice(0, 8),
    },
    mdx_tags: {
      source: sourceTags.length,
      output: outputTags.length,
      preserved: sameSequence(sourceTags, outputTags),
      missing: tagDiff.missing.slice(0, 8),
      extra: tagDiff.extra.slice(0, 8),
    },
    jsx_props: {
      preserved: jsx.ok,
      reason: jsx.reason,
      untranslated: jsx.untranslated.slice(0, 8),
      structural: jsx.structural.slice(0, 8),
    },
  };
  return {
    ok:
      metrics.fences.preserved &&
      metrics.inline_code.preserved &&
      metrics.link_targets.preserved &&
      metrics.mdx_tags.preserved &&
      metrics.jsx_props.preserved,
    metrics,
  };
}

/** Language signal for one locale, measured on prose only. */
function compareLanguage(source, output, locale) {
  const script = scriptClassForLocale(locale);
  const sourceProse = proseOnly(source);
  const outputProse = proseOnly(output);
  const sourceLetters = letterCount(sourceProse);
  const sourceScriptChars = scriptCount(sourceProse, script);
  const outputScriptChars = scriptCount(outputProse, script);
  const metrics = {
    script,
    source_prose_letters: sourceLetters,
    output_prose_letters: letterCount(outputProse),
    source_script_chars: sourceScriptChars,
    output_script_chars: outputScriptChars,
    shared_source_text: null,
  };
  // A block with no prose (code, a table of identifiers) carries no language
  // signal; structure already judged it.
  if (sourceLetters < 2) return {ok: true, metrics};
  if (script === 'Latin') {
    const shared = sharedSourceText(sourceProse, outputProse);
    metrics.shared_source_text = shared;
    return {ok: shared === null, metrics};
  }
  // Non-Latin target: a translation must add characters of its own writing
  // system. Equal-or-fewer means the answer stayed in the source's script.
  return {ok: outputScriptChars > sourceScriptChars, metrics};
}

/**
 * Judge one translated block.
 *
 * `section` is only consulted by the data-driven policy gate
 * (`config/policy-blocks.yml`): a block that is intentionally bilingual is
 * accepted when it carries the target writing system *and* keeps the source's
 * legal wording, instead of being measured like an ordinary English paragraph.
 *
 * @param {{source: string, output: string, locale?: string, kind?: string, section?: string}} input
 * @returns {{ok: boolean, reason: string|null, metrics: object}}
 */
export function assessTranslation({source, output, locale = 'en', kind = 'block', section = ''} = {}) {
  const src = String(source ?? '');
  const out = String(output ?? '');
  const sourceChars = charLength(src.trim());
  const outputChars = charLength(out.trim());
  const metrics = {
    kind,
    locale,
    source_chars: sourceChars,
    output_chars: outputChars,
    length_ratio: sourceChars > 0 ? Math.round((outputChars / sourceChars) * 1000) / 1000 : null,
    meta_phrase: null,
    missing_identifiers: [],
  };

  // a. nothing came back
  if (out.trim() === '') return {ok: false, reason: 'empty', metrics};

  // b. the answer is the input
  if (echoKey(src) === echoKey(out)) return {ok: false, reason: 'echo', metrics};

  // c. meta/boilerplate: a reply *about* the task, not the translation
  const phrase = metaPhrase(out, src);
  const identifiers = sourceIdentifiers(src);
  const missingIdentifiers = identifiers.filter((identifier) => !keepsIdentifier(out, identifier));
  if (phrase || (identifiers.length > 0 && missingIdentifiers.length === identifiers.length)) {
    metrics.meta_phrase = phrase;
    metrics.missing_identifiers = missingIdentifiers.slice(0, 8);
    return {ok: false, reason: 'meta_reply', metrics};
  }

  // d. structure: code, links and MDX skeleton are the source's, not the model's
  const structure = compareStructure(src, out, locale);
  Object.assign(metrics, structure.metrics);
  if (!structure.ok) return {ok: false, reason: 'structure', metrics};

  // e. policy: an intentionally bilingual block is judged by its own rule.
  //    The rule still requires target-language text, so an echoed source never
  //    passes; it only stops a faithful bilingual answer from being measured as
  //    an ordinary paragraph.
  const policy = matchPolicyBlock(src, {section});
  if (policy) {
    const verdict = assessPolicyBlock(policy, {source: src, output: out, locale});
    if (verdict.applicable) {
      metrics.policy_bilingual = verdict.metrics;
      if (!verdict.ok) return {ok: false, reason: verdict.reason, metrics};
    }
  }

  // f. language: did the target writing system actually appear? A policy block
  //    that passed already proved it, with the source as its baseline.
  if (!metrics.policy_bilingual) {
    const language = compareLanguage(src, out, locale);
    Object.assign(metrics, language.metrics);
    if (!language.ok) return {ok: false, reason: 'not_translated', metrics};
  }

  // g. length: a one-word answer for a paragraph (or a 10x expansion) is wrong
  if (sourceChars === 0) {
    metrics.length_ratio = null;
    return {ok: false, reason: 'length_ratio', metrics};
  }
  const ratio = outputChars / sourceChars;
  metrics.length_ratio = Math.round(ratio * 1000) / 1000;
  const script = scriptClassForLocale(locale);
  const shortSource =
    sourceChars < SHORT_SOURCE_CHARS &&
    script !== 'Latin' &&
    scriptCount(out, script) >= SHORT_SOURCE_SCRIPT_CHARS;
  const minRatio = shortSource ? SHORT_SOURCE_LENGTH_RATIO_MIN : LENGTH_RATIO_MIN;
  metrics.length_ratio_min = minRatio;
  if (ratio < minRatio || ratio > LENGTH_RATIO_MAX) {
    return {ok: false, reason: 'length_ratio', metrics};
  }

  return {ok: true, reason: null, metrics};
}

/**
 * Does `output` keep one source identifier?
 *
 * Exact containment first. A camelCase name with an English plural is the one
 * tolerated difference: Chinese has no plural marker, so a correct translation
 * of `RouterBOARDs` keeps `RouterBOARD`, and calling that a dropped identifier
 * rejected the memory's own good translation as a meta reply (the page then
 * stayed pending forever). The singular stem must still appear as a whole word,
 * so `s` -> nothing never counts.
 */
function keepsIdentifier(output, identifier) {
  const text = String(output ?? '');
  if (text.includes(identifier)) return true;
  const plural = /^(.*[A-Za-z]{3})s$/.exec(identifier);
  if (!plural) return false;
  const stem = plural[1];
  const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9])${escaped}(?![A-Za-z0-9])`).test(text);
}
