/**
 * Heading-line policy for the planner.
 *
 * `verify` decides whether a heading still needs work with
 * `headingTranslationVerdict` (config/technical-headings.yml, `must_translate`
 * first, every exemption afterwards). The planner used to ask only
 * `isTranslatableProse`, which rejects *every* single-token heading — including
 * `## Configuration` and `## Overview`. That made the gate report hundreds of
 * untranslated headings while `pending --json` reported zero units.
 *
 * This module exposes the same verdict to the planner so the two sides agree.
 * It deliberately owns no word list: the data file is the single source of
 * truth, and a missing/unreadable config degrades to "no policy" (no forced
 * units) instead of throwing.
 *
 * Parity is now complete, not limited to `must_translate`: `isPlannableHeading`
 * delegates to verify's own `isTranslatableHeading`, so a single capitalised
 * token with no data rule (`## History`) is queued exactly when verify would
 * count it as untranslated, while CLI paths, acronyms, model names, glossary
 * self-mappings and keep-English titles are skipped by both gates.
 */

import {headingTranslationVerdict, isTranslatableHeading} from './verify.mjs';
import {fenceMask} from './blocks.mjs';

/** Match an ATX heading line, allowing up to three leading spaces. */
const HEADING_LINE = /^(\s{0,3}#{1,6})[ \t]+(.+?)\s*$/;

/**
 * Heading text without the marker or an explicit Docusaurus anchor.
 * Returns null when `line` is not a heading line.
 */
export function headingText(line) {
  const match = HEADING_LINE.exec(String(line ?? ''));
  if (!match) return null;
  return match[2].replace(/\s*\{#[^}]*\}\s*$/, '').trim() || null;
}

/**
 * True only when a data rule explicitly forces this heading into the queue.
 *
 * `headingTranslationVerdict` returns `true` for `must_translate`, `false` for
 * an exemption and `null` when the config has no opinion. Only `true` overrides
 * `isTranslatableProse`; `false`/`null` keep the planner's original behaviour,
 * so `NAT`, `MT7621`, `ip/media` and other technical headings stay English.
 * Because the verdict checks `must_translate` before the keep-English ledger
 * and the `english-only-blocks.yml` prefixes, those exemptions cannot rescue a
 * forced title here — exactly as in `verify`.
 */
export function isMustTranslateHeading(line, options = {}) {
  const text = headingText(line);
  if (!text) return false;
  try {
    return headingTranslationVerdict(text, options) === true;
  } catch {
    // A broken config must never crash planning; fall back to no forced units.
    return false;
  }
}

/**
 * The planner's copy of verify's heading-language test.
 *
 * `isTranslatableHeading` is the single authority: policy first (`must_translate`
 * wins, glossary self-mapping and every exemption come after), then the exact
 * structural rules verify uses. Returning true means "verify would report this
 * English heading as debt", so the planner must emit a unit for it. A broken
 * config still degrades to "no unit", never a crash.
 */
export function isPlannableHeading(line, options = {}) {
  try {
    return isTranslatableHeading(line, options) === true;
  } catch {
    return false;
  }
}

/**
 * True when a block consists only of heading lines verify deliberately keeps in
 * English (or headings already in the target language).
 *
 * `isMustTranslateHeading === false` used to mean only "not data-forced", so a
 * multi-word technical heading such as `## LAG (Link Aggregation)` could reach
 * the queue through the general prose test even though verify exempted it.
 * Asking the same verdict for heading-only blocks gives both gates the same
 * answer; blocks with prose alongside a heading stay in the queue for the prose.
 */
export function isExemptHeadingBlock(block, options = {}) {
  const lines = String(block ?? '').split(/\r?\n/);
  let sawHeading = false;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (!HEADING_LINE.test(line)) return false;
    sawHeading = true;
    if (isPlannableHeading(line, options)) return false;
  }
  return sawHeading;
}

/** Physical lines of `value` with their own terminator, joined losslessly. */
function physicalLines(value) {
  const raw = String(value ?? '');
  const eols = raw.match(/\r\n|\n/g) || [];
  return raw.split(/\r\n|\n/).map((text, index) => ({text, eol: index < eols.length ? eols[index] : ''}));
}

/**
 * Make every heading the caller wants in a part its own translation unit.
 *
 * `planParts` keeps a whole `:::note … :::` as **one** part (see
 * `splitBlockSpans`), so a heading inside an admonition is never the part's first
 * line. Inspecting only the first line left `### Notes` / `#### Example` invisible
 * to the planner while `verify.englishHeadings` scans every line of the block and
 * kept reporting them: pending reached zero but the gate still failed. Scanning
 * all lines here gives the two sides the same scope.
 *
 * Only the heading line itself is cut out. The `:::` container, the blank lines
 * and the body stay in the neighbouring parts byte for byte, so the rest of a
 * translated admonition is never re-sent as one unit, and re-joining the parts
 * reproduces the original body exactly. Lines inside a fenced sample are skipped
 * (`fenceMask`), and every ATX level 1-6 is handled by `headingText`'s `#{1,6}`.
 */
function splitHeadingParts(parts, wantsHeading, options = {}) {
  const out = [];
  for (const part of parts) {
    if (part.kind !== 'text' || part.code) {
      out.push(part);
      continue;
    }
    const value = String(part.value ?? '');
    const lines = physicalLines(value);
    const mask = fenceMask(value);
    const cuts = lines.map((line, index) =>
      !mask[index] && wantsHeading(line.text, options) ? index : -1,
    ).filter((index) => index !== -1);
    if (cuts.length === 0) {
      out.push(part);
      continue;
    }
    const cut = new Set(cuts);
    let buffer = '';
    lines.forEach((line, index) => {
      if (cut.has(index)) {
        if (buffer !== '') out.push({...part, value: buffer});
        // The heading text alone is the unit; its line ending starts the next
        // part so the join stays byte-exact (CRLF included).
        out.push({...part, value: line.text});
        buffer = line.eol;
      } else {
        buffer += line.text + line.eol;
      }
    });
    if (buffer !== '') out.push({...part, value: buffer});
  }
  return out;
}

/** Only data-forced (`must_translate`) headings; kept for the existing selftest. */
export function splitMustTranslateHeadingParts(parts, options = {}) {
  return splitHeadingParts(parts, isMustTranslateHeading, options);
}

/**
 * Every heading verify would count as English debt: `must_translate` headings
 * plus single/multi-token headings accepted by verify's structural test.
 * A new locale inherits both lists and the test from the same template.
 */
export function splitTranslatableHeadingParts(parts, options = {}) {
  return splitHeadingParts(parts, isPlannableHeading, options);
}
