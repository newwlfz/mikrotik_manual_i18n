/**
 * Pure helpers for salvaging a page whose assembled MDX does not compile.
 *
 * The writer validates the whole page before it writes it. The old failure path
 * replaced the page with its English source, which threw away every block the
 * batch had translated (the 98-block wireless page was rebuilt from the memory
 * and reverted on every batch). The salvage keeps the good blocks: the MDX error
 * names a line, the line belongs to one part of the assembled page, and that part
 * goes back to English while the rest of the page is written.
 *
 * This module only *plans*; the writer re-assembles and re-validates after each
 * plan, so a wrong guess costs one compile and is then restored.
 */

import {mdxTagSequence} from './blocks.mjs';

/** Line number of the first MDX error, or null when the message has none. */
export function mdxErrorLine(reason) {
  const match = /\((\d+):(\d+)(?:-\d+:\d+)?\)/.exec(String(reason ?? ''));
  return match ? Number(match[1]) : null;
}

/**
 * 1-based line where the body starts in `renderDocument(frontMatter, body)`.
 *
 * The document is `---\n<front matter>\n---\n\n<body>`: the two fence lines, the
 * blank line and the front matter itself all precede the first body line.
 */
export function bodyStartLine(frontMatter) {
  return String(frontMatter ?? '').split('\n').length + 4;
}

/**
 * Index of the part that contains `lineIndex` (0-based) of the joined text.
 *
 * Character offsets, not per-part line counts: a part that ends with a newline
 * and the next part share the boundary line, and counting lines per part would
 * drift by one for every such boundary.
 */
export function partAtLine(parts, lineIndex) {
  if (!Number.isInteger(lineIndex) || lineIndex < 0) return null;
  const values = parts.map((part) => String(part.value ?? ''));
  const raw = values.join('');
  let start = 0;
  for (let index = 0; index < lineIndex; index++) {
    const next = raw.indexOf('\n', start);
    if (next < 0) return null;
    start = next + 1;
  }
  let offset = 0;
  for (let index = 0; index < values.length; index++) {
    const end = offset + values[index].length;
    if (start < end) return index;
    offset = end;
  }
  return values.length ? values.length - 1 : null;
}

const TOKEN = /[A-Za-z0-9@._:/-]{3,}/g;

/** Alphanumeric tokens shared by two texts (the error line and a translation). */
export function sharesToken(left, right) {
  const wanted = new Set(String(left ?? '').match(TOKEN) ?? []);
  if (wanted.size === 0) return false;
  for (const token of String(right ?? '').match(TOKEN) ?? []) {
    if (wanted.has(token)) return true;
  }
  return false;
}

/** Tags a translation carries that its English source does not. */
export function introducedTags(source, target) {
  const allowed = new Set(mdxTagSequence(source));
  const extra = [];
  for (const tag of mdxTagSequence(target)) {
    if (allowed.has(tag)) allowed.delete(tag);
    else extra.push(tag);
  }
  return extra;
}

/**
 * Which translated parts to put back to English.
 *
 * First the part on the MDX error line, but only when that line shares a token
 * with the translation (a line number can be off by the rewrites the writer
 * applies after the blocks are joined). Otherwise every translation that
 * introduced an MDX tag its source did not carry. An empty plan means the
 * caller should fall back to reverting the page.
 *
 * @param {{reason: string, rendered: string, parts: Array<{value: string}>,
 *          candidates: Map<number, {part: number, source: string, text: string}>,
 *          reverted?: Set<number>, frontMatter?: string}} input
 */
export function planSalvage({reason, rendered, parts, candidates, reverted = new Set(), frontMatter = ''}) {
  const line = mdxErrorLine(reason);
  if (line !== null) {
    const part = partAtLine(parts, line - bodyStartLine(frontMatter));
    const candidate = part === null ? null : candidates.get(part);
    const badLine = String(rendered ?? '').split('\n')[line - 1] ?? '';
    if (candidate && !reverted.has(part) && sharesToken(badLine, candidate.text)) {
      return {parts: [part], basis: 'error-line'};
    }
  }
  const suspects = [...candidates.values()]
    .filter((candidate) => !reverted.has(candidate.part))
    .filter((candidate) => introducedTags(candidate.source, candidate.text).length > 0)
    .map((candidate) => candidate.part);
  return {parts: suspects, basis: suspects.length ? 'introduced-tags' : 'none'};
}
