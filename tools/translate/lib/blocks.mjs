/**
 * Block segmentation that keeps the source text byte-identical.
 *
 * `\n{2,}` is the unit the legacy translation pipeline used, so the same rule
 * makes its output addressable here without re-chunking anything. Separators
 * are carried separately, which lets a rebuild reuse the English source's line
 * breaks instead of inventing new ones.
 *
 * Fenced code is detected line by line (`fenceMask`) rather than by scanning
 * segments: the official pages open fences inside list items ("9. ```ros"), and
 * a naive segment toggle desynchronises and starts treating prose as code.
 */

import {
  bodyParagraphs,
  isTranslatableAdmonition,
  parseAdmonitionCloser,
  parseAdmonitionOpener,
  splitAdmonitions,
} from './admonitions.mjs';
import {createRequire} from 'node:module';
import {languageText} from './prose.mjs';
import {hasTranslatableJsxProps} from './jsx-props.mjs';

const SEPARATOR = /(\r?\n[ \t]*\r?\n(?:\r?\n)*)/;
const OPENER = /^\s*(?:[-*+]\s+|\d+[.)]\s+)?(```+|~~~+)/;
const CLOSER = /^\s*(```+|~~~+)\s*$/;

export function segments(text) {
  const parts = text.split(SEPARATOR);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const value = parts[i];
    if (value === '') continue;
    out.push({kind: i % 2 === 1 ? 'sep' : 'text', value});
  }
  return out;
}

/** One boolean per line: true when the line belongs to a fenced code block. */
export function fenceMask(body) {
  const mask = [];
  let marker = null;
  for (const line of body.split('\n')) {
    if (marker) {
      mask.push(true);
      if (CLOSER.test(line) && line.trim().startsWith(marker)) marker = null;
      continue;
    }
    const match = OPENER.exec(line);
    if (match) {
      marker = match[1];
      mask.push(true);
    } else {
      mask.push(false);
    }
  }
  return mask;
}

/** [start, end) character ranges of the fenced lines of `text`. */
function fenceRanges(text) {
  const source = String(text ?? '');
  const lines = source.split('\n');
  const mask = fenceMask(source);
  const ranges = [];
  let offset = 0;
  let start = -1;
  for (let index = 0; index < lines.length; index++) {
    if (mask[index]) {
      if (start === -1) start = offset;
      if (index === lines.length - 1 || !mask[index + 1]) ranges.push([start, offset + lines[index].length]);
    }
    offset += lines[index].length + 1;
  }
  return ranges;
}

/** Replace every character inside `ranges` with a space, keeping all offsets. */
function blankRanges(text, ranges) {
  if (ranges.length === 0) return String(text ?? '');
  const chars = String(text ?? '').split('');
  for (const [start, end] of ranges) {
    for (let at = Math.max(0, start); at < Math.min(chars.length, end); at++) {
      if (chars[at] !== '\n') chars[at] = ' ';
    }
  }
  return chars.join('');
}

/** The text outside fences, split into contiguous segments with their offset. */
function outsideFenceSegments(text) {
  const source = String(text ?? '');
  const fenced = fenceRanges(source);
  const segments = [];
  let offset = 0;
  for (const [start, end] of [...fenced, [source.length, source.length]]) {
    if (start > offset) segments.push({text: source.slice(offset, start), offset});
    offset = Math.max(offset, end);
  }
  return segments;
}

/**
 * Segments with their line span in the original body.
 *
 * `code` here answers "does this segment contain fence bytes?", which is what
 * `outsideFences` needs: a transform must never touch a code sample. It is not
 * the block-level question ("is this block code?"); use `splitBlockSpans` /
 * `isCodeBlock` for that, or a warning that shows a command would look like code.
 */
export function segmentSpans(body) {
  const mask = fenceMask(body);
  const spans = [];
  let line = 0;
  for (const part of segments(body)) {
    const count = part.value.split('\n').length;
    spans.push({part, start: line, end: line + count, code: mask.slice(line, line + count).some(Boolean)});
    // A part advances the line cursor by the number of newlines it contains; the
    // next part starts after the last newline, not after the whole part.
    line += count - 1;
  }
  return spans;
}

/**
 * A line that is one whole block-level component tag.
 *
 * Only the tags that stand alone as blocks are listed: `<p>text</p>` is an HTML
 * paragraph and belongs to the prose, while `<Img ... />` / `<img ...>` carry a
 * picture and nothing to translate.
 */
const COMPONENT_LINE = /^\s*<\/?(?:Img|img|Tabs|TabItem|details|summary)\b[^<>]*?\/?>\s*$/;
const VOID_COMPONENT_LINE = /^\s*<(?:Img|img)\b[^<>]*?\/?>\s*$/;

/** A line that opens one CLI argument-table row (possibly multi-line). */
const ARG_TABLE_ROW_OPEN = /^\s*<ArgTableRow\b/;

/**
 * End offset (exclusive) of the tag that starts at `line`'s first `<`, quote
 * aware, or -1 when the line has no complete tag. A `typ` attribute can carry
 * `>` inside its quoted value, so a plain indexOf('>') is not enough.
 */
function scanComponentTagEnd(line) {
  const start = String(line).indexOf('<');
  if (start === -1) return -1;
  let quoted = false;
  for (let i = start + 1; i < line.length; i++) {
    const char = line[i];
    if (char === '"') quoted = !quoted;
    else if (char === '>' && !quoted) return i + 1;
  }
  return -1;
}

/** Line index of the `:::` that closes the container opened at `start`. */
function admonitionEnd(lines, start, marker) {
  let depth = 0;
  for (let i = start + 1; i < lines.length; i++) {
    const closer = parseAdmonitionCloser(lines[i]);
    if (closer) {
      if (closer !== marker) continue;
      if (depth === 0) return i;
      depth--;
      continue;
    }
    const nested = parseAdmonitionOpener(lines[i]);
    if (nested && nested.marker === marker) depth++;
  }
  return -1;
}

/**
 * The blocks of `text` with their exact character span in the source.
 *
 * `splitBlocks` only returns the trimmed text, which is all the translation
 * memory needs. A rebuild, however, has to put a block back where it came from:
 * iterating the blank-line segments while indexing the block array (a merged
 * admonition is one block but two segments) shifted every pair after the first
 * `:::note`, replacing closers with images and `<WideTable>` with `</WideTable>`.
 * Returning spans keeps blocks and positions on the same numbering.
 */
export function splitBlockSpans(text) {
  const src = String(text);
  const lines = src.split('\n');
  const mask = fenceMask(src);
  const offsets = [];
  let cursor = 0;
  for (const line of lines) {
    offsets.push(cursor);
    cursor += line.length + 1;
  }
  const blocks = [];
  let current = [];
  const push = (first, last) => {
    let start = first;
    let end = last;
    while (start <= end && lines[start].trim() === '') start++;
    while (end >= start && lines[end].trim() === '') end--;
    if (start > end) return;
    const raw = lines.slice(start, end + 1).join('\n');
    const value = raw.trim();
    if (value === '') return;
    const lead = raw.length - raw.trimStart().length;
    const from = offsets[start] + lead;
    blocks.push({
      text: value,
      start: from,
      end: from + value.length,
      // See `isCodeBlock`: an admonition that merely shows a command inside its
      // body is prose for translation purposes, and its fences are preserved by
      // `renderAdmonition`. Only a whole fenced block (or a fragment that lives
      // entirely inside one) is code.
      code: isCodeBlock(raw, mask.slice(start, end + 1)),
    });
  };
  const flush = () => {
    if (current.length) push(current[0], current[current.length - 1]);
    current = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // A fenced region is always one block of its own.
    //
    // Two shapes used to be broken here. A capture may put a paragraph directly
    // above a fence with no blank line (7.25's `vrrp` does: "Example
    // `connection-tracking-mode` configuration:" then ```), and a fence may
    // contain a blank line (`R1 … blank … R2`). Because the blank line flushed
    // the block and the fence span was only recognised when the *first* line was
    // a fence, both produced fragments: prose glued to half a fence, then the
    // other half. The prose fragment was never queued (it contained a fence) and
    // `verify` could not recognise it, so those paragraphs stayed English while
    // every counter read zero. Splitting on the fence run fixes both: a fence
    // never shares a block with prose and never spans two blocks.
    if (mask[i] && (i === 0 || !mask[i - 1])) {
      flush();
      let end = i;
      while (end + 1 < lines.length && mask[end + 1]) end++;
      push(i, end);
      i = end;
      continue;
    }
    if (/^[ \t]*$/.test(line)) {
      flush();
      continue;
    }
    // An `<ArgTableRow>` element is one block even when its description has
    // blank lines: `splitBlockSpans` used to flush inside the element, so a
    // block could start with the tail of one row and end inside the next. The
    // model then had to translate a fragment that was not a valid element and
    // answered with the input. Keep the whole element together, exactly like an
    // admonition; an unterminated row falls through to the old splitting so a
    // fragment is never mistaken for a complete element.
    if (!mask[i] && ARG_TABLE_ROW_OPEN.test(line)) {
      const openEnd = scanComponentTagEnd(line);
      if (openEnd !== -1 && line.slice(0, openEnd).trimEnd().endsWith('/>')) {
        flush();
        push(i, i);
        continue;
      }
      let end = i;
      if (!line.includes('</ArgTableRow>')) {
        end = -1;
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].includes('</ArgTableRow>')) {
            end = j;
            break;
          }
        }
      }
      if (end !== -1) {
        flush();
        push(i, end);
        i = end;
        continue;
      }
    }
    // An `<Img ... />` on its own line is a block, even when the page wrapped it
    // in a paragraph without a blank line: merging it into the neighbouring prose
    // hands the picture to the translator, which returns text and drops the tag.
    if (VOID_COMPONENT_LINE.test(line)) {
      flush();
      push(i, i);
      continue;
    }
    // An admonition is one block even when a blank line separates its title from
    // its body: that blank line is inside the container, not between blocks. A
    // container without its closing `:::` stays split the old way, so a fragment
    // is never mistaken for a whole admonition.
    const opener = parseAdmonitionOpener(line);
    // A `:::note` inside a fenced sample is code, not a container: merging from
    // there would swallow the fence closing and hand the following prose to the
    // translator as if it were part of the sample.
    if (opener && !mask[i]) {
      const end = admonitionEnd(lines, i, opener.marker);
      if (end !== -1) {
        flush();
        push(i, end);
        i = end;
        continue;
      }
    }
    current.push(i);
  }
  flush();
  return blocks;
}

export function splitBlocks(text) {
  return splitBlockSpans(text).map((block) => block.text);
}


/**
 * Comparison key for an English block.
 *
 * The legacy captures use version-prefixed links (`/docs/7.25/...`) while the
 * mirror's current tree uses `/docs/...`; that difference is presentation, not
 * content, and must not hide a reusable translation. Whitespace collapses so a
 * re-wrapped paragraph still matches.
 */
/**
 * Canonical form of an internal documentation link.
 *
 * Between captures the official pages and the mirror's link repair rewrite the
 * same target in several ways: `/docs/7.25/x.md`, `/docs/7.25/x/`, `/docs/x`,
 * `/docs/x/index`. All of them address one route, so the comparison must ignore
 * the spelling.
 */
export function canonicalDocLink(url) {
  let out = url.replace(/^\/docs\/(?:7\.\d+|current)\//, '/docs/');
  out = out.replace(/[?#].*$/, '');
  out = out
    .replace(/\/index\.mdx?$/, '')
    .replace(/\/index$/, '')
    .replace(/\.mdx?$/, '')
    .replace(/\/$/, '');
  return out === '' ? '/docs' : out;
}

/**
 * Link targets of a block, in order. Images are excluded: their paths are
 * handled separately so an asset rename never looks like a text change.
 */
export function linkTargets(block) {
  const out = [];
  const pattern = /(?<!\!)\[[^\]]*\]\(([^)\s]+)\)/g;
  let match;
  while ((match = pattern.exec(block)) !== null) out.push(match[1]);
  return out;
}

const HREF_TARGET = /\bhref="([^"]+)"/g;
const VERSIONED_PREFIX = /^\/docs\/(\d+(?:\.\d+)*)(?=[\/#]|$)/;

/**
 * Drop a version prefix the English target did not sanction.
 *
 * A reused body can carry `/docs/<canonical>/<slug>` or `/docs/<canonical>#x`
 * from an earlier release; neither belongs in the page being rebuilt. The
 * fragment-only form keeps its anchor and resolves on the current page.
 */
function dropForeignVersion(url, allowed) {
  const match = VERSIONED_PREFIX.exec(url);
  if (!match || allowed.has(match[1])) return url;
  const rest = url.slice(`/docs/${match[1]}`.length);
  return rest.startsWith('#') ? rest : `/docs${rest}`;
}

/** Point a reused translation's links at the current English targets. */
export function retargetLinks(translated, english) {
  const mdTargets = linkTargets(english);
  const htmlTargets = [...String(english ?? '').matchAll(HREF_TARGET)].map((match) => match[1]);
  if (mdTargets.length === 0 && htmlTargets.length === 0) return translated;
  // Only versions the English block actually names may survive; everything
  // else is a canonical-capture leak from the translation memory.
  const allowed = new Set(
    [...mdTargets, ...htmlTargets]
      .map((url) => VERSIONED_PREFIX.exec(url)?.[1])
      .filter(Boolean),
  );
  let mdIndex = 0;
  let htmlIndex = 0;
  let out = String(translated).replace(/(?<!\!)\[([^\]]*)\]\(([^)\s]+)\)/g, (whole, text, url) => {
    const target = mdIndex < mdTargets.length ? mdTargets[mdIndex++] : url;
    return `[${text}](${dropForeignVersion(target, allowed)})`;
  });
  out = out.replace(/(\bhref=")([^"]+)(")/g, (whole, open, url, close) => {
    const target = htmlIndex < htmlTargets.length ? htmlTargets[htmlIndex++] : url;
    return `${open}${dropForeignVersion(target, allowed)}${close}`;
  });
  // Return only after proving no foreign version prefix survived: a TM hit
  // must never re-introduce the canonical release's routes into another page.
  const surviving = [
    ...out.matchAll(/(?<!\!)\[[^\]]*\]\(([^)\s]+)\)/g),
    ...out.matchAll(HREF_TARGET),
  ];
  for (const match of surviving) {
    const leaked = VERSIONED_PREFIX.exec(match[1]);
    if (leaked && !allowed.has(leaked[1])) {
      throw new Error(`retargetLinks: foreign version prefix ${leaked[0]} survived`);
    }
  }
  return out;
}

/**
 * Reversible sentinels for the two anchor bytes that must survive translation:
 * a heading's `{#id}` and a link's `#fragment`.
 *
 * Both are identifiers, not prose: `{#port}` must never become `{#埠}` and
 * `](#http-methods)` must never become `](#http-方法)`. While a block is being
 * translated or keyed in the translation memory it carries an opaque token
 * instead; `restoreAnchors` puts the original bytes back before the block is
 * written. A token the model dropped is reported as `missing` so the caller can
 * keep the English block rather than ship a page with a dead anchor.
 */
const ANCHOR_TOKEN = /\u0001([AF])(\d+)\u0001/g;

export function protectAnchors(text) {
  const slots = [];
  const out = String(text ?? '')
    .replace(/\{#[^}\s]+\}/g, (whole) => {
      slots.push(whole);
      return `\u0001A${slots.length - 1}\u0001`;
    })
    .replace(/(\]\([^)\s#]*|href="[^"#]*)(#[^)\s"]+)/g, (whole, prefix, fragment) => {
      slots.push(fragment);
      return `${prefix}\u0001F${slots.length - 1}\u0001`;
    });
  return {text: out, slots};
}

export function restoreAnchors(text, slots) {
  const values = Array.isArray(slots) ? slots : [];
  const missing = [];
  const seen = new Set();
  let out = String(text ?? '');
  // Restore the tokens that survived; a token replaced by something else means
  // the translator ate the anchor and the block must not be written.
  out = out.replace(ANCHOR_TOKEN, (whole, kind, index) => {
    seen.add(Number(index));
    const value = values[Number(index)];
    if (value === undefined) {
      missing.push(whole);
      return whole;
    }
    return value;
  });
  // A slot with no token at all is the common failure: `{#port}` came back as
  // `{#埠}` or `](#http-methods)` as `](#http-方法)`.
  for (let index = 0; index < values.length; index++) {
    if (!seen.has(index)) missing.push(`slot ${index}:${values[index]}`);
  }
  return {text: out, missing};
}

/**
 * Re-apply the source's anchor slots as sentinels to a translation that still
 * carries the real bytes. TM values keep real `#fragment` / `{#id}` text (only
 * the key is anchor-free), so they have to be coded back into sentinels before
 * `restoreAnchors` can validate them. Any slot the translation dropped or
 * rewrote stays unmatched and is reported as `missing`, exactly as for a model
 * that ate a sentinel. Longer slots are substituted first so a short fragment
 * that prefixes a longer one cannot consume it.
 */
function guardSourceAnchors(text, slots) {
  let out = String(text ?? '');
  const ordered = (Array.isArray(slots) ? slots : [])
    .map((slot, index) => [slot, index])
    .sort((left, right) => String(right[0]).length - String(left[0]).length);
  for (const [slot, index] of ordered) {
    if (typeof slot === 'string' && slot !== '') {
      out = out.split(slot).join(`\u0001F${index}\u0001`);
    }
  }
  return out;
}

/**
 * Canonical comparison key. Anchors are dropped, not substituted: a translated
 * `{#id}` or URL fragment must never enter the key (and never reach a glossary
 * or TM rewrite as prose). Dropping also keeps the key identical to the one the
 * English source and the keep-English ledger were built with, so a page that
 * gains its explicit English anchors does not become "pending" again.
 */
export function normalize(text) {
  return String(text ?? '')
    .replace(ANCHOR_TOKEN, '')
    .replace(/\{#[^}\s]+\}/g, '')
    .replace(/(\]\([^)\s#]*|href="[^"#]*)(#[^)\s"]+)/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt) => `![${alt}](ASSET)`)
    .replace(/(?<!\!)\[([^\]]*)\]\([^)\s]+\)/g, (_, text) => `[${text}](LINK)`)
    // Rendered table cells carry raw HTML anchors, and the official site writes
    // them with a version prefix (`/docs/7.24/...`). Two versions whose table
    // differs only in those targets are the same table; without this the whole
    // block misses and a translated table falls back to English.
    .replace(/(\s(?:href|src)=")[^"]*(")/gi, '$1LINK$2')
    .replace(/\/docs\/(?:7\.\d+|current)\//g, '/docs/')
    // A captured translation often writes the product code's parentheses in
    // their full-width form (`wAP ac（RBwAPG-5HacD2HnD）`) while the English
    // source uses `wAP ac (RBwAPG-5HacD2HnD)`. Full-width brackets carry their
    // own spacing, so the two spellings differ in BOTH the bracket bytes and
    // the space before them. They are presentation, not content: treating them
    // as different made TM identity entries ("keep the English") look like
    // real translations and kept those blocks forever pending (e.g. the
    // `:::info[本文涵盖]` model lists in wap-ac / basebox-series). Canonicalise
    // both spellings to one form before the key or identity comparison.
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/[ \t\u3000]+\(/g, '(')
    .replace(/\([ \t\u3000]+/g, '(')
    .replace(/[ \t\u3000]+\)/g, ')')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isHorizontalRule(block) {
  return /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(block);
}

export function hasFence(block) {
  return block.split('\n').some((line) => OPENER.test(line) || CLOSER.test(line));
}

/**
 * Is this block fenced code?
 *
 * "The block contains a fence line" is not the same question, and treating it
 * as one was the bug: an admonition (`:::note … :::`) that shows a command in
 * the middle of its body contains a fence, so every stage — the block splitter,
 * `translateBlocks`, the model queue and `verify` — classified the whole warning
 * as code and never translated or counted it. 32 fenced warnings stayed English
 * that way while every counter read zero.
 *
 * A block is code only when
 *   1. its first content line is a fence opener (a whole fenced block, including
 *      the list-prefixed `9. ```ros` form), or
 *   2. every non-blank line already lives inside a fence (a fragment of a code
 *      block that a blank line split off).
 *
 * `mask` is the fence mask of the *containing body*, aligned with the block's
 * lines. Without it the block is masked on its own, which is correct for whole
 * blocks and for admonitions, but not for a fragment that starts in the middle
 * of a fence; callers that hold the body must pass the slice.
 */
export function isCodeBlock(block, mask) {
  const lines = String(block).split('\n');
  const first = lines.find((line) => line.trim() !== '');
  if (first !== undefined && OPENER.test(first)) return true;
  const inside = Array.isArray(mask) && mask.length === lines.length ? mask : fenceMask(block);
  return lines.every((line, index) => line.trim() === '' || inside[index]);
}

/**
 * Body paragraphs that are entirely fenced code.
 *
 * An admonition body may carry code between its paragraphs. Those paragraphs are
 * not language: `renderAdmonition` already declines them, but the queue and the
 * verifier need the same answer to avoid sending a command to the model and to
 * avoid reporting a byte-identical code sample as untranslated prose. The mask
 * is computed over the whole body, so a code block whose blank line splits it in
 * two still marks both halves.
 */
export function codeParagraphs(body) {
  const text = String(body ?? '');
  const mask = fenceMask(text);
  const out = new Set();
  let cursor = 0;
  for (const paragraph of bodyParagraphs(text)) {
    // `indexOf` keeps the paragraph's original offset; `bodyParagraphs` returns
    // the same bytes the segments carry.
    const at = text.indexOf(paragraph, cursor);
    if (at === -1) continue;
    cursor = at + paragraph.length;
    const line = text.slice(0, at).split('\n').length - 1;
    const lines = paragraph.split('\n');
    if (lines.every((value, index) => value.trim() === '' || mask[line + index])) {
      out.add(paragraph);
    }
  }
  return out;
}

const TAG = /<\/?([A-Za-z][\w.:-]*)\b[^<>]*?\/?>/g;

/**
 * Is this block pure structure — MDX/HTML component tags with no prose?
 *
 * A hardware page carries one `<p><Img src="..." alt="" /></p>` block per
 * screenshot. Removing every tag leaves nothing, so the block has no natural
 * language: it must be copied byte for byte, never sent to the translator and
 * never replaced by a (possibly empty) translation. `<p>real prose</p>` keeps
 * its text after the strip and is still translated.
 */
export function isStructuralBlock(block) {
  // A `:::note` container looks like a component line but carries prose; it must
  // never be copied as structure.
  if (parseAdmonitionOpener(String(block).split('\n')[0])) return false;
  // A component line whose attribute literals carry natural-language text
  // (`<SectionCardList items={[{title: ...}]} />`) is language, not structure:
  // the tag strip below only sees tags, so it used to call the block structural
  // even though a reader sees the card titles. Pure structure (`<Img src=... />`,
  // `<Tabs>` / `</Tabs>`) has no such text and keeps its old verdict.
  if (hasTranslatableJsxProps(block)) return false;
  const lines = String(block).split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return false;
  let sawComponent = false;
  for (const line of lines) {
    if (!/^</.test(line)) return false;
    if (componentTagCount(line) > 0) sawComponent = true;
    const rest = line.replace(TAG, '').trim();
    if (rest !== '') return false;
  }
  return sawComponent;
}

/**
 * How many component tags a block carries. A translation that returns fewer has
 * eaten structure, which is never acceptable: the English block wins instead.
 */
export function componentTagCount(block) {
  return (String(block).match(/<\/?(?:Img|img|Tabs|TabItem|details|summary)\b/g) || []).length;
}


// ---------------------------------------------------------------------------
// Inline MDX/HTML component tags
//
// A translated block must keep the component structure of its English source: a
// lost `</ArgTable>`, or a prose `<var_name>` where the source has
// `` `<var_name>` ``, is valid Chinese but invalid MDX, and Docusaurus fails the
// whole build on it. Code fences, inline code and `\<tag>` escapes are masked
// first: a command sample that shows `<name>` is text, not a tag.
// ---------------------------------------------------------------------------

/** An MDX/HTML tag: `<Tag …>`, `</Tag>`, `<Tag … />`. Attributes are ignored. */
const MDX_TAG = /<\/?([A-Za-z][\w.:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

const TICK = String.fromCharCode(96);

/** Blank out everything that can never be a tag: fences, `code`, `\<tag>`. */
function maskTagless(text) {
  const source = String(text ?? '');
  // Mask in document-wide passes, never line by line: an inline code span may
  // wrap across lines, and a per-line pass leaves the second line unmasked --
  // `<hub@users.noreply.github.com>` inside a wrapped code span then looked
  // like an MDX tag, so the source's tag sequence depended on where the line
  // happened to break and a faithful translation was rejected.
  let out = blankRanges(source, inlineCodeEntries(source).map((entry) => [entry.start, entry.end]));
  out = blankRanges(out, fenceRanges(source));
  // An escaped angle bracket (`\<REASON\>`) is text, never a tag. Mask the
  // backslash *and* the `<` it escapes: masking only the backslash left the
  // `<REASON>` visible to MDX_TAG, so an escaped placeholder and a bare tag
  // had the same tag sequence and a translation that dropped the escape was
  // accepted -- the assembled page then failed the MDX compile and every
  // block of the page was reverted. An even number of backslashes is an
  // escaped backslash, so the `<` that follows it is a real tag start.
  return out.replace(/(\\+)</g, (match, slashes) =>
    slashes.length % 2 === 1 ? ' '.repeat(match.length) : `${' '.repeat(slashes.length)}<`,
  );
}

/** Every real tag of a block, in document order (attributes dropped). */
export function mdxTags(text) {
  const masked = maskTagless(text);
  const tags = [];
  for (const match of masked.matchAll(MDX_TAG)) {
    const raw = match[0];
    tags.push({
      raw,
      name: match[1],
      kind: raw.startsWith('</') ? 'close' : match[3] === '/' ? 'self' : 'open',
      index: match.index,
    });
  }
  return tags;
}

/** Canonical `kind:Name` fingerprint a translation has to keep. */
export function mdxTagSequence(text) {
  return mdxTags(text).map((tag) => `${tag.kind}:${tag.name}`);
}

const sameSequence = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);

/**
 * Do two texts carry exactly the same MDX tag sequence?
 *
 * The sequence is the structure contract a translation must keep. When it
 * matches, a candidate cannot be less balanced than the source it replaces,
 * even if the block is only a fragment of a larger component container and so
 * cannot be compiled in isolation.
 */
export function sameMdxTagSequence(left, right) {
  return sameSequence(mdxTagSequence(left), mdxTagSequence(right));
}

const countBy = (sequence) => {
  const counts = new Map();
  for (const key of sequence) counts.set(key, (counts.get(key) || 0) + 1);
  return counts;
};

/** The source's literal form of a tag it keeps as code, or null. */
function codeFormOf(source, name) {
  const escaped = `\\<${name}>`;
  if (source.includes(escaped)) return escaped;
  for (const ticks of [TICK, TICK + TICK, TICK.repeat(3)]) {
    const form = `${ticks}<${name}>${ticks}`;
    if (source.includes(form)) return form;
  }
  return null;
}

/**
 * A line that is nothing but one tag: `<ArgTable …>`, `</ArgTable>`, `<Img … />`.
 * These are the skeleton of a block-level component; MDX requires them to stand
 * on their own line, separated from prose by a blank line.
 */
const TAG_LINE = /^\s*<\/?[A-Za-z][^>]*\/?>\s*$/;

const isTagLine = (line) => TAG_LINE.test(line);

/** Text a line carries outside its tags. */
function payloadOf(line) {
  return line.replace(/<[^>]*>/g, '');
}

/** Rebuild a source line with a different text payload, keeping its tags. */
function withPayload(template, payload) {
  const open = template.indexOf('>');
  if (open < 0) return payload;
  const close = template.indexOf('<', open + 1);
  return `${template.slice(0, open + 1)}${payload}${close >= 0 ? template.slice(close) : ''}`;
}

/**
 * Reassemble a block-level component from the source's skeleton.
 *
 * Tag-only lines come from the source verbatim (attributes and all); a prose
 * line keeps the source's own inline tags and receives the translated payload.
 * Returns null when the two blocks cannot be lined up — the caller then keeps
 * the English block instead of guessing.
 */
function restoreSkeleton(source, target) {
  const sourceLines = source.split('\n');
  const targetLines = target.split('\n');
  const targetProse = targetLines.filter((line) => line.trim() !== '' && !isTagLine(line));
  const out = [];
  let next = 0;
  for (const line of sourceLines) {
    if (line.trim() === '') {
      out.push(line);
      continue;
    }
    if (isTagLine(line)) {
      out.push(line);
      continue;
    }
    const translated = targetProse[next];
    if (translated === undefined) return null;
    next += 1;
    out.push(withPayload(line, payloadOf(translated).trim() === '' ? payloadOf(line) : payloadOf(translated)));
  }
  if (next < targetProse.length) return null; // translated lines left over: shapes differ
  return out.join('\n');
}

/** The structural promise of a repaired block, checked without a compiler. */
function skeletonHolds(repaired, source) {
  const sourceLines = source.split('\n');
  const repairedLines = repaired.split('\n');
  if (sourceLines.length !== repairedLines.length) return false;
  for (let index = 0; index < sourceLines.length; index++) {
    const wantsTag = isTagLine(sourceLines[index]);
    if (wantsTag && !isTagLine(repairedLines[index])) return false;
    if (!wantsTag && isTagLine(repairedLines[index])) return false;
  }
  return true;
}

let compileSync = null;
/** Does this text parse as MDX? `null` = no compiler to ask. */
function mdxCompiles(text) {
  if (compileSync === null) {
    try {
      const require = createRequire(import.meta.url);
      const mdx = require('@mdx-js/mdx');
      compileSync = typeof mdx.compileSync === 'function' ? mdx.compileSync : false;
    } catch {
      compileSync = false;
    }
  }
  if (!compileSync) return null;
  try {
    compileSync(`${text}\n`, {jsx: true});
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove HTML comments (`<!-- … -->`) from translated text.
 *
 * MDX has no HTML comment syntax: `<!--` is read as a JSX tag and fails with
 * "Unexpected character `!` before name". The official English pages never keep
 * one (`materialize` strips them), so a comment in an overlay can only come from
 * the model. Fenced code stays byte-identical: a shell or C sample may contain
 * `<!--` legitimately, and it is code, not markup.
 */
export function stripMdxHtmlComments(text) {
  const source = String(text ?? '');
  if (!source.includes('<!--')) return source;
  const lines = source.split('\n');
  const mask = fenceMask(source);
  let inComment = false;
  const out = lines.map((line, index) => {
    if (mask[index]) return line;
    let rest = line;
    let kept = '';
    while (rest !== '') {
      if (!inComment) {
        const start = rest.indexOf('<!--');
        if (start < 0) {
          kept += rest;
          break;
        }
        kept += rest.slice(0, start);
        rest = rest.slice(start + 4);
        inComment = true;
      } else {
        const end = rest.indexOf('-->');
        if (end < 0) {
          rest = '';
          break;
        }
        rest = rest.slice(end + 3);
        inComment = false;
      }
    }
    return kept;
  });
  return out.join('\n');
}

/**
 * Make `target` carry exactly the component structure `source` carries.
 *
 * Three shapes, cheapest first:
 *
 *   1. Block-level JSX (tag-only lines such as `<ArgTable …>` / `</ArgTable>`):
 *      rebuilt from the source's skeleton, so the tags are never invented, only
 *      the prose is taken from the translation. This is the shape that broke the
 *      2026-12-02 build, and inserting a `</ArgTable>` into the translation was
 *      not enough: MDX wants the tag on its own line.
 *   2. Inline components (`<Badge …>x</Badge>`, `<var_name>`): the tag sequence is
 *      repaired in place — missing tags restored beside their source neighbour,
 *      extra ones dropped, a bare `<var_name>` re-wrapped the way the source
 *      keeps it.
 *   3. Anything still off — or that the MDX compiler rejects, when one is
 *      installed — falls back to the English source block, which is always valid.
 *
 * The result is therefore always parseable MDX; `unfixable` says the block lost
 * its translation because keeping it would have broken the build.
 */
/**
 * Restore the escapes the source uses on placeholder tags.
 *
 * The official manual writes `<REASON>` in prose as `\<REASON\>` so MDX renders
 * it instead of parsing a component. A translation (or a TM value) commonly
 * drops the backslashes; the bare tag is then a real JSX element and the page
 * stops compiling. Re-escaping a bare tag whose escaped form the source carries
 * is byte-safe: the rendered text is the same and the tag sequence returns to
 * the source's. Names are matched literally, longest first.
 */
function restoreEscapedPlaceholders(source, target) {
  const names = [...String(source ?? '').matchAll(/\\<([^<>\n\\]+)\\?>/g)]
    .map((match) => match[1])
    .sort((left, right) => right.length - left.length);
  let text = String(target ?? '');
  for (const name of names) {
    const pattern = new RegExp(`(?<!\\\\)${escapeRegExp(`<${name}>`)}`, 'g');
    text = text.replace(pattern, `\\<${name}\\>`);
  }
  return text;
}

/**
 * Inline code spans of `text`, outside fences, with their source positions.
 *
 * A span may wrap across lines (`\`tar --dereference\n--hard-dereference\``):
 * CommonMark allows any line ending inside the backticks. Parsing line by line
 * paired the closing backtick of such a span with the next opening one, so the
 * "code" it reported was really prose between the two spans. The structure
 * check then demanded that prose from a translation and rejected every
 * faithful answer, while `maskTagless` could expose an `<email@host>` inside
 * the span as an MDX tag. Segments outside fences are scanned as one text.
 */
export function inlineCodeEntries(text) {
  const entries = [];
  for (const segment of outsideFenceSegments(text)) {
    for (const match of segment.text.matchAll(/(`+)([\s\S]*?)\1/g)) {
      entries.push({
        raw: match[0],
        value: match[2],
        ticks: match[1].length,
        start: segment.offset + match.index,
        end: segment.offset + match.index + match[0].length,
      });
    }
  }
  return entries;
}

/** First occurrence of `value` in `text`, tolerant of re-wrapped whitespace. */
function findFlexible(text, value, from = 0) {
  if (!/\s/.test(value)) {
    const at = String(text).indexOf(value, from);
    return at < 0 ? null : {start: at, end: at + value.length};
  }
  const pattern = value.trim().split(/\s+/).map(escapeRegExp).join('\\s+');
  const re = new RegExp(pattern, 'g');
  re.lastIndex = from;
  const match = re.exec(String(text));
  return match ? {start: match.index, end: match.index + match[0].length} : null;
}

/**
 * Re-wrap inline code spans the translation left as plain text.
 *
 * The model often keeps the identifier but drops the backticks (`key-id`
 * instead of `` `key-id` ``). The structure check then rejects the answer, the
 * retry asks for the same sentence again and the block stays English forever.
 * Re-wrapping an occurrence of the exact source span is byte-safe: the text is
 * the one the source protected, only its Markdown role is restored. A span that
 * does not appear verbatim is left to the retry, and existing code spans are
 * never touched.
 */
export function repairInlineCode(source, target) {
  const text0 = String(target ?? '');
  if (!String(source ?? '').includes(TICK)) return {text: text0, changed: false, restored: []};
  // Keyed by the whitespace-normalised value: a wrapped code span is often
  // re-wrapped by the answer (`\`tar --dereference\n--hard-dereference\``
  // becomes one line), and the rendered code is the same text.
  const wanted = new Map();
  for (const entry of inlineCodeEntries(source)) {
    if (!entry.value.trim() || entry.value.includes(TICK)) continue;
    wanted.set(collapseWhitespace(entry.value), {value: entry.value, ticks: entry.ticks});
  }
  let text = text0;
  if (wanted.size === 0) return {text, changed: false, restored: []};
  for (const entry of inlineCodeEntries(text)) wanted.delete(collapseWhitespace(entry.value));
  const restored = [];
  for (const {value, ticks} of wanted.values()) {
    const ranges = inlineCodeEntries(text).map((entry) => [entry.start, entry.end]);
    const insideCode = (start, end) => ranges.some(([from, to]) => start < to && end > from);
    // `foo` inside `foobar` is not the protected identifier: only wrap a whole
    // token, so a short code span cannot cut a longer word in half.
    const word = /[A-Za-z0-9_]/;
    let from = 0;
    let found = null;
    for (;;) {
      const at = findFlexible(text, value, from);
      if (!at) break;
      const before = at.start > 0 ? text[at.start - 1] : '';
      const after = at.end < text.length ? text[at.end] : '';
      const cutsLeft = word.test(value[0] ?? '') && word.test(before);
      const cutsRight = word.test(value[value.length - 1] ?? '') && word.test(after);
      if (!cutsLeft && !cutsRight && !insideCode(at.start, at.end)) { found = at; break; }
      from = at.start + 1;
    }
    if (!found) continue;
    const mark = TICK.repeat(ticks);
    text = `${text.slice(0, found.start)}${mark}${text.slice(found.start, found.end)}${mark}${text.slice(found.end)}`;
    restored.push(value);
  }
  return {text, changed: restored.length > 0, restored};
}

export function repairMdxTags(source, target) {
  const src = String(source ?? '');
  const original = String(target ?? '');
  const tgt = restoreEscapedPlaceholders(src, original);
  const result = {text: tgt, changed: false, unfixable: false, added: [], removed: [], bareRestored: 0};
  // A block is often a fragment of a larger component container (a table row,
  // the body of an admonition), so it cannot compile on its own. The isolated
  // compile is only a verdict on the *translation* when the English source
  // itself compiles in isolation; otherwise structure (tag sequence, skeleton,
  // fences) is the whole promise, exactly like the page-level rule that does
  // not blame a translation for a source the bare compiler rejects. Asked
  // lazily: the common case (the answer compiles) must not pay for it.
  let sourceCompiles;
  const sourceCanCompile = () => {
    if (sourceCompiles === undefined) sourceCompiles = mdxCompiles(src);
    return sourceCompiles;
  };
  if (sameSequence(mdxTagSequence(src), mdxTagSequence(tgt))) {
    const compiles = mdxCompiles(tgt);
    if (compiles !== false || sourceCanCompile() === false) return result;
  }

  const finish = (text, extra = {}) => {
    Object.assign(result, extra);
    const compiles = mdxCompiles(text);
    if (compiles === false && sourceCanCompile() !== false) {
      // Nothing was applied: the block falls back to English as a whole.
      result.text = src;
      result.unfixable = true;
      result.added = [];
      result.removed = [];
      result.bareRestored = 0;
      return result;
    }
    result.text = text;
    result.changed = text !== original;
    return result;
  };

  // 1) block-level component: rebuild from the source skeleton
  if (src.split('\n').some(isTagLine)) {
    const restored = restoreSkeleton(src, tgt);
    if (restored !== null && skeletonHolds(restored, src)) {
      const before = mdxTagSequence(tgt);
      const added = mdxTagSequence(restored)
        .filter((key) => !before.includes(key))
        .map((key) => key.slice(key.indexOf(':') + 1));
      return finish(restored, {added, removed: []});
    }
    result.text = src;
    result.unfixable = true;
    return result;
  }

  // 2) inline components
  const want = mdxTagSequence(src);
  const wantSet = new Set(want);
  let text = tgt;

  // 2a) bare `<var_name>` where the source keeps it as code
  for (let guard = 0; guard < 20; guard++) {
    const bare = mdxTags(text).find((tag) => !wantSet.has(`${tag.kind}:${tag.name}`));
    if (!bare) break;
    const form = codeFormOf(src, bare.name);
    if (!form) break;
    const at = maskTagless(text).indexOf(bare.raw);
    if (at < 0) break;
    text = text.slice(0, at) + form + text.slice(at + bare.raw.length);
    result.bareRestored += 1;
  }

  // 2b) tags the source does not have
  for (let guard = 0; guard < 50; guard++) {
    const have = countBy(mdxTagSequence(text));
    const allowed = countBy(want);
    let victim = null;
    for (const [key, count] of have) {
      if (count > (allowed.get(key) || 0)) {
        victim = key;
        break;
      }
    }
    if (!victim) break;
    const split = victim.indexOf(':');
    const kind = victim.slice(0, split);
    const name = victim.slice(split + 1);
    const candidates = mdxTags(text).filter((tag) => tag.kind === kind && tag.name === name);
    const tag = candidates[candidates.length - 1];
    const at = maskTagless(text).indexOf(tag.raw);
    if (at < 0) break;
    text = text.slice(0, at) + text.slice(at + tag.raw.length);
    result.removed.push(name);
  }

  // 2c) tags the target lost, placed beside the neighbour the source has there
  for (let guard = 0; guard < 50; guard++) {
    const have = countBy(mdxTagSequence(text));
    const missingKey = want.find((key) => (have.get(key) || 0) < (countBy(want).get(key) || 0));
    if (!missingKey) break;
    const sourceTag = mdxTags(src).find((tag) => `${tag.kind}:${tag.name}` === missingKey);
    if (!sourceTag) break;
    const at = text.length;
    text = `${text}${sourceTag.raw}`;
    result.added.push(sourceTag.name);
  }

  return finish(text, {added: result.added, removed: result.removed, bareRestored: result.bareRestored});
}


/**
 * Rows of a Markdown table, or null when `text` is not one.
 *
 * A row may wrap across lines: a line that does not start with `|` continues
 * the row above it.
 */
export function tableRows(text) {
  const lines = String(text ?? '').split('\n');
  const first = lines.findIndex((line) => line.trim() !== '');
  if (first < 0 || !/^\s*\|/.test(lines[first])) return null;
  if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[first + 1] ?? '')) return null;
  const rows = [];
  for (let index = first; index < lines.length; index++) {
    const line = lines[index];
    if (/^\s*\|/.test(line)) rows.push(line);
    else if (line.trim() === '') return null;
    else if (rows.length) rows[rows.length - 1] += `\n${line}`;
    else return null;
  }
  return {prefix: lines.slice(0, first), rows};
}

/**
 * Keep a Markdown table's structure by restoring the rows a translation broke.
 *
 * A wide table is one block, and the model cannot hold hundreds of emphasis
 * markers, links and code spans. Rejecting the whole block (the old behaviour)
 * kept the page pending forever; accepting it as-is breaks the render. Each row
 * is a self-contained unit, so a row whose MDX tag sequence, link targets or
 * code spans differ from its English row is put back to English while the other
 * rows keep their translation.
 *
 * Rows are paired by their first cell (the property name, which is an
 * identifier and normally survives), so a row the model merged or dropped does
 * not shift every later row. A source row with no verified counterpart is
 * written in English and an unpaired target row is dropped: the result is
 * always the source's row skeleton with translated cells where they were
 * proven safe. Never invents a row.
 *
 * @returns {{text: string, changed: boolean, rows: number[], kept: number}}
 */
export function repairTableRows(source, target) {
  const src = tableRows(source);
  const tgt = tableRows(target);
  if (!src || !tgt || src.rows.length < 3) {
    return {text: String(target ?? ''), changed: false, rows: [], kept: 0};
  }
  const rowKey = (row) => {
    const cells = row.split('\n')[0].split(/(?<!\\)\|/);
    const first = (cells[1] ?? '').trim();
    const match = /^\**([A-Za-z0-9_.:-]+)/.exec(first);
    return match ? match[1] : '';
  };
  const srcKeys = src.rows.map(rowKey);
  const tgtIndex = new Map();
  for (let index = 0; index < tgt.rows.length; index++) {
    const key = rowKey(tgt.rows[index]);
    if (key && !tgtIndex.has(key)) tgtIndex.set(key, index);
  }
  // The first cell is translated together with the rest of the row, so the
  // target key is not the source key (`**Forwarding**` -> `**转发**`). When the
  // row count is preserved, pair by position: the model kept the table's
  // skeleton and the structure test below still decides every row. Key pairing
  // stays for the merged/dropped-row case, where positions would shift.
  const byPosition = tgt.rows.length === src.rows.length;
  const code = (row) => inlineCodeEntries(row).map((entry) => collapseWhitespace(entry.value));
  const out = [];
  const rows = [];
  let kept = 0;
  for (let index = 0; index < src.rows.length; index++) {
    const sourceRow = src.rows[index];
    // The separator is punctuation; the header is paired by position.
    if (index === 1) { out.push(sourceRow); continue; }
    let candidate = null;
    if (index === 0) {
      candidate = tgt.rows[0] ?? null;
    } else if (byPosition) {
      candidate = tgt.rows[index] ?? null;
    } else {
      const at = tgtIndex.get(srcKeys[index]);
      if (at !== undefined) { candidate = tgt.rows[at]; tgtIndex.delete(srcKeys[index]); }
    }
    const safe =
      candidate !== null &&
      sameMdxTagSequence(sourceRow, candidate) &&
      sameSequence(linkTargets(sourceRow), linkTargets(candidate)) &&
      sameSequence(code(sourceRow), code(candidate));
    if (safe) {
      out.push(candidate);
      if (index >= 2) kept += 1;
    } else {
      out.push(sourceRow);
      rows.push(index);
    }
  }
  // An unpaired target row the model invented is dropped: it has no source row
  // to be verified against.
  const text = [...src.prefix, ...out].join('\n');
  return {text, changed: text !== String(target ?? ''), rows, kept};
}

/**
 * Replace translatable blocks of `body`, copying fenced code, the bytes between
 * blocks, and anything the replacer declines. `replacer` receives the block text
 * and returns Chinese text or null.
 *
 * The unit is `splitBlockSpans`, not the blank-line `segments`: an admonition is
 * one block even when a blank line separates its title from its body. Splitting
 * on blank lines there handed the opener and the first paragraph to the replacer
 * as one fragment and the remaining paragraphs as another, so a `:::note` with
 * two paragraphs came back half translated (`:::note` + English paragraph, then a
 * Chinese paragraph + `:::`). The memory entry was then keyed by that mixed text,
 * which no later rebuild could match against the English source.
 */
export function translateBlocks(body, replacer) {
  const source = String(body);
  const out = [];
  let hits = 0;
  let misses = 0;
  const tags = {repaired: 0, added: 0, removed: 0, bare: 0};
  let cursor = 0;
  for (const span of splitBlockSpans(source)) {
    // Keep the blank lines and indentation before the block exactly as written.
    out.push(source.slice(cursor, span.start));
    cursor = span.end;
    const block = span.text;
    if (span.code) {
      out.push(block);
      continue;
    }
    // Structure is copied, never translated: a component-only block has no
    // natural language, and a replacer that returns '' would delete the picture.
    if (isStructuralBlock(block) || isTagOnlyBlock(block)) {
      out.push(block);
      continue;
    }
    // `<center>![](./img/x.webp)</center>` is a picture, not prose. Sending it to
    // a translator (or looking it up in a memory that stored a caption-only
    // variant) dropped the whole line; the picture now always stays.
    if (isImageBlock(block)) {
      out.push(block);
      continue;
    }
    // Look the block up in its original bytes, not in the sentinel-guarded
    // text: `normalize` already drops anchors from the TM key, while TM values
    // keep their real `#fragment` / `{#id}`. Guarding the lookup made every
    // anchored hit look like a translation that ate an anchor on the way out.
    // Slots are still derived from the source so the output check below can
    // verify the translation kept every anchor byte-for-byte.
    const guarded = protectAnchors(block);
    const replacement = replacer(block);
    if (replacement === null || replacement === undefined) {
      out.push(block);
      misses++;
    } else if (
      componentTagCount(replacement) < componentTagCount(block) ||
      imageTagCount(replacement) < imageTagCount(block)
    ) {
      // The translation dropped a component the English block carried; an
      // English block is acceptable, a page missing its pictures is not.
      out.push(block);
      misses++;
    } else {
      // Output-side guard is unchanged: restoreAnchors still rejects a missing
      // slot. Only the representation of the value changes - code the source's
      // anchors back into sentinels first, because the TM returns real bytes.
      const restored = restoreAnchors(guardSourceAnchors(replacement, guarded.slots), guarded.slots);
      if (restored.missing.length) {
        // The translation ate an anchor sentinel. Keep the English block: a
        // dead `#fragment` is worse than an untranslated paragraph.
        out.push(block);
        misses++;
      } else {
        // Inline MDX/HTML tags are structure too: a translation that drops
        // `</ArgTable>` or writes a code sample's `<var_name>` as a bare tag
        // breaks the build. Repair from the source, or keep the English block.
        const fixedTags = repairMdxTags(block, restored.text);
        if (fixedTags.unfixable) {
          out.push(block);
          misses++;
        } else {
          out.push(fixedTags.text);
          hits++;
          if (fixedTags.changed) {
            tags.repaired += 1;
            tags.added += fixedTags.added.length;
            tags.removed += fixedTags.removed.length;
            tags.bare += fixedTags.bareRestored;
          }
        }
      }
    }
  }
  out.push(source.slice(cursor));
  return {body: out.join(''), hits, misses, tags};
}

/**
 * Monotonic alignment of English and Chinese blocks.
 *
 * Counts rarely match exactly: a translation may drop a horizontal rule or merge
 * two short paragraphs. Pairing by index would then shift every following block
 * and make whole pages look untranslated, so the pairing is computed with a
 * small dynamic program over block shapes.
 */
/**
 * A block that is only pictures (optionally wrapped in HTML/emphasis): no prose,
 * and it must never pair with or be replaced by prose.
 */
export function isImageBlock(block) {
  const text = String(block);
  if (!/!\[/.test(text)) return false;
  const stripped = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    // `<center>…</center>`, `<p>…</p>` and any other wrapper the manual uses
    // around a screenshot carry no text of their own.
    .replace(/<\/?[A-Za-z][^<>]*?>/g, '')
    .replace(/[*_`\s]/g, '');
  return stripped === '';
}

/** Number of Markdown image occurrences in a block. */
export function imageTagCount(block) {
  return (String(block).match(/!\[[^\]]*\]\([^)]*\)/g) || []).length;
}

/** A single line that is nothing but one component tag (`<WideTable>`, `</WideTable>`). */
const TAG_ONLY_LINE = /^\s*<\/?[A-Za-z][\w.:-]*\b[^<>]*?\/?>\s*$/;

/**
 * True when every line of the block is one whole component tag.
 *
 * `<WideTable>` / `</WideTable>` (and `<Tabs>` / `</Tabs>`) carry no language:
 * the English source owns them. They must never be looked up, paired or swapped
 * — an opener on one side was paired with the closer on the other and the page
 * shipped an orphan `</WideTable>`.
 */
export function isTagOnlyBlock(block) {
  const lines = String(block).split('\n');
  if (!(lines.length > 0 && lines.every((line) => TAG_ONLY_LINE.test(line)))) return false;
  // A tag-only line is only structure when its attributes carry no language:
  // `<SectionCardList items={[{title: 'Quick Guides', ...}]} />` renders English
  // card text, so treating it as structure was the silent skip that left the
  // hardware landing page English while the page reported full.
  return !hasTranslatableJsxProps(block);
}

// ---------------------------------------------------------------------------
// Deliberately-English policy and notation
// ---------------------------------------------------------------------------

/**
 * Canonical form used by the keep-English prefix policy.
 *
 * The configured entries are written as single-line prefixes, while the block
 * a page actually yields keeps the author's line breaks (`- dst-port` on one
 * line, `- src-port` on the next). Comparing raw bytes therefore never matched
 * a multiline block, and the whole list was effectively dead. Collapsing all
 * whitespace runs to one space makes the two spellings the same prefix; it does
 * not change any other byte of the block.
 */
export function collapseWhitespace(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

const ENGLISH_ONLY_REGEX = new Map();

/** Compile (and cache) one configured regex; a broken pattern matches nothing. */
function englishOnlyRegex(pattern, flags = 'u') {
  const key = `${flags}\u0000${pattern}`;
  if (ENGLISH_ONLY_REGEX.has(key)) return ENGLISH_ONLY_REGEX.get(key);
  let compiled = null;
  try {
    compiled = new RegExp(pattern, flags);
  } catch {
    compiled = null;
  }
  ENGLISH_ONLY_REGEX.set(key, compiled);
  return compiled;
}

/**
 * Does `text` match one of the deliberately-English policy entries?
 *
 * An entry is either a literal prefix or a pattern:
 *
 *   - `'Board type:'`             literal prefix, compared after whitespace
 *                                 collapsing (so it also matches a multiline
 *                                 block that starts with the same words);
 *   - `'re:^>\\s*(?::|/)'`         a regex entry, marked with the `re:` prefix;
 *   - `{regex: '...', flags: 'i'}` an explicit object form for a pattern whose
 *                                 syntax would be ambiguous as a literal;
 *   - `{matcher: 'notation-list'}` a named structural matcher (see
 *                                 `ENGLISH_ONLY_MATCHERS`); `options.names`
 *                                 supplies the configured product/platform
 *                                 names so the YAML stays the only word list.
 *
 * Matching is anchored by the author's own pattern: a literal entry keeps the
 * historical `startsWith` semantics, a regex entry is only as broad as it is
 * written. The list is data (`config/english-only-blocks.yml`), so a new class
 * of notation is added there, never as a branch in this function.
 */
export function englishOnlyMatch(text, entries = [], options = {}) {
  const flat = collapseWhitespace(text);
  if (!flat) return null;
  let index = 0;
  for (const entry of entries || []) {
    if (entry === null || entry === undefined) continue;
    index += 1;
    if (typeof entry === 'object') {
      if (typeof entry.regex === 'string') {
        const flags =
          typeof entry.flags === 'string' && /^[dgimsuvy]*$/.test(entry.flags) ? entry.flags : 'u';
        const compiled = englishOnlyRegex(entry.regex, flags);
        if (compiled && compiled.test(flat)) return {rule: 'regex', index, entry: entry.regex};
      }
      if (typeof entry.matcher === 'string') {
        const matcher = ENGLISH_ONLY_MATCHERS[entry.matcher];
        if (matcher && matcher(String(text ?? ''), options)) {
          return {rule: entry.matcher, index, entry: entry.matcher};
        }
      }
      continue;
    }
    const value = String(entry);
    const regexForm = /^re:([\s\S]+)$/.exec(value);
    if (regexForm) {
      const compiled = englishOnlyRegex(regexForm[1]);
      if (compiled && compiled.test(flat)) return {rule: 'regex', index, entry: regexForm[1]};
      continue;
    }
    const prefix = collapseWhitespace(value);
    if (prefix && flat.startsWith(prefix)) return {rule: 'prefix', index, entry: value};
  }
  return null;
}

/**
 * Does `text` match one of the deliberately-English policy entries?
 *
 * Boolean form of `englishOnlyMatch`; the pair is one authority so a caller
 * can never see "matched" without the rule id that explains it.
 */
export function matchesEnglishOnly(text, entries = [], options = {}) {
  return englishOnlyMatch(text, entries, options) !== null;
}

/** Escape a literal for use inside a regular expression. */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Remove every configured policy name from `text` (whole token, any case).
 *
 * Names are data (`english-only-blocks.yml#policy-words` plus glossary
 * self-mappings); longest first so `CPE RouterMode` is removed before `CPE`.
 * The same removal drives the mixed-block check in `units.mjs`, so a name added
 * to the list is honoured everywhere.
 */
export function stripPolicyNames(text, names = []) {
  let rest = String(text ?? '');
  for (const name of [...names].sort((left, right) => right.length - left.length)) {
    if (name.length < 2) continue;
    rest = rest.replace(
      new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`, 'gi'),
      ' ',
    );
  }
  return rest;
}

/** Longest run of consecutive natural-language words (see `isNotationToken`). */
export function longestNaturalWordRun(text) {
  const source = stripHtmlMarkup(text).replace(/[`*~]+/g, ' ');
  let run = 0;
  let best = 0;
  for (const token of source.split(/\s+/)) {
    if (!token || isNotationToken(token)) {
      run = 0;
      continue;
    }
    const words = token.match(/[A-Za-z]{2,}/g) || [];
    if (words.length === 0) {
      run = 0;
      continue;
    }
    run += words.length;
    if (run > best) best = run;
  }
  return best;
}

const LIST_ITEM = /^(?:[-*+]|\d+[.)])\s+/;

/**
 * Items of a markdown list, or null when `text` is not one.
 *
 * Both spellings the pages use are accepted: one item per line, and several
 * items on one line (`- a - b - c`, which is what a list becomes after the
 * whitespace folding the prefix policy uses).
 */
function listItems(text) {
  const lines = String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 0 && lines.every((line) => LIST_ITEM.test(line))) {
    return lines.map((line) => line.replace(LIST_ITEM, ''));
  }
  const flat = collapseWhitespace(text);
  if (!LIST_ITEM.test(flat)) return null;
  const items = flat
    .split(/(?:^|\s)(?:[-*+]|\d+[.)])\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : null;
}

/**
 * Block-level HTML tags: their boundaries separate words, so a `<li>` list
 * reads as several phrases instead of one glued token.
 */
const HTML_BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'br', 'caption', 'dd', 'details', 'div',
  'dl', 'dt', 'figcaption', 'figure', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table',
  'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
]);

/** Named entities the manual actually writes; numeric ones are decoded too. */
const HTML_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', hellip: '…', middot: '·', times: '×',
  copy: '©', reg: '®', trade: '™', rarr: '→', larr: '←', le: '≤', ge: '≥', ne: '≠',
};

/**
 * One HTML/MDX tag starting at `index`, or null when the `<` is text.
 *
 * Quote-aware, because an attribute value may carry `>` (`href="a>b"`), and an
 * escaped `\<placeholder>` is literal text, never a tag.
 */
function tagAt(text, index) {
  if (text[index] !== '<') return null;
  if (index > 0 && text[index - 1] === '\\') return null;
  let quoted = null;
  for (let at = index + 1; at < text.length; at++) {
    const char = text[at];
    if (quoted) {
      if (char === quoted) quoted = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quoted = char;
      continue;
    }
    if (char === '>') {
      const raw = text.slice(index, at + 1);
      const name = /^<\/?([A-Za-z][\w.:-]*)/.exec(raw)?.[1] ?? '';
      return {raw, name: name.toLowerCase(), end: at + 1};
    }
    // A second `<` before the closing `>` means this was not a tag after all.
    if (char === '<') return null;
  }
  return null;
}

/** Decode the HTML entities in `text`; unknown ones stay verbatim. */
function decodeHtmlEntities(text) {
  return String(text ?? '').replace(
    /&(?:#x([0-9a-f]+)|#(\d+)|([a-z][a-z0-9]*));/gi,
    (match, hex, decimal, name) => {
      try {
        if (hex) return String.fromCodePoint(parseInt(hex, 16));
        if (decimal) return String.fromCodePoint(parseInt(decimal, 10));
      } catch {
        return match;
      }
      return HTML_ENTITIES[String(name).toLowerCase()] ?? match;
    },
  );
}

/**
 * Visible text of a fragment that carries HTML/MDX markup.
 *
 * The prose question ("is there an English sentence here?") must be asked of
 * what a reader sees, not of the markup: `<li>Configurable ports</li>` is a
 * phrase, while the raw token `<li>Configurable` looks like notation because
 * `<` and `>` are notation punctuation. Tags are dropped (block-level ones
 * become line breaks so list items stay separate), HTML comments are removed
 * and entities are decoded. Markdown syntax is left untouched: the callers
 * already know how to read it.
 */
export function stripHtmlMarkup(text) {
  const source = String(text ?? '');
  if (!/[<&]/.test(source)) return source;
  let out = '';
  for (let at = 0; at < source.length; ) {
    if (source.startsWith('<!--', at)) {
      const end = source.indexOf('-->', at + 4);
      if (end !== -1) {
        out += ' ';
        at = end + 3;
        continue;
      }
    }
    const tag = tagAt(source, at);
    if (tag) {
      out += HTML_BLOCK_TAGS.has(tag.name) ? '\n' : ' ';
      at = tag.end;
      continue;
    }
    out += source[at];
    at += 1;
  }
  return decodeHtmlEntities(out);
}

/** Is every whitespace token of `text` notation? Empty text is notation. */
function isNotationText(text) {
  const flat = collapseWhitespace(text);
  if (!flat) return true;
  return flat.split(/\s+/).every((token) => isNotationToken(token));
}

/**
 * A list whose every item is notation, a link label, inline code or a policy
 * name: a product/vendor list, a placeholder list (`- [slot] - [model]`) or a
 * command list (`- :put - /ip route get`).
 *
 * One ordinary English word that no policy covers rejects the whole block, so a
 * list of prose items ("- Enable the interface") is still queued.
 */
export function isNotationList(text, {names = []} = {}) {
  const items = listItems(text);
  if (!items) return false;
  for (const item of items) {
    // An image item is notation. A link is judged by its label: the target is
    // structure, never language.
    let value = stripHtmlMarkup(String(item))
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
    // Inline code is notation whatever it spells: `find gateway=1.1.1.1`.
    if (/^(?:`[^`]*`(?:\s+|$))+$/.test(value.trim())) continue;
    value = stripPolicyNames(value, names);
    for (const token of value.split(/\s+/)) {
      if (!token) continue;
      if (!isNotationToken(token)) return false;
    }
  }
  return true;
}

/**
 * A list whose items are hardware/software model names: `- RB750Gr3 (hEX)`.
 *
 * A product catalogue writes one model per item, and the model token mixes
 * letters and digits (`RBcAP-2nD`, `CRS328-4C-20S-4S+RM`, `L41G-2axD`). The
 * rest of an item is a parenthesised product name, a comma-separated model
 * alias or a revision (`r2`) - names and notation, never a sentence.
 *
 * This is a class rule, not a word list: one ordinary English word outside
 * the parentheses rejects the item (`- RB5009 has eight ports`), so a prose
 * list is still queued. The leading token must look like a model designation
 * (see `isModelToken`), so `- Windows is supported` is not a model list either.
 */
export function isModelList(text) {
  const items = listItems(text);
  if (!items || items.length === 0) return false;
  for (const item of items) {
    const value = stripHtmlMarkup(String(item)).trim();
    const match = /^([A-Za-z0-9+._/-]+)(.*)$/.exec(value);
    if (!match) return false;
    if (!isModelToken(match[1])) return false;
    // Parenthesised product names and the alias after a comma are names.
    const rest = match[2].replace(/\([^)]*\)/g, ' ').replace(/[,，].*$/, ' ');
    for (const token of rest.split(/\s+/)) {
      if (!token) continue;
      if (!isNotationToken(token)) return false;
    }
  }
  return true;
}

/**
 * Is one leading list token a model/part number?
 *
 * A digit is the ordinary signal (`RB750Gr3`, `CRS328-4C-20S-4S+RM`). Some
 * models are letters only (`RBLHGR`, `RBSXTR`), so an all-caps designation or
 * an internal capital (`cAPGi`, `hEX`) also counts. An ordinary capitalised
 * English word (`Windows`, `Chateau`) does not, which keeps a prose list out.
 */
function isModelToken(token) {
  const value = String(token ?? '');
  if (!/[A-Za-z]/.test(value)) return false;
  if (/\d/.test(value)) return true;
  return /^[A-Z0-9+._/-]{2,}$/.test(value) || /[a-z][A-Z]/.test(value);
}

const TABLE_SEPARATOR = /^\|?[\s:|-]+\|?$/;

/**
 * A markdown table of parameter names, flags and values with no prose sentence.
 *
 * A cell is admitted when it is a notation token (`*mode*`, `2ghz-b/g/n`,
 * `192.168.88.1/24`, `V`), a policy name, or at most two ordinary words
 * (`station`, `outdoor`). A cell with three or more words, or sentence
 * punctuation, rejects the table, so a description column with real sentences
 * is still translated. At least half of the non-empty cells must be notation,
 * so a table of plain English words is never mistaken for a parameter table.
 */
export function isParameterTable(text, {names = []} = {}) {
  const lines = String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return false;
  if (!lines.every((line) => line.startsWith('|'))) return false;
  let cells = 0;
  let notationCells = 0;
  for (const line of lines) {
    if (TABLE_SEPARATOR.test(line)) continue;
    for (const rawCell of line.replace(/^\|/, '').replace(/\|$/, '').split('|')) {
      const cell = rawCell.trim();
      if (!cell) continue;
      cells += 1;
      // Judge the cell by what it renders, not by its markup: a `<ul>` of
      // English phrases used to be one notation token (`<`, `>` and `"` are
      // notation punctuation), so a prose table counted as 91% notation and
      // the planner skipped it as deliberately English.
      const visible = stripHtmlMarkup(cell).trim();
      const hadMarkup = visible !== cell;
      // A cell with no markup keeps the historical test byte for byte. The
      // HTML-aware analysis below exists to see *through* markup, not to
      // re-classify plain Markdown (a model list like `**RB SXT series**` is
      // still notation even though `series` is an ordinary word).
      if (!hadMarkup && isNotationToken(cell)) {
        notationCells += 1;
        continue;
      }
      if (isNotationText(visible)) {
        notationCells += 1;
        continue;
      }
      const value = stripPolicyNames(
        visible
          .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
          .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'),
        names,
      ).trim();
      if (!value) {
        if (hadMarkup) notationCells += 1;
        continue;
      }
      const words = naturalLanguageWords(value);
      if (words.length >= 3) return false;
      if (/[.!?](?:\s|$)/.test(value)) return false;
      // A short label wrapped in markup (`<code>enabled</code>`) is notation,
      // not prose; a plain two-word cell keeps the historical ratio treatment.
      if (hadMarkup && words.length <= 2) notationCells += 1;
    }
  }
  return cells > 0 && notationCells >= Math.max(2, Math.ceil(cells * 0.5));
}

/** Cells of one Markdown table row (outer pipes removed). */
function rowCells(row) {
  const line = String(row ?? '').split('\n')[0];
  if (!/^\s*\|/.test(line)) return [];
  return line
    .replace(/^\s*\|/, '')
    .replace(/\|\s*$/, '')
    .split(/(?<!\\)\|/);
}

const FUNCTION_WORDS = new Set([
  'a', 'an', 'the', 'of', 'for', 'and', 'or', 'to', 'with', 'by', 'from', 'in', 'on',
  'at', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'can', 'could', 'will',
  'would', 'must', 'should', 'may', 'might', 'this', 'that', 'these', 'those', 'it',
  'its', 'their', 'they', 'we', 'you', 'your', 'our', 'not',
]);

/**
 * Does this cell read as an English sentence rather than a list of names?
 *
 * A capitalised name sequence (`Go Daddy Root Certificate Authority`) and a
 * product list (`Audience LTE kit, Chateau`) have many words but no sentence
 * evidence; flagging them would keep every data table pending forever. The
 * signal is grammatical: a function word, two adjacent lower-case words, a
 * sentence mark after several words, or a long run with several lower-case
 * words.
 */
function sentenceEvidence(text) {
  const words = naturalLanguageWords(text);
  if (words.length < 3) return false;
  if (words.some((word) => FUNCTION_WORDS.has(word))) return true;
  const source = String(text);
  const matches = [...source.matchAll(/[A-Za-z][A-Za-z'’-]*/g)];
  const meaningful = matches.filter((match) => !isNotationToken(match[0]));
  const lower = meaningful.filter((match) => /^[a-z]{3,}/.test(match[0]));
  for (let index = 1; index < meaningful.length; index++) {
    const previous = meaningful[index - 1];
    const current = meaningful[index];
    // Adjacency is a property of the text, not of the filtered token list:
    // `memory、disk` are two names in a list, not two adjacent words of a
    // sentence. Dropping notation first used to hide the separator and made
    // every enum list read as English prose.
    const gap = source.slice(previous.index + previous[0].length, current.index);
    if (!/^\s+$/.test(gap)) continue;
    if (/^[a-z]{3,}/.test(previous[0]) && /^[a-z]{3,}/.test(current[0])) return true;
  }
  if (/[.:;!?]\s*$/.test(String(text).trim()) && words.length >= 4) return true;
  return words.length >= 8 && lower.length >= 3;
}

/**
 * Language content of one table cell: natural-language word count, the number
 * of Han characters and whether it reads as a sentence, measured on what a
 * reader sees.
 *
 * Markup, image alt text, link labels and inline code are removed first, for
 * the same reason `isParameterTable` strips them: `<li>Enable the port</li>`
 * is three words, while the raw token `<li>Enable` looks like notation.
 */
function cellLanguage(cell, names = []) {
  const text = stripPolicyNames(
    // Commands and examples are notation, not language: a `<code>` run is
    // removed before the sentence test, or an Example column full of shell
    // commands reads as an English sentence and keeps the row pending.
    stripHtmlMarkup(String(cell).replace(/<(code|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, ' '))
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      // A link label is a page title or a product name, translated by its own
      // policy; it must not decide that the cell is an English sentence.
      .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/`[^`]*`/g, ' '),
    names,
  );
  // Ordinary sentence words are lower case. A capitalised sequence is a name
  // (`Server Name Indication`, `Go Daddy Root Certificate Authority`) and a
  // technical term stays English in a translated row; neither may tip the
  // balance. `naturalLanguageWords` lower-cases, so count the tokens here.
  const lower = (text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).filter(
    (token) => /^[a-z]{2,}/.test(token) && !isNotationToken(token),
  ).length;
  // A cell that is a list of names or values has no sentence in it: no
  // function word and no sentence punctuation. `memory、disk、echo、remote` is
  // an enum list, and `dot1x (guest vlan)` is a value with its qualifier; both
  // used to be counted as untranslated English rows and kept their pages
  // pending forever.
  const tokens = text.split(/\s+/).filter(Boolean);
  const hasFunctionWord = tokens.some((token) =>
    FUNCTION_WORDS.has(token.toLowerCase().replace(/^[^a-z]+|[^a-z']+$/g, '')),
  );
  const sentenceMark = /[.!?](?:\s|$)/.test(text);
  return {
    words: naturalLanguageWords(text).length,
    lower,
    cjk: (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length,
    prose: sentenceEvidence(text),
    list: !hasFunctionWord && !sentenceMark,
  };
}

/**
 * Is one Markdown table row still English prose?
 *
 * A row counts when one of its cells reads as an English sentence and the
 * English is not a small remainder of an otherwise translated cell. The second
 * half of the rule is what keeps a translated row with a few technical names
 * (`两步式 Ordinary Clock 和 Boundary Clock`) from looking untranslated, while
 * a row whose label was translated and whose body was not (30 English words
 * next to two Han characters) still counts.
 */
export function tableRowIsEnglish(row, {names = [], header = false} = {}) {
  const cells = rowCells(row);
  // A header row is a phrase per cell (`| Profile | profile= | Use |`), so the
  // per-cell sentence test below would skip it forever. A header is judged
  // word by word (see `headerCellIsEnglish`); a parameter table never reaches
  // this point because `tableRowsUntranslated` exempts it as a whole.
  if (header) {
    // Latin letters alone are not a debt: a translated header keeps acronyms
    // and identifiers (`PTP 端口`, `vendor-id`, `AES-CBC`, `DSCP 标签`). Flag
    // only a word that is language by the same notation test the body uses.
    return cells.some((cell) => headerCellIsEnglish(cell, names));
  }
  for (let index = 0; index < cells.length; index++) {
    // In a multi-column table the first cell is the row's key: a parameter name,
    // a model, a feature label. Its enum spellings (`no | yes`) and identifiers
    // are notation even when they contain ordinary words, so they must not
    // decide that a translated row is English. The header has no key cell.
    if (!header && index === 0 && cells.length > 1) continue;
    const cell = cells[index];
    const {lower, cjk, prose, list} = cellLanguage(cell, names);
    // A list of names or values is notation, not an untranslated sentence.
    // The exemption is limited to cells that already carry Han characters or
    // that use a Chinese list separator: a plain English cell such as
    // `Enable port forwarding` has no separator and stays prose.
    const listIsNotation = list && (cjk > 0 || /[、，]/.test(cell));
    // The English must outweigh the translated text, not merely exist: a
    // translated row that keeps a technical phrase (`Virtual Routing and
    // Forwarding 实例`) has a few English words next to a few Han characters
    // and is not untranslated.
    if (prose && !listIsNotation && lower * 1.5 >= cjk && lower >= 2) return true;
  }
  return false;
}

/**
 * Does one header cell still carry an English word?
 *
 * The header is labels, not sentences, so "has Latin letters" is too coarse:
 * it keeps a fully translated header pending forever because of the acronyms
 * a technical label must keep. Extract the Latin runs and judge each with the
 * shared notation rule; a plain word (`Property`, `Offload`, `Home`) is
 * language, an acronym or identifier (`PTP`, `vendor-id`, `AES-CBC`) is not.
 */
function headerCellIsEnglish(cell, names = []) {
  const text = stripPolicyNames(
    stripHtmlMarkup(String(cell ?? '')).replace(/`[^`]*`/g, ' '),
    names,
  );
  // A header cell that already carries target text is a translated label with
  // technical terms left in English (`硬件卸载（HW Offload）`, `Dante 优先级`,
  // `容量 (Ah)`). Judge the remainder with the body's balance rule instead of
  // flagging every plain word: Latin letters next to more Han characters are
  // not untranslated English.
  const {lower, cjk} = cellLanguage(text, names);
  if (cjk > 0) return lower >= 2 && lower * 1.5 >= cjk;
  for (const word of text.match(/[A-Za-z0-9][A-Za-z0-9._-]*/g) || []) {
    if (!isNotationToken(word)) return true;
  }
  return false;
}

/**
 * Row indices of a pipe table that are still English prose.
 *
 * This is the missing half of the table story: `repairTableRows` restores the
 * rows a model broke, but a table where only some rows came back translated
 * still contains Han characters, so `isTranslatableProse` says "already
 * Chinese" and the planner, `verify` and the page status all consider the
 * block done. The remaining English rows then never reach the model again.
 *
 * A parameter table (`| ether1 | 2028 |`) is deliberately English and reports
 * no rows: its cells are names and values, not prose. Everything else is
 * judged row by row, so an untranslated row cannot slip through a gate.
 */
export function tableRowsUntranslated(text, {names = []} = {}) {
  const table = tableRows(text);
  if (!table || table.rows.length < 3) return [];
  if (isParameterTable(text, {names})) return [];
  const rows = [];
  for (let index = 0; index < table.rows.length; index++) {
    // The separator is punctuation, never language.
    if (index === 1) continue;
    if (tableRowIsEnglish(table.rows[index], {names, header: index === 0})) rows.push(index);
  }
  return rows;
}

/**
 * Named matchers an entry may select with `{matcher: '<name>'}`.
 *
 * A named matcher is the structural form of a policy entry: the YAML says
 * *which class* of notation a block belongs to, the code owns the test, and
 * `options.names` carries the configured product/platform names so the data
 * file stays the only word list.
 */
const ENGLISH_ONLY_MATCHERS = {
  'notation-list': (text, options) => isNotationList(text, options),
  'parameter-table': (text, options) => isParameterTable(text, options),
  'model-list': (text) => isModelList(text),
};

/**
 * Punctuation that makes a token notation rather than a word.
 *
 * A hyphen is handled separately (it is also a list marker), and a trailing
 * sentence mark is stripped before this test, so `variables:` is a word while
 * `:local` and `dst-port` are not.
 */
const NOTATION_PUNCTUATION = /[\d_/\\@#$%^&*+=~|:;<>[\]{}()!"?.]/;

/**
 * Is one whitespace-delimited token technical notation?
 *
 * The classes are structural, not a word list: digits, slashes, underscores,
 * assignment/operator punctuation, quotes (a quoted value is data), all-caps
 * acronyms, camelCase/initialism names (`RouterOS`, `hAP`, `MACsec`), and
 * hyphenated identifiers (`dst-port`, `input-last-notification`). A plain
 * capitalised or lower-case word (`Windows`, `bridge`, `configuration`) is
 * language and returns false.
 */
export function isNotationToken(raw) {
  let token = String(raw ?? '').trim();
  if (!token) return true;
  // A quoted value is a script/CLI operand, never an English sentence.
  if (/^["'`]/.test(token)) return true;
  // Brackets and parentheses around a word are Markdown/HTML punctuation, not
  // part of it: `(Link Aggregation)` is language, `[Storage](url)` is not
  // (the brackets inside it survive the edge strip).
  token = token.replace(/^[(\[{]+/, '').replace(/[)\]}]+$/, '');
  // A trailing sentence mark belongs to the sentence, not to the token.
  token = token.replace(/[.,;:!?]+$/, '');
  if (!token) return true;
  if (NOTATION_PUNCTUATION.test(token)) return true;
  if (/-/.test(token)) return true;
  if (/^[A-Z0-9]+$/.test(token)) return true;
  if (/[a-z][A-Z]/.test(token)) return true;
  if (/^[A-Z]{2,}[a-z]/.test(token)) return true;
  return false;
}

/**
 * Natural-language words of a block, with notation tokens dropped.
 *
 * Markdown emphasis and inline-code markers are removed first so
 * `**Common server variables:**` is three words, not two notation tokens.
 * Every remaining token is classified by `isNotationToken`; only its Latin
 * word run is returned, so a token that glues Chinese to a Latin name
 * (`使用Windows`) still contributes the English part.
 */
export function naturalLanguageWords(text) {
  // A console/script transcript is notation even though it contains words:
  // `broker` and `topic` are variable names, not a sentence.
  if (isScriptLikeBlock(text)) return [];
  const words = [];
  // Markup is structure, not language: `<li>Enable the port</li>` has the same
  // three words as `Enable the port`. Without this, every token inside a tag
  // (`<li>Enable`) looked like notation and a prose list counted as empty.
  const source = stripHtmlMarkup(text).replace(/[`*~]+/g, ' ');
  for (const token of source.split(/\s+/)) {
    if (isNotationToken(token)) continue;
    for (const word of token.match(/[A-Za-z]{2,}/g) || []) {
      // A Latin word glued to CJK punctuation or text (`CHR：安装`, `使用Windows`)
      // is judged on its own: an acronym or a mixed-case product name is
      // notation, not an English word left in a translated block. Without this,
      // one acronym inside a policy-name list made the whole block "English"
      // and the model was asked to translate a finished list forever.
      if (isNotationToken(word)) continue;
      words.push(word.toLowerCase());
    }
  }
  return words;
}

/**
 * Keep a block's structural edge whitespace when its translation is spliced
 * into a page part.
 *
 * A multiline `<ArgTableRow>` description is one unit whose source slice starts
 * and ends with the newline that separates it from the tags. A trimmed answer
 * written back without those newlines put `</ArgTableRow>` directly after a
 * Markdown list item, and MDX rejected the page ("Unexpected lazy line in
 * container" / "Expected a closing tag"); the whole page was then reverted. The
 * separators belong to the structure, not to the sentence, so they come from
 * the source. Blocks without edge whitespace are returned unchanged.
 */
export function preserveBlockEdgeWhitespace(source, target, {padMultiline = false} = {}) {
  const src = String(source ?? '');
  const tgt = String(target ?? '');
  const core = tgt.trim();
  if (core === '') return tgt;
  let lead = /^\s*/.exec(src)?.[0] ?? '';
  let trail = /\s*$/.exec(src)?.[0] ?? '';
  // A one-line source cell (`...use:- **bootp** ...`) can legitimately come
  // back as a multiline list. Inside `<ArgTableRow>...</ArgTableRow>` MDX only
  // accepts that when the cell text has a newline before the first child and
  // before the closing tag; otherwise the closing tag is glued to the last
  // list item and the page fails to compile. Callers that know the part is a
  // table cell pass `padMultiline` and keep at least one newline on both edges.
  if (padMultiline && core.includes('\n')) {
    if (!lead.includes('\n')) lead = `\n${lead}`;
    if (!trail.includes('\n')) trail = `${trail}\n`;
  }
  if (!lead && !trail) return tgt;
  return `${lead}${core}${trail}`;
}

/** Natural-word and notation-token counts of one block. */
export function notationProfile(text) {
  const source = String(text ?? '').replace(/[`*~]+/g, ' ');
  let notation = 0;
  for (const token of source.split(/\s+/)) {
    if (token && isNotationToken(token)) notation += 1;
  }
  return {words: naturalLanguageWords(text), notation};
}

/** True when a block carries no natural-language word at all. */
export function isNotationBlock(text) {
  return naturalLanguageWords(text).length === 0;
}

/**
 * True when every line of a block is a console/script line.
 *
 * A RouterOS transcript is often quoted as a Markdown blockquote (`> :local
 * broker "tb"`), and a script may also appear bare (`:local broker "tb"`,
 * `/iot/mqtt/publish ...`, `key=value`). Those lines contain ordinary-looking
 * words (`broker`, `topic`, `name`) but no sentence: the words are variable
 * names and values. Requiring *every* non-empty line to look like a command
 * keeps a real paragraph that merely quotes one command in the queue.
 */
export function isScriptLikeBlock(text) {
  const lines = String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;
  const scriptLine = (line) =>
    // `> :local ...`, `[admin@MikroTik] > /interface print`
    /^(?:\[[^\]]*\]\s*)?>\s*(?::|\/)/.test(line) ||
    // RouterOS command (`:local`, `:put`, `:if`, ...)
    /^:[A-Za-z]/.test(line) ||
    // Menu path (`/interface/bridge/print`) or `key=value` assignment.
    /^\/[A-Za-z]/.test(line) ||
    /^[A-Za-z][\w-]*=/.test(line);
  return lines.every(scriptLine);
}

/**
 * A JavaScript/ESM module line MDX evaluates rather than renders.
 *
 * MDX treats `import X from '...'` and `export const X = ...` as module code:
 * the line is executed and never becomes visible text, so it must stay
 * byte-identical and has nothing to translate. The shape test is syntactic
 * (`from '...'`, a declaration keyword followed by code punctuation), so the
 * English sentence "Import the file from the server." is still prose.
 */
export function isModuleCode(text) {
  const line = String(text ?? '').trim();
  if (/^import\s+(?:[\w*{}\s,$]+\s+from\s+)?['"][^'"]+['"]\s*;?$/.test(line)) return true;
  if (/^export\s+(?:default\s+)?(?:const|let|var|function|class|async|\{)/.test(line)) return true;
  return false;
}

/**
 * A block with nothing for a translator to render.
 *
 * `plannableHeading` is the caller's heading policy verdict: a single-token
 * heading (`### Configuration`) is not prose by `isTranslatableProse`, but
 * verify deliberately queues it as an English heading, so it is language, not
 * notation. Every other queued block is decided by the prose rule alone.
 */
export function isNotationOnly(source, {plannableHeading = false} = {}) {
  // A table that still has English rows is language, not notation, even when
  // its sibling rows are Chinese (which makes `isTranslatableProse` say the
  // block is already translated). Without this, an identity answer for a mixed
  // table was accepted as "notation echo" and the rows were never retried.
  if (tableRowsUntranslated(source).length > 0) return false;
  return !plannableHeading && !isTranslatableProse(source);
}

/**
 * The model answered with its input, and that input is notation.
 *
 * This is the accept-as-policy case: a MIB name, an enum list or a RouterOS
 * script line has nothing to translate, so an identity answer is the correct
 * answer and must be remembered as deliberately English instead of being
 * retried and reported as a failed translation. A prose block that came back
 * unchanged is still a failure (`isTranslatableProse` is true for it).
 */
export function isNotationEcho(source, output, options = {}) {
  return normalize(source) === normalize(output) && isNotationOnly(source, options);
}

/**
 * Should an identity answer be retried with the explicit prose prompt?
 *
 * Only when the block is language: notation (a MIB name, an enum list, a script
 * line) has no translation to ask for, so a retry is a second paid call that
 * can only return the same bytes. A heading verify queues counts as language
 * even when `isTranslatableProse` cannot see it (`### Configuration`).
 */
export function needsIdentityRetry(source, output, options = {}) {
  return normalize(source) === normalize(output) && !isNotationOnly(source, options);
}

/**
 * Text segments that still carry English prose: outside fences, no Chinese, and
 * long enough to be a sentence rather than an identifier. This is the same
 * definition the translator uses when it decides what to send.
 */
/**
 * Is this text a piece of prose that must be translated?
 *
 * MDX scaffolding is not prose: admonition markers (`:::info`), component lines,
 * images, table rules and bare identifiers all look "English" to a naive check
 * and would otherwise be sent to the model and come back unchanged.
 */
export function isTranslatableProse(text) {
  // `{#id}` is an identifier, not prose: a `## Cookie {#cookies}` heading is
  // the same one-token heading as `## Cookie` and must stay a non-unit once the
  // pipeline writes its explicit English anchor.
  const t = String(text ?? '')
    .replace(/\{#[^}\s]+\}/g, ' ')
    .trim();
  if (t.length < 2) return false;
  // An admonition carries prose inside `:::note … :::`; the container is
  // preserved by renderAdmonition, the title and body are translated. Before
  // this branch existed, every warning on the site went to the queue as
  // "structure" and stayed English forever.
  if (splitAdmonitions(t)) return isTranslatableAdmonition(t);
  if (/^:::/.test(t)) return false;
  // A quoted console/script transcript has words but no sentence.
  if (isScriptLikeBlock(t)) return false;
  // `import X from '...'` / `export const X = ...` is MDX module code: MDX
  // evaluates it instead of rendering it, so it is notation, not prose.
  if (isModuleCode(t)) return false;
  // A JSX line is structure only when its attribute literals carry no text:
  // `<Img src=... />` is notation, `<SectionCardList items={[{title: ...}]} />`
  // is prose in an attribute and must reach the translator.
  if (/^</.test(t)) return hasTranslatableJsxProps(t);
  if (/^!\[/.test(t)) return false;
  if (/^\|?[\s:|\-]+\|?$/.test(t)) return false;
  // A link label is translated independently of the sentence around it, so it
  // must not decide this block's language; see `prose.mjs`.
  const wordsOnly = languageText(t);
  if (/[\u4e00-\u9fff]/.test(wordsOnly)) return false;
  // Chinese punctuation means the line is already Chinese even without Han
  // characters (a list of VLAN ids ending in "。" for instance).
  if (/[\u3000-\u303f\uff00-\uffef]/.test(wordsOnly)) return false;
  // Pure link, image (optionally emphasised) or inline code: nothing to say.
  if (/^\*?!\[[^\]]*\]\([^)]*\)\*?$/.test(t)) return false;
  // An image wrapped in a link and emphasis (`**[![](img)](url)**`) has no prose
  // of its own; sending it to the model returns the same line and leaves the
  // page permanently "pending".
  {
    const stripped = t
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/[*_`>#|\s-]/g, ' ');
    if (!/[A-Za-z]{2,}/.test(stripped)) return false;
  }
  if (/^\[?\s*https?:\/\/\S+\s*\]?$/.test(t)) return false;
  if (/^`[^`]*`$/.test(t)) return false;
  // A console path or a bare command line is configuration, not prose.
  if (/^\//.test(t)) return false;
  if (/^(?:add|set|print|remove|enable|disable|export|import)\s+[\w-]+=/i.test(t)) return false;
  // A heading that is itself a CLI path or an identifier ("## ip/media") is not
  // prose; CLI reference headings stay in English on every page.
  if (/^#{1,6}\s/.test(t)) {
    const heading = t.replace(/^#{1,6}\s+/, '').trim();
    if (/^[\w./-]+$/.test(heading)) return false;
    // Headings have their own data-driven policy (`lib/headings.mjs`): keep
    // this structural test as it was, so an exempt technical heading and a
    // heading glued to a translated paragraph stay the planner's unit.
    return /[A-Za-z]{2,}/.test(heading);
  }
  // A short lead-in label (`Read-only values:`, `On DHCP-Relay:`) is prose even
  // though it has one ordinary word: the colon promises a list or explanation
  // and `verify` counts the line as English debt. A one-token line without a
  // sentence mark (`R1:`, `192.168.88.1`) has no natural word and stays
  // notation. Two or more words are prose as before.
  const words = naturalLanguageWords(t);
  if (words.length >= 2) return true;
  if (words.length !== 1) return false;
  if (!/[.:]$/.test(t.trim())) return false;
  // A list item is not a lead-in label: `- K-25 set.` is a model name plus one
  // word and the model correctly keeps it English.
  if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(t)) return false;
  // The label must also carry a notation token (`Read-only values:`,
  // `On DHCP-Relay:`, `Available SNMP OIDs:`): a bare fragment (`to:`), a
  // plain word (`Where:`) or a console prompt (`R1:`) is not a lead-in label.
  const tokens = t.trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 2 || tokens.length > 4) return false;
  if (!tokens.some((token) => isNotationToken(token))) return false;
  // Guard the widening to a short Latin label. A line of Cyrillic or Greek
  // legal text whose only Latin token is a vendor name
  // (`Производитель: Mikrotikls SIA…`) is not English prose.
  return !/[^\x00-\x7F\u2018\u2019\u201c\u201d\u2013\u2014\u2026]/.test(t);
}

export function englishSegments(body) {
  // One block is one review unit: the same `splitBlockSpans` verdict the queue
  // and `verify` use. Walking blank-line segments here meant a `:::note` with a
  // command sample was skipped (the segment "contains a fence") and the review
  // never listed the warning that was still English.
  return splitBlockSpans(body)
    .filter((span) => !span.code)
    .map((span) => span.text.trim())
    .filter((text) => text !== '' && isTranslatableProse(text));
}

export function blockSignature(block) {
  const text = block.trimStart();
  if (isImageBlock(block)) return 'I';
  // A component-only block is its own shape. It must never be substituted by a
  // prose paragraph during alignment, or the picture is replaced by text.
  if (isStructuralBlock(block)) return 'G';
  // Keep the tag identity in the signature: `<WideTable>` and `</WideTable>` are
  // both "a component line", but pairing one with the other turns the wrapper
  // inside out (the 7.24 pages shipped orphan closing tags).
  if (isTagOnlyBlock(block)) return `G:${block.trim()}`;
  if (isHorizontalRule(block)) return 'R';
  if (hasFence(block)) return 'C';
  if (/^#{1,6}\s/.test(text)) return `H${(text.match(/^#+/) || ['#'])[0].length}`;
  if (/^\|/.test(text)) return 'T';
  if (/^[-*+]\s/.test(text)) return 'L';
  if (/^\d+[.)]\s/.test(text)) return 'N';
  if (/^</.test(text)) return 'X';
  return 'P';
}

// `X` (an HTML paragraph) is deliberately absent: a component-shaped block must
// not be exchanged for a prose paragraph, or the paragraph disappears.
const PROSE = new Set(['P', 'L', 'N', 'T']);

/** Cheap test: may the two block lists be paired by position? */
export function sameBlockShape(english, chinese) {
  if (english.length !== chinese.length) return false;
  for (let i = 0; i < english.length; i++) {
    if (blockSignature(english[i]) !== blockSignature(chinese[i])) return false;
  }
  return true;
}

export function alignBlocks(english, chinese) {
  const n = english.length;
  const m = chinese.length;
  const pairs = new Map();
  if (n === 0 || m === 0) return pairs;
  const width = m + 1;
  const cost = new Int32Array((n + 1) * width);
  for (let i = 1; i <= n; i++) cost[i * width] = i;
  for (let j = 1; j <= m; j++) cost[j] = j;
  const se = english.map(blockSignature);
  const sz = chinese.map(blockSignature);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let substitution;
      if (se[i - 1] === sz[j - 1]) substitution = 0;
      else if (PROSE.has(se[i - 1]) && PROSE.has(sz[j - 1])) substitution = 1;
      else substitution = 3;
      const diagonal = cost[(i - 1) * width + j - 1] + substitution;
      const up = cost[(i - 1) * width + j] + 1;
      const left = cost[i * width + j - 1] + 1;
      cost[i * width + j] = Math.min(diagonal, up, left);
    }
  }
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const current = cost[i * width + j];
    let substitution;
    if (se[i - 1] === sz[j - 1]) substitution = 0;
    else if (PROSE.has(se[i - 1]) && PROSE.has(sz[j - 1])) substitution = 1;
    else substitution = 3;
    if (current === cost[(i - 1) * width + j - 1] + substitution) {
      if (substitution === 0 || substitution === 1) pairs.set(i - 1, j - 1);
      i--;
      j--;
    } else if (current === cost[(i - 1) * width + j] + 1) {
      i--;
    } else {
      j--;
    }
  }
  return pairs;
}
