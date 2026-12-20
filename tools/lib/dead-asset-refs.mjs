/**
 * Shared helpers for root-absolute static references (`/img/…`,
 * `/assets/files/…`, …).
 *
 * The static asset prefixes are the contract between three tools:
 *
 *   - `tools/verify/orphan-assets.mjs` asserts that every referenced file
 *     exists in its `static/` subtree and reports unreferenced files;
 *   - `tools/verify/dead-asset-refs.mjs` scans content for these references and
 *     fails on a missing target unless `config/dead-asset-refs.yml` allows it;
 *   - `tools/build/remark-prefix-root-refs.mjs` drops an allowlisted dead
 *     link/image from the rendered page so the deployed site has no dead links.
 *
 * `.md`/`.mdx` sources are masked like the orphan scan does (fenced and inline
 * code out, comments out in code files) so documentation examples are never
 * mistaken for real references. Only *root-absolute* values are considered:
 * `https://…`, `//host/…` and relative URLs are not static references.
 *
 * The allowlist is a YAML list:
 *
 *   - ref: /hardware/img/x.pdf
 *     reason: upstream no longer serves this PDF
 *     until: '2026-12-31'
 *
 * `until` is an inclusive ISO date (`YYYY-MM-DD`); the entry expires the day
 * after. Dates are compared as strings against the UTC day, which keeps the
 * result deterministic across hosts.
 */

import fs from 'node:fs';
import path from 'node:path';

import {parse as parseYaml} from 'yaml';

/**
 * Root-absolute prefixes of the shared static tree, longest first so a more
 * specific prefix (`/hardware/img/`) can never be shadowed by a shorter one.
 */
export const STATIC_PREFIXES = [
  '/hardware/img/',
  '/assets/images/',
  '/assets/files/',
  '/official/',
  '/videos/',
  '/cli/',
  '/img/',
];

/** Prefix -> directory under `static/`. */
export const STATIC_PREFIX_DIRS = Object.freeze({
  '/img/': 'img',
  '/assets/files/': 'assets/files',
  '/assets/images/': 'assets/images',
  '/videos/': 'videos',
  '/hardware/img/': 'hardware/img',
  '/official/': 'official',
  '/cli/': 'cli',
});

/** Subtrees `orphan-assets.mjs` inventories (the ones the hub commits today). */
export const ORPHAN_STATIC_PREFIXES = [
  '/img/',
  '/assets/files/',
  '/assets/images/',
  '/videos/',
  '/hardware/img/',
];

const MARKDOWN_EXT = new Set(['.md', '.mdx']);
const CODE_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'build', '.docusaurus', '.work', 'work', '.cache-loader',
]);

const MARKDOWN_IMAGE_RE = /!\[[^\]]*\]\(\s*<?([^)\s>]+)/g;
const MARKDOWN_LINK_RE = /(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)/g;
const TAG_RE = /<([a-zA-Z][a-zA-Z0-9:-]*)\b[^>]*>/g;
const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/g;
const URL_ATTRIBUTES = new Set(['src', 'href', 'srcset', 'poster']);
const META_CONTENT_ATTRIBUTES = new Set([...URL_ATTRIBUTES, 'content']);
const STRING_EXPRESSION_RE = /^\s*(['"])((?:(?!\1).)*)\1\s*$/s;

/** Today as `YYYY-MM-DD` in UTC. */
export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/**
 * Static-relative key for a root-absolute URL (`/img/x.png` -> `img/x.png`),
 * or `null` when the value is not a static reference. Query strings and
 * fragments are not part of the file path and are ignored. Percent-encoding is
 * decoded because the file on disk is stored under its literal name.
 */
export function staticKeyFor(value) {
  if (typeof value !== 'string') return null;
  let url = value.trim();
  if (!url.startsWith('/') || url.startsWith('//')) return null;
  url = url.split('#')[0].split('?')[0];
  const prefix = STATIC_PREFIXES.find((candidate) => url.startsWith(candidate));
  if (!prefix) return null;
  let rest = url.slice(prefix.length);
  if (!rest || rest.startsWith('/') || rest.endsWith('/')) return null;
  try {
    rest = decodeURIComponent(rest);
  } catch {
    // Keep the raw text: a malformed escape cannot match a file name anyway.
  }
  const segments = rest.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.includes('\\'))) {
    return null;
  }
  return {key: `${STATIC_PREFIX_DIRS[prefix]}/${rest}`, prefix, dir: STATIC_PREFIX_DIRS[prefix], rest};
}

/** Absolute path under `staticDir` for a key, or `null` on traversal. */
export function staticFileFor(staticDir, key) {
  const target = path.resolve(staticDir, key);
  const root = path.resolve(staticDir);
  return target === root || !target.startsWith(`${root}${path.sep}`) ? null : target;
}

/**
 * Read the allowlist. A missing file is an empty allowlist; a malformed one is
 * an error (silently ignoring a typo would disable the gate).
 */
export function loadDeadAssetAllowlist(file) {
  if (!file || !fs.existsSync(file)) return [];
  const document = parseYaml(fs.readFileSync(file, 'utf8'));
  const rows = Array.isArray(document) ? document : document?.entries;
  if (!Array.isArray(rows)) {
    throw new Error(`${file}: expected a YAML list of {ref, reason, until} entries`);
  }
  const seen = new Set();
  return rows.map((row, index) => {
    const where = `${file}: entry ${index + 1}`;
    if (!row || typeof row !== 'object') throw new Error(`${where}: not a mapping`);
    const ref = String(row.ref ?? '').trim();
    const reason = String(row.reason ?? '').trim();
    const until = row.until instanceof Date
      ? row.until.toISOString().slice(0, 10)
      : String(row.until ?? '').trim();
    if (!staticKeyFor(ref)) throw new Error(`${where}: ref ${JSON.stringify(ref)} is not a root-absolute static reference`);
    if (!reason) throw new Error(`${where}: reason is required`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) throw new Error(`${where}: until must be YYYY-MM-DD (quote it in YAML)`);
    if (seen.has(ref)) throw new Error(`${where}: duplicate ref ${ref}`);
    seen.add(ref);
    return {ref, reason, until};
  });
}

/**
 * `none` (not listed), `allowed` (listed and not expired) or `expired`.
 * `until` is inclusive: an entry with until 2026-12-31 is allowed on that day.
 */
export function allowlistState(ref, entries, today = todayIso()) {
  const entry = entries.find((candidate) => candidate.ref === ref);
  if (!entry) return {state: 'none', entry: null};
  return {state: today > entry.until ? 'expired' : 'allowed', entry};
}

/** Line number (1-based) of an index in a string. */
export function lineOf(content, index) {
  let line = 1;
  for (let i = 0; i < index && i < content.length; i++) {
    if (content.charCodeAt(i) === 10) line++;
  }
  return line;
}

/** Equal-length mask: blank out ranges, keeping newlines so line numbers hold. */
function mask(chars, start, end) {
  for (let i = start; i < end; i++) {
    if (chars[i] !== '\n' && chars[i] !== '\r') chars[i] = ' ';
  }
}

/**
 * Mask fenced code blocks and inline code spans in Markdown. Mirrors the
 * orphan-assets scan (list-item fences included).
 */
export function maskMarkdown(source) {
  const chars = source.split('');
  let offset = 0;
  let fence = null;
  for (const line of source.split('\n')) {
    const start = offset;
    offset += line.length + 1;
    const marker = /^\s*(?:[-*+]\s+|\d+[.)]\s+)?(`{3,}|~{3,})/.exec(line);
    if (marker) {
      mask(chars, start, start + line.length);
      if (!fence) fence = marker[1][0];
      else if (fence === marker[1][0]) fence = null;
      continue;
    }
    if (fence) {
      mask(chars, start, start + line.length);
      continue;
    }
    let i = 0;
    while (i < line.length) {
      if (line[i] !== '`') {
        i++;
        continue;
      }
      let run = 1;
      while (line[i + run] === '`') run++;
      const close = line.indexOf('`'.repeat(run), i + run);
      if (close === -1) {
        i += run;
        continue;
      }
      mask(chars, start + i, start + close + run);
      i = close + run;
    }
  }
  return chars.join('');
}

/** Mask `//` and block comments in code; string literals are left intact. */
export function maskCodeComments(source) {
  const chars = source.split('');
  let state = 'code';
  let quote = '';
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const next = source[i + 1];
    if (state === 'code') {
      if (char === '/' && next === '/') {
        const end = source.indexOf('\n', i);
        const stop = end === -1 ? source.length : end;
        mask(chars, i, stop);
        i = stop - 1;
      } else if (char === '/' && next === '*') {
        const end = source.indexOf('*/', i + 2);
        const stop = end === -1 ? source.length : end + 2;
        mask(chars, i, stop);
        i = stop - 1;
      } else if (char === '"' || char === "'" || char === '`') {
        state = 'string';
        quote = char;
      }
      continue;
    }
    if (char === '\\') {
      i++;
      continue;
    }
    if (char === quote) state = 'code';
  }
  return chars.join('');
}

function splitSrcset(value) {
  return value
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/)[0])
    .filter(Boolean);
}

/** Collect static references from raw HTML/JSX tags in one source fragment. */
function scanTags(content, onRef) {
  for (const tagMatch of content.matchAll(TAG_RE)) {
    const tag = tagMatch[1].toLowerCase();
    const attributes = Object.create(null);
    for (const attr of tagMatch[0].matchAll(ATTR_RE)) {
      attributes[attr[1].toLowerCase()] = attr[2] ?? attr[3] ?? attr[4] ?? '';
    }
    const check = (key) => {
      const raw = attributes[key];
      if (raw === undefined) return;
      const expression = STRING_EXPRESSION_RE.exec(raw);
      if (expression) {
        // `src={"/img/x"}`: a literal expression is still a static reference.
        for (const value of key === 'srcset' ? splitSrcset(expression[2]) : [expression[2]]) {
          onRef(value, lineOf(content, tagMatch.index));
        }
        return;
      }
      if (/\$\{|\{\s*[A-Za-z_$]/.test(raw)) return;
      for (const value of key === 'srcset' ? splitSrcset(raw) : [raw]) {
        onRef(value, lineOf(content, tagMatch.index));
      }
    };
    for (const key of URL_ATTRIBUTES) check(key);
    if (tag === 'meta') {
      const metaKey = (attributes.property || attributes.name || '').toLowerCase();
      if (metaKey === 'og:image' || metaKey === 'og:image:url' || metaKey === 'og:image:secure_url' ||
          metaKey === 'twitter:image' || metaKey === 'twitter:image:src') {
        check('content');
      }
    }
  }
}

/**
 * Extract static references from one file. `kind` is `markdown` or `code`;
 * `onRef(value, line)` is called for every root-absolute static reference.
 */
export function scanSource(content, kind, onRef) {
  const text = kind === 'markdown' ? maskMarkdown(content) : maskCodeComments(content);
  if (kind === 'markdown') {
    for (const match of text.matchAll(MARKDOWN_IMAGE_RE)) onRef(match[1], lineOf(text, match.index));
    for (const match of text.matchAll(MARKDOWN_LINK_RE)) onRef(match[1], lineOf(text, match.index));
  }
  scanTags(text, onRef);
}

/** File extension -> `markdown`, `code` or `null`. */
export function sourceKindOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (MARKDOWN_EXT.has(ext)) return 'markdown';
  if (CODE_EXT.has(ext)) return 'code';
  return null;
}

/** Walk one directory tree, skipping build/dependency directories. */
export function walkSources(root, visit) {
  if (!fs.existsSync(root)) return;
  const stat = fs.statSync(root);
  if (stat.isFile()) {
    visit(root);
    return;
  }
  for (const entry of fs.readdirSync(root, {withFileTypes: true})) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) walkSources(full, visit);
    else if (entry.isFile()) visit(full);
  }
}

/** Plain text of an mdast subtree (the label kept when a link is dropped). */
export function plainText(node) {
  if (!node) return '';
  if (typeof node.value === 'string' && (node.type === 'text' || node.type === 'inlineCode')) return node.value;
  if (Array.isArray(node.children)) return node.children.map(plainText).join('');
  return '';
}

/**
 * Root-absolute allowlist ref for a relative link, or null.
 *
 * `./img/x.pdf` from a hardware page resolves to `/hardware/img/x.pdf` at
 * render time; the allowlist stores the resolved form. Matching the trailing
 * path pairs the two without guessing the page's route prefix, and only for a
 * clearly relative value (`./…` / `../…`).
 */
function allowlistedRelativeRef(value, entries) {
  // Site-local only: a relative path (`./img/x.pdf`) or a root-absolute one,
  // including the locale base prefix Docusaurus may already have added.
  if (!/^(?:\.{1,2}\/|\/)/.test(value)) return null;
  const clean = value.replace(/^(?:\.{1,2}\/)+/, '');
  const entry = entries.find((candidate) => {
    const ref = candidate.ref.replace(/^\//, '');
    return value.endsWith(`/${ref}`) || clean === ref || clean.endsWith(`/${ref}`) || ref.endsWith(`/${clean}`);
  });
  return entry ? entry.ref : null;
}

/**
 * Replace allowlisted dead links/images with their plain-text label.
 *
 * `staticDir` is checked when given: a reference whose file exists is never
 * dropped (the allowlist entry is stale, not the link). Returns the dropped
 * references; `log` receives `dropped_dead_link=<ref> <file>` lines.
 */
export function dropAllowlistedDeadLinks(tree, {
  entries,
  file = '',
  staticDir = null,
  today = todayIso(),
  log = (line) => console.warn(line),
} = {}) {
  if (!entries?.length) return [];
  const dropped = [];
  const visit = (node) => {
    if (!Array.isArray(node.children)) return;
    for (let index = 0; index < node.children.length; index++) {
      const child = node.children[index];
      const isLinkLike = child.type === 'link' || child.type === 'image';
      if (isLinkLike && typeof child.url === 'string') {
        const target = child.url.split('#')[0].split('?')[0];
        const key = staticKeyFor(target);
        // A relative link to the same dead asset (`./img/x.pdf` resolves under
        // the page's own route, so it has no static key) is matched by the
        // entry's trailing path: the allowlist names the dead file, not one
        // spelling of the link. The existence check below still applies.
        const ref = key ? target : allowlistedRelativeRef(target, entries);
        const {state} = ref ? allowlistState(ref, entries, today) : {state: 'none'};
        const refKey = ref ? staticKeyFor(ref) : null;
        const filePath = staticDir && refKey ? staticFileFor(staticDir, refKey.key) : null;
        const exists = filePath ? fs.existsSync(filePath) : false;
        if (state === 'allowed' && !exists) {
          const label = child.type === 'image'
            ? (child.alt || plainText(child))
            : plainText(child);
          const replacement = label ? [{type: 'text', value: label}] : [];
          node.children.splice(index, 1, ...replacement);
          dropped.push({ref: child.url, file});
          log(`dropped_dead_link=${child.url} ${file}`);
          // Step past the replacement text, or stay on the same index after a
          // removal, before the loop's own increment.
          if (!replacement.length) index -= 1;
          continue;
        }
      }
      visit(child);
    }
  };
  visit(tree);
  return dropped;
}
