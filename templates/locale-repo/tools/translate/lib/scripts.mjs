/**
 * Writing-system helpers shared by the block assessment and the policy gate.
 *
 * A locale tag is reduced to its language subtag (`zh-Hans`, `zh-Hant` and
 * `zh-TW` all measure Han), so adding a locale of an already listed language
 * needs no code change and no locale-specific branch. `Latin` is the fallback:
 * an unlisted language is measured as Latin, which is the honest default for a
 * translation check that cannot tell two Latin-script languages apart by
 * counting characters.
 *
 * Kept in its own module so `assess-translation.mjs` and `policy-blocks.mjs`
 * measure scripts the same way without importing each other (the assessment
 * imports the policy, so the policy must not import the assessment back).
 */

/**
 * Writing system measured for a locale, keyed by language subtag.
 */
const SCRIPT_BY_LANGUAGE = {
  zh: 'CJK',
  ja: 'CJK',
  ko: 'Hangul',
  ru: 'Cyrillic',
  uk: 'Cyrillic',
  ar: 'Arabic',
  th: 'Thai',
  hi: 'Devanagari',
};

/** One regex per writing system; CJK covers Han and Japanese kana. */
export const SCRIPT_PATTERNS = {
  CJK: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu,
  Hangul: /\p{Script=Hangul}/gu,
  Cyrillic: /\p{Script=Cyrillic}/gu,
  Arabic: /\p{Script=Arabic}/gu,
  Thai: /\p{Script=Thai}/gu,
  Devanagari: /\p{Script=Devanagari}/gu,
  Latin: /\p{Script=Latin}/gu,
};

/** `zh-Hans` -> `CJK`; an unlisted language is measured as Latin. */
export function scriptClassForLocale(locale) {
  const language = String(locale ?? '')
    .trim()
    .toLowerCase()
    .split(/[-_]/)[0];
  return SCRIPT_BY_LANGUAGE[language] ?? 'Latin';
}

/** Number of characters of one writing system in `text`. */
export function scriptCount(text, script) {
  const pattern = SCRIPT_PATTERNS[script] ?? SCRIPT_PATTERNS.Latin;
  pattern.lastIndex = 0;
  return (String(text ?? '').match(pattern) || []).length;
}

/** Number of letters (any script) in `text`. */
export function letterCount(text) {
  return (String(text ?? '').match(/\p{L}/gu) || []).length;
}
