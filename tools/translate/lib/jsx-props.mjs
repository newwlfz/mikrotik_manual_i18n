/**
 * Natural-language text inside JSX/MDX attribute literals.
 *
 * A component line such as
 *
 *   <SectionCardList items={[{"title":"Quick Guides","href":"./quick-guides"}]} />
 *
 * is structure for the tag check but not for a reader: `title` and
 * `description` are rendered text. The block splitter used to call every
 * tag-only line structural, so those strings were never queued, never counted
 * by `verify`, and never recorded in the intentional ledger: the page reported
 * "full" while its landing cards stayed English.
 *
 * This module answers the four questions the pipeline needs, without knowing
 * anything about locales or the rest of the translator:
 *
 *   - `hasTranslatableJsxProps(block)`: does any attribute literal carry
 *     natural-language text?
 *   - `jsxVisibleText(block)`: that text, for the prose counters.
 *   - `jsxPropsVerdict(source, target)`: is the structure intact and is every
 *     natural-language leaf translated?
 *   - `reconcileJsxProps(source, target)`: rebuild the source's attribute
 *     expressions with the target's translated values, keeping every key,
 *     `href`, icon, number and punctuation byte from the source. Returns null
 *     when the target cannot be mapped onto the source.
 *
 * Only JSON-like expressions (`{...}` that parse as JSON) and quoted strings are
 * language. Any other expression (`items={someVariable}`) is copied verbatim and
 * reported as opaque: it is structure, never silently translated.
 */

import {scriptClassForLocale, scriptCount} from './scripts.mjs';

// ---------------------------------------------------------------------------
// Masking: code and escaped tags are not JSX.
// ---------------------------------------------------------------------------

/** Blank fenced regions and inline code spans, preserving length and newlines. */
function maskCode(text) {
  const source = String(text ?? '');
  const chars = source.split('');
  const lines = source.split('\n');
  let offset = 0;
  let fence = false;
  for (const line of lines) {
    if (/^ {0,3}(?:`{3,}|~{3,})/.test(line)) {
      fence = !fence;
    }
    if (fence || /^ {0,3}(?:`{3,}|~{3,})/.test(line)) {
      for (let i = offset; i < offset + line.length; i++) if (chars[i] !== '\n') chars[i] = ' ';
    }
    offset += line.length + 1;
  }
  const masked = chars.join('');
  return masked
    .replace(/(`+)([\s\S]*?)\1/g, (whole) => whole.replace(/[^\n]/g, ' '))
    .replace(/(\\+)</g, (whole, slashes) =>
      slashes.length % 2 === 1 ? ' '.repeat(whole.length) : whole,
    );
}

const TAG = /<\/?([A-Za-z][\w.:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

/** Every JSX tag of a block with offsets into the original text. */
export function jsxTags(block) {
  const source = String(block ?? '');
  const masked = maskCode(source);
  const tags = [];
  for (const match of masked.matchAll(TAG)) {
    const raw = match[0];
    tags.push({
      index: tags.length,
      start: match.index,
      end: match.index + raw.length,
      name: match[1],
      closing: raw.startsWith('</'),
      selfClosing: match[3] === '/',
      attrsStart: match.index + 1 + match[1].length,
      attrsText: match[2],
      raw,
    });
  }
  return tags;
}

// ---------------------------------------------------------------------------
// Attribute parsing
// ---------------------------------------------------------------------------

/** Read one quoted string starting at `at`; returns the end offset (after the quote). */
function quotedEnd(text, at) {
  const quote = text[at];
  let i = at + 1;
  while (i < text.length) {
    if (text[i] === '\\') {
      i += 2;
      continue;
    }
    if (text[i] === quote) return i + 1;
    i += 1;
  }
  return text.length;
}

/** Read one balanced `{...}` expression starting at `at`; returns the end offset. */
function braceEnd(text, at) {
  let depth = 0;
  for (let i = at; i < text.length; i++) {
    const char = text[i];
    if (char === '"' || char === "'" || char === '`') {
      i = quotedEnd(text, i) - 1;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

const ATTRIBUTE = /([A-Za-z_][\w.:-]*)\s*=\s*/g;

/** Attributes of one tag: raw value text and absolute offsets. */
function attributesOf(tag) {
  const text = tag.attrsText;
  const attrs = [];
  ATTRIBUTE.lastIndex = 0;
  let match;
  while ((match = ATTRIBUTE.exec(text))) {
    const valueStart = match.index + match[0].length;
    const char = text[valueStart];
    let valueEnd;
    if (char === '"' || char === "'") valueEnd = quotedEnd(text, valueStart);
    else if (char === '{') valueEnd = braceEnd(text, valueStart);
    else {
      let i = valueStart;
      while (i < text.length && !/\s/.test(text[i])) i += 1;
      valueEnd = i;
    }
    attrs.push({
      name: match[1],
      start: tag.attrsStart + valueStart,
      end: tag.attrsStart + valueEnd,
      raw: text.slice(valueStart, valueEnd),
    });
    ATTRIBUTE.lastIndex = valueEnd;
  }
  return attrs;
}

// ---------------------------------------------------------------------------
// JSON with source positions
// ---------------------------------------------------------------------------

/**
 * Parse JSON text and keep every node's range, so a rebuild can splice one
 * string literal without reformatting the rest of the expression.
 */
export function parseJsonTree(text) {
  const source = String(text ?? '');
  let i = 0;
  const skip = () => {
    while (i < source.length && /\s/.test(source[i])) i += 1;
  };
  function stringNode() {
    const start = i;
    i = quotedEnd(source, i);
    let value;
    try {
      value = JSON.parse(source.slice(start, i));
    } catch {
      value = source.slice(start + 1, i - 1);
    }
    return {type: 'string', value, start, end: i};
  }
  function value() {
    skip();
    const char = source[i];
    if (char === '"') return stringNode();
    if (char === '{') {
      const start = i;
      i += 1;
      const entries = [];
      skip();
      if (source[i] === '}') {
        i += 1;
        return {type: 'object', start, end: i, entries};
      }
      for (;;) {
        skip();
        const key = stringNode();
        skip();
        i += 1; // ':'
        const child = value();
        entries.push({key: key.value, keyStart: key.start, keyEnd: key.end, value: child});
        skip();
        if (source[i] === ',') {
          i += 1;
          continue;
        }
        i += 1; // '}'
        break;
      }
      return {type: 'object', start, end: i, entries};
    }
    if (char === '[') {
      const start = i;
      i += 1;
      const items = [];
      skip();
      if (source[i] === ']') {
        i += 1;
        return {type: 'array', start, end: i, items};
      }
      for (;;) {
        items.push(value());
        skip();
        if (source[i] === ',') {
          i += 1;
          continue;
        }
        i += 1; // ']'
        break;
      }
      return {type: 'array', start, end: i, items};
    }
    const start = i;
    while (i < source.length && !/[,}\]\s]/.test(source[i])) i += 1;
    const raw = source.slice(start, i);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
    return {
      type: raw === 'true' || raw === 'false' ? 'boolean' : raw === 'null' ? 'null' : typeof parsed === 'number' ? 'number' : 'unknown',
      value: parsed,
      raw,
      start,
      end: i,
    };
  }
  const root = value();
  return {root, consumed: i, complete: i >= source.trimEnd().length};
}

/** Every string *value* node of a parsed tree, with a JSON-pointer path. */
export function stringLeaves(tree, rootKey = '') {
  const out = [];
  const walk = (node, pointer, key) => {
    if (!node) return;
    if (node.type === 'string') {
      out.push({pointer, key, value: node.value, start: node.start, end: node.end});
    } else if (node.type === 'object') {
      for (const entry of node.entries) {
        walk(
          entry.value,
          `${pointer}/${String(entry.key).replace(/~/g, '~0').replace(/\//g, '~1')}`,
          entry.key,
        );
      }
    } else if (node.type === 'array') {
      node.items.forEach((item, index) => walk(item, `${pointer}/${index}`, key));
    }
  };
  walk(tree.root, '', rootKey);
  return out;
}

// ---------------------------------------------------------------------------
// Language test (kept local: this module must not import the classifier)
// ---------------------------------------------------------------------------

const NOTATION_PUNCTUATION = /[\d_/\\@#$%^&*+=~|:;<>[\]{}()!"?.]/;

/** Same structural classes as `blocks.mjs#isNotationToken`, minus the policy. */
function isNotationToken(raw) {
  let token = String(raw ?? '').trim();
  if (!token) return true;
  if (/^["'`]/.test(token)) return true;
  token = token.replace(/^[(\[{]+/, '').replace(/[)\]}]+$/, '');
  token = token.replace(/[.,;:!?]+$/, '');
  if (!token) return true;
  if (NOTATION_PUNCTUATION.test(token)) return true;
  if (/-/.test(token)) return true;
  if (/^[A-Z0-9]+$/.test(token)) return true;
  if (/[a-z][A-Z]/.test(token)) return true;
  if (/^[A-Z]{2,}[a-z]/.test(token)) return true;
  return false;
}

/** Natural-language words of a string, notation tokens dropped. */
export function naturalWords(text) {
  const words = [];
  for (const token of String(text ?? '').replace(/[`*~]+/g, ' ').split(/\s+/)) {
    if (isNotationToken(token)) continue;
    for (const word of token.match(/[A-Za-z]{2,}/g) || []) {
      // Judge a Latin word glued to CJK punctuation on its own: `CHR：安装`
      // carries an acronym, not an English word that still needs translation.
      if (isNotationToken(word)) continue;
      words.push(word.toLowerCase());
    }
  }
  return words;
}

/** A non-Latin writing system: a translated value must count as language. */
function hasNonAsciiLetter(text) {
  return /[^\x00-\x7F]/.test(text) && /\p{L}/u.test(text);
}

/**
 * JSON keys whose string values are data, not rendered text.
 *
 * `values={["Overview","Configuration"]}` is a tab identity, `href`/`src` are
 * routes and `icon` is a pictogram: translating one would rename a key or a
 * target, not localize a page. Every other key is assumed to be displayed text,
 * which is what a component's `items`/`title`/`description` are.
 */
const NON_TEXT_KEYS = new Set([
  'className',
  'class',
  'color',
  'colspan',
  'rowspan',
  'decoding',
  'defaultValue',
  'dir',
  'download',
  'for',
  'from',
  'href',
  'hreflang',
  'icon',
  'id',
  'key',
  'lang',
  'loading',
  'name',
  'path',
  'referrerpolicy',
  'rel',
  'role',
  'size',
  'sizes',
  'slug',
  'src',
  'srcset',
  'style',
  'tabindex',
  'target',
  'to',
  'type',
  'url',
  'value',
  'values',
  'variant',
]);

/**
 * Does one attribute string value carry language?
 *
 * Two shapes, because attributes are read differently:
 *
 *   - a JSON expression (`items={[...]}`): any string value with a natural
 *     word is content, including a one-word card title (`Antennas`);
 *   - a plain attribute (`c1="Flag"`, `typ="bool"`): only a phrase or a
 *     sentence. `ArgTable` headers and type names are one-word labels that the
 *     translated overlays keep in English on purpose, so counting them would
 *     turn 34,000 argument rows into permanent debt. A value shaped like a type
 *     expression (`multi { ip: ipAddr }`) is never language.
 *
 * A non-Latin string with a letter in it is always language: it is already a
 * translation, and the verdict must not read it as changed structure.
 */
export function isNaturalText(value, {json = true, key = ''} = {}) {
  const text = String(value ?? '');
  // HTML/JSX structural attributes (href, rel, target, class, ...) are never
  // prose, whether they appear in a JSON expression or as `rel="..."`. A value
  // that already carries a non-Latin letter is still reported as language so a
  // planner assessing a partly translated overlay sees it as finished.
  if (NON_TEXT_KEYS.has(key) && !hasNonAsciiLetter(text)) return false;
  const words = naturalWords(text);
  if (hasNonAsciiLetter(text)) return true;
  if (json) return words.length > 0;
  if (/[{[\]()]|=>?/.test(text)) return false;
  if (words.length >= 2) return true;
  return words.length === 1 && /[.!?。！？:：]\s*$/.test(text.trim());
}

// ---------------------------------------------------------------------------
// Attribute entries
// ---------------------------------------------------------------------------

/**
 * One string leaf of an attribute literal.
 * `kind` is `json` (value of a JSON expression), `string` (plain quoted
 * attribute) or `template` (a backtick literal without `${}`).
 */
function leavesOf(attr, attributeName = '') {
  const raw = attr.raw;
  const first = raw[0];
  if (first === '"' || first === "'") {
    let value;
    try {
      value = first === '"' ? JSON.parse(raw) : raw.slice(1, -1);
    } catch {
      value = raw.slice(1, -1);
    }
    return {
      kind: 'string',
      leaves: [{pointer: '', value, start: 1, end: raw.length - 1, natural: isNaturalText(value, {json: false, key: attributeName})}],
      tree: null,
    };
  }
  if (first === '{') {
    const inner = raw.slice(1, -1);
    let offset = 0;
    let trimmed = inner;
    while (offset < inner.length && /\s/.test(inner[offset])) offset += 1;
    trimmed = inner.slice(offset, inner.trimEnd().length);
    if (trimmed.startsWith('`') && trimmed.endsWith('`') && !trimmed.includes('${')) {
      return {
        kind: 'template',
        leaves: [
          {
            pointer: '',
            value: trimmed.slice(1, -1),
            start: offset + 2,
            end: offset + trimmed.length,
            natural: isNaturalText(trimmed.slice(1, -1), {json: false, key: attributeName}),
          },
        ],
        tree: null,
      };
    }
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[') && !trimmed.startsWith('"')) {
      return {kind: 'opaque', leaves: [], tree: null};
    }
    let tree;
    try {
      tree = parseJsonTree(inner);
      JSON.parse(inner); // the tree is lenient; only real JSON is language
    } catch {
      return {kind: 'opaque', leaves: [], tree: null};
    }
    // The tree's offsets are relative to the expression inside the braces;
    // the attribute literal starts with `{`, so shift by one.
    const leaves = stringLeaves(tree, attributeName).map((leaf) => ({
      ...leaf,
      start: leaf.start + 1,
      end: leaf.end + 1,
      natural: isNaturalText(leaf.value, {json: true, key: leaf.key}),
    }));
    return {kind: 'json', leaves, tree};
  }
  return {kind: 'opaque', leaves: [], tree: null};
}

/**
 * Every attribute literal of a block, in document order:
 * `{tagIndex, tagName, name, kind, leaves, raw, start, end}`.
 */
export function jsxAttributeEntries(block) {
  const source = String(block ?? '');
  const entries = [];
  for (const tag of jsxTags(source)) {
    if (tag.closing) continue;
    for (const attr of attributesOf(tag)) {
      const parsed = leavesOf(attr, attr.name);
      entries.push({
        tagIndex: tag.index,
        tagName: tag.name,
        name: attr.name,
        start: attr.start,
        end: attr.end,
        raw: attr.raw,
        ...parsed,
      });
    }
  }
  return entries;
}

/** The leaves that are natural language, flattened. */
export function jsxNaturalLeaves(block) {
  const out = [];
  for (const entry of jsxAttributeEntries(block)) {
    for (const leaf of entry.leaves) {
      if (leaf.natural) out.push({...leaf, entry});
    }
  }
  return out;
}

/** Does the block carry natural-language text in an attribute literal? */
export function hasTranslatableJsxProps(block) {
  return jsxNaturalLeaves(block).length > 0;
}

/** Natural-language attribute text of a block, one leaf per line. */
export function jsxVisibleText(block) {
  return jsxNaturalLeaves(block)
    .map((leaf) => leaf.value)
    .join('\n');
}

// ---------------------------------------------------------------------------
// Verdict and rebuild
// ---------------------------------------------------------------------------

const identity = (entry) =>
  `${entry.tagIndex}:${entry.name}:${entry.kind}:` +
  (entry.kind === 'opaque'
    ? entry.raw
    : entry.leaves
        .filter((leaf) => !leaf.natural)
        .map((leaf) => `${leaf.pointer}=${JSON.stringify(leaf.value)}`)
        .join('|'));

/** Attribute names and kinds, ignoring every value: the pairing skeleton. */
function shapeSignature(entries) {
  return entries.map((entry) => `${entry.tagIndex}:${entry.name}:${entry.kind}`).join('\n');
}

/**
 * Judge one translated JSX block.
 *
 * The source is the contract. Every leaf is paired with its target counterpart
 * (by JSON pointer when the target kept the keys, by position otherwise):
 *
 *   - a natural-language source leaf must come back changed and non-empty;
 *   - every other source leaf (a key's `href`, an icon, a number, a product
 *     name) must come back byte-identical;
 *   - an opaque expression must come back byte-identical.
 *
 * `untranslated` lists the language leaves that stayed English, `structural`
 * the identifiers that changed. The caller adds the target-script test.
 */
export function jsxPropsVerdict(source, target, {locale = null} = {}) {
  const sourceEntries = jsxAttributeEntries(source);
  const targetEntries = jsxAttributeEntries(target);
  if (shapeSignature(sourceEntries) !== shapeSignature(targetEntries)) {
    return {ok: false, reason: 'jsx-structure', untranslated: [], structural: [], pairs: []};
  }
  const sourceLeafCount = sourceEntries.reduce((sum, entry) => sum + entry.leaves.length, 0);
  const targetByKey = new Map();
  const targetFlat = [];
  for (const entry of targetEntries) {
    for (const leaf of entry.leaves) {
      targetByKey.set(`${entry.tagIndex}:${entry.name}:${leaf.pointer}`, leaf.value);
      targetFlat.push(leaf.value);
    }
  }
  if (sourceLeafCount !== targetFlat.length) {
    return {ok: false, reason: 'jsx-leaves', untranslated: [], structural: [], pairs: []};
  }
  const untranslated = [];
  const structural = [];
  const pairs = [];
  let ordinal = 0;
  for (const entry of sourceEntries) {
    for (const leaf of entry.leaves) {
      const key = `${entry.tagIndex}:${entry.name}:${leaf.pointer}`;
      const targetValue = targetByKey.has(key) ? targetByKey.get(key) : targetFlat[ordinal];
      ordinal += 1;
      if (leaf.natural) {
        pairs.push({pointer: leaf.pointer, source: leaf.value, target: targetValue ?? null});
        // An unchanged leaf is debt only when it is still in the source
        // language. The planner also assesses a partly translated overlay as
        // its own source; there a leaf that already carries target text (and is
        // returned unchanged) is finished, not untranslated.
        if (
          typeof targetValue !== 'string' ||
          targetValue.trim() === '' ||
          (targetValue === leaf.value && !carriesTargetScript(leaf.value, locale))
        ) {
          untranslated.push({pointer: leaf.pointer, source: leaf.value});
        }
      } else if (targetValue !== leaf.value) {
        // `<ArgTable c1/c2/c3>` are reviewed table-header labels, not stable
        // identifiers. normalize-table-headers localizes them from
        // config/cli-labels.yml; a target-language value is the expected
        // translation, while any other attribute change stays structural.
        const localizedArgTableHeader =
          entry.tagName === 'ArgTable' &&
          (entry.name === 'c1' || entry.name === 'c2' || entry.name === 'c3') &&
          typeof targetValue === 'string' &&
          carriesTargetScript(targetValue, locale);
        if (!localizedArgTableHeader) {
          structural.push({pointer: leaf.pointer, source: leaf.value, target: targetValue ?? null});
        }
      }
    }
  }
  const reason = structural.length
    ? 'jsx-structure'
    : untranslated.length
      ? 'jsx-untranslated'
      : null;
  return {ok: reason === null, reason, untranslated, structural, pairs};
}

/** Does `text` already carry `locale`'s writing system? (false without a locale) */
function carriesTargetScript(text, locale) {
  if (!locale) return false;
  const value = String(text ?? '');
  const script = scriptClassForLocale(locale);
  if (scriptCount(value, script) > 0) return true;
  // CJK punctuation is target evidence even without a Han character.
  return script === 'CJK' && /[\u3000-\u303f\uff00-\uffef]/.test(value);
}

/** Natural-language text in an expression this module cannot rebuild. */
export function opaqueProse(block) {
  const out = [];
  for (const entry of jsxAttributeEntries(block)) {
    if (entry.kind !== 'opaque') continue;
    const words = naturalWords(entry.raw.replace(/[{}]/g, ' '));
    if (words.length >= 2) out.push(entry.raw.slice(0, 120));
  }
  return out;
}

/**
 * Rebuild `source`'s attribute literals with `target`'s translated values.
 *
 * Every structural byte comes from `source`: keys, `href`/`src`/icon values,
 * numbers, booleans and JSON punctuation. Only natural-language string leaves
 * are replaced, and only by a target value that exists for the same leaf. The
 * result is re-parsed before it is returned, so a model answer can never write
 * invalid MDX. Returns `{text, changed}` or `null` when the target does not
 * carry the same number of string leaves.
 */
export function reconcileJsxProps(source, target) {
  const sourceEntries = jsxAttributeEntries(source);
  if (sourceEntries.length === 0) {
    return {text: String(target ?? source), changed: false, replaced: 0};
  }
  const targetEntries = jsxAttributeEntries(target);
  if (targetEntries.length !== sourceEntries.length) return null;
  let replaced = 0;
  const edits = [];
  for (let index = 0; index < sourceEntries.length; index++) {
    const entry = sourceEntries[index];
    const targetEntry = targetEntries[index];
    if (
      !targetEntry ||
      targetEntry.tagName !== entry.tagName ||
      targetEntry.name !== entry.name ||
      targetEntry.leaves.length !== entry.leaves.length
    ) {
      return null;
    }
    let raw = entry.raw;
    const replacements = [];
    for (let leafIndex = 0; leafIndex < entry.leaves.length; leafIndex++) {
      const leaf = entry.leaves[leafIndex];
      if (!leaf.natural) continue;
      const targetValue = targetEntry.leaves[leafIndex]?.value;
      if (typeof targetValue !== 'string' || targetValue === leaf.value) continue;
      replacements.push({start: leaf.start, end: leaf.end, value: targetValue});
      replaced += 1;
    }
    for (const {start, end, value} of replacements.sort((a, b) => b.start - a.start)) {
      raw = raw.slice(0, start) + encodeLeaf(entry.kind, raw[0], value) + raw.slice(end);
    }
    // Re-parse the rebuilt literal: a value with an unbalanced quote or brace
    // would break the MDX compile, so it is rejected here instead.
    const rebuilt = leavesOf({raw}, entry.name);
    if (rebuilt.kind === 'opaque' && entry.kind !== 'opaque') return null;
    if (entry.kind === 'json') {
      try {
        JSON.parse(raw.slice(1, -1));
      } catch {
        return null;
      }
    }
    // Every structural attribute value still comes from the source. The
    // surrounding rendered prose stays the target's: a translated Markdown
    // table that merely contains `<a rel="noopener noreferrer">` has no
    // natural attribute to change, and returning the source block here used
    // to erase the whole table's Chinese and trip the CJK regression guard.
    if (raw !== targetEntry.raw) {
      edits.push({start: targetEntry.start, end: targetEntry.end, text: raw});
    }
  }
  if (edits.length === 0) return {text: String(target), changed: replaced > 0, replaced};
  let text = String(target);
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
  }
  return {text, changed: true, replaced};
}

/**
 * One translated leaf, escaped for the literal it replaces.
 *
 * A JSON expression is replaced inside its braces, so `JSON.stringify` is the
 * right encoding. A plain quoted attribute or a backtick template keeps its
 * own delimiters in `raw`: the leaf offsets point *inside* them, so stringifying
 * again produced `typ=""Will 消息已启用""` and turned a good answer into a
 * structure failure.
 */
function encodeLeaf(kind, quote, value) {
  const text = String(value ?? '');
  if (kind === 'json') return JSON.stringify(text);
  if (kind === 'template') {
    return text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  }
  if (quote === "'") return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return JSON.stringify(text).slice(1, -1);
}
