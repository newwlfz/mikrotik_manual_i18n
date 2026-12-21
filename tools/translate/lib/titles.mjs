/**
 * Canonical wording of the recurring "Newsletter <Month> <Year>" blog titles.
 *
 * Six posts carried six different renderings (新闻通讯 / 通讯 / 简报 / 新闻简报 …)
 * because each title was translated once, years apart, with no shared rule. The
 * canonical string is policy, not a translation: `normalize-titles.mjs` writes
 * it into the overlays and the title memory, and `apply` uses it before the
 * translation memory so a stale remembered title cannot win.
 *
 * The wording is locale-specific: Simplified Chinese uses 新闻简报, Traditional
 * Chinese (Taiwan) uses 新聞簡報. A locale with no recorded wording has no
 * canonical title (`null`) and keeps the ordinary translation path.
 */

export const NEWSLETTER_LABELS = Object.freeze({
  'zh-Hans': '新闻简报',
  'zh-Hant': '新聞簡報',
});

const MONTHS = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

const PATTERN = /^newsletter\s+([a-z]+)\s+(\d{4})$/i;

/** The newsletter word of one locale, or null when it has no canonical form. */
export function newsletterLabel(locale) {
  const tag = String(locale ?? '').trim();
  if (Object.hasOwn(NEWSLETTER_LABELS, tag)) return NEWSLETTER_LABELS[tag];
  // A regional variant (`zh-Hant-TW`) follows its base language.
  const base = Object.keys(NEWSLETTER_LABELS).find((key) => tag.startsWith(`${key}-`));
  return base ? NEWSLETTER_LABELS[base] : null;
}

/**
 * Canonical title of a "Newsletter <Month> <Year>" post, or `null` when the
 * English title is not one of them (or the locale has no wording).
 */
export function canonicalTitle(english, locale = 'zh-Hans') {
  const match = PATTERN.exec(String(english ?? '').trim());
  if (!match) return null;
  const month = MONTHS[match[1].toLowerCase()];
  if (!month) return null;
  const label = newsletterLabel(locale);
  if (!label) return null;
  return `${label} ${match[2]} 年 ${month} 月`;
}
