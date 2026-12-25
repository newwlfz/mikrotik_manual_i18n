/**
 * Deterministic copy for the Quick Guides landing page cards.
 *
 * The 135 guide/safety pages stay in the English source bytes (they already
 * contain dozens of official language sections), so their sidebar labels and
 * the one-sentence PDF excerpt cannot come from the translation pipeline. Only
 * the fixed label prefixes and the fixed description are localized here; the
 * model name after a prefix is returned untouched.
 *
 * `en` is the fallback, so an untranslated locale keeps the original text.
 *
 * @typedef {{from: string, to: string}} DescriptionCopy
 * @typedef {{
 *   labelPrefixes: ReadonlyArray<readonly [string, string]>,
 *   description: DescriptionCopy,
 * }} CardCopy
 */

const ENGLISH_DESCRIPTION = 'This guide can be downloaded as a PDF file.';

/** @type {Record<string, CardCopy>} */
const COPY = {
  en: {
    labelPrefixes: [
      ['Quick Guide - ', 'Quick Guide - '],
      ['Quick Guide ', 'Quick Guide '],
      ['Safety and regulatory information - ', 'Safety and regulatory information - '],
      ['Safety and Regulatory information - ', 'Safety and Regulatory information - '],
    ],
    description: {from: ENGLISH_DESCRIPTION, to: ENGLISH_DESCRIPTION},
  },
  'zh-Hans': {
    labelPrefixes: [
      ['Quick Guide - ', '快速指南 - '],
      ['Quick Guide ', '快速指南 '],
      ['Safety and regulatory information - ', '安全与法规信息 - '],
      ['Safety and Regulatory information - ', '安全与法规信息 - '],
    ],
    description: {from: ENGLISH_DESCRIPTION, to: '本指南可下载为 PDF 文件。'},
  },
};

/** @param {string | undefined} locale @returns {CardCopy} */
export function quickGuideCardCopy(locale) {
  return COPY[locale ?? 'en'] ?? COPY.en;
}

/**
 * Localize one of the four fixed label prefixes, keeping the model name.
 * @param {string} label
 * @param {string | undefined} locale
 * @returns {string}
 */
export function localizeQuickGuideCardLabel(label, locale) {
  const copy = quickGuideCardCopy(locale);
  for (const [from, to] of copy.labelPrefixes) {
    if (label.startsWith(from)) return `${to}${label.slice(from.length)}`;
  }
  return label;
}

/**
 * Localize the known PDF excerpt; any other description falls through.
 * @param {string | undefined} description
 * @param {string | undefined} locale
 * @returns {string | undefined}
 */
export function localizeQuickGuideCardDescription(description, locale) {
  if (description === undefined) return description;
  const copy = quickGuideCardCopy(locale);
  return description.trim() === copy.description.from ? copy.description.to : description;
}
