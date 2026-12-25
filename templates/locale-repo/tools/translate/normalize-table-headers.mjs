#!/usr/bin/env node
/**
 * Translate the header row of a table in a locale overlay, including the CLI
 * Reference `<ArgTable>` headers.
 *
 * A table header is prose, but the row-level retry cannot finish it: the model
 * sees a label row such as `| Profile | profile= | Use |` above rows that
 * already carry Chinese, decides the table is a parameter table, and answers
 * with the input. The block then stays pending forever (or is quarantined),
 * while every other row of the same table is translated.
 *
 * Two table shapes share one pass:
 *
 *   - Markdown pipe tables (`| Profile | profile= | Use |`), headers from
 *     `config/table-headers.yml`;
 *   - the CLI Reference MDX argument tables (`<ArgTable c1="Argument"
 *     c2="Type" c3="Description">`), headers from `config/cli-labels.yml`
 *     `headers` / `headers_by_locale` — the same reviewed table
 *     `cli-tables.mjs` reads. The CLI pages are generated MDX, the header is
 *     one attribute row, and nothing in the batch chain rewrites it: the
 *     planner classifies the header line as component structure, so the label
 *     stayed English on every translated CLI page.
 *
 * This pass is deterministic and data-driven:
 *
 *   - a header cell / attribute value is rewritten only when it is exactly
 *     one configured label (no markup, no extra words);
 *   - a Markdown pipe-table header is rewritten only when the body of the
 *     same table already carries target-language text. An all-English
 *     parameter table is untouched: its header stays English with the rest of
 *     the table, which is the documented CLI parameter-table policy;
 *   - an `<ArgTable>` header is structural UI copy in a locale overlay, so it
 *     is localized even when the parameter rows are mostly identifiers or
 *     empty descriptions. These tables are generated MDX and the translated
 *     row bodies may legitimately stay English (`disabled`, `yes/no`).
 *
 * Fenced code is skipped line by line, so a table shown as an example is never
 * rewritten. The pass is idempotent and writes a file only when a cell changed.
 *
 *   node tools/translate/normalize-table-headers.mjs                 # apply
 *   node tools/translate/normalize-table-headers.mjs --check         # report only
 *   node tools/translate/normalize-table-headers.mjs --locale=zh-Hans
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import {
  DEFAULT_TARGET_LOCALE,
  LocaleError,
  assertTranslationLocale,
  sectionsFor,
  walkMarkdown,
  relative,
  REPO,
  writeFileAtomic,
} from './lib/paths.mjs';
import {scriptClassForLocale, scriptCount} from './lib/scripts.mjs';
import {parseTables} from './lib/arg-tables.mjs';

const CONFIG_FILE = path.join(REPO, 'config/table-headers.yml');
const CLI_LABELS_FILE = path.join(REPO, 'config/cli-labels.yml');

/** A line that opens or closes a fenced code block (info string included). */
const FENCE_LINE = /^\s{0,3}(?:`{3,}|~{3,})/;
/** A table line: optional indentation, then a pipe. */
const TABLE_LINE = /^\s*\|/;
/** The `| :-- | --: |` row under a header. */
const TABLE_SEPARATOR = /^\s*\|?[\s:|-]+\|?$/;
/** The `<ArgTable c1="…" c2="…" c3="…">` header of a CLI Reference table. */
const ARG_TABLE_HEADER = /^\s*<ArgTable\b[^>]*\/?>/;

/**
 * Read `config/table-headers.yml`.
 *
 * A missing or malformed file yields no mapping, so the pass is a no-op instead
 * of crashing a batch.
 *
 * @returns {Map<string, Map<string, string>>} locale -> lower-case label -> wording
 */
export function loadTableHeaders(file = CONFIG_FILE) {
  const byLocale = new Map();
  let parsed = {};
  try {
    if (fs.existsSync(file)) parsed = YAML.parse(fs.readFileSync(file, 'utf8')) || {};
  } catch {
    parsed = {};
  }
  for (const [locale, entries] of Object.entries(parsed.headers || {})) {
    const labels = new Map();
    for (const [english, target] of Object.entries(entries || {})) {
      const key = String(english ?? '').trim().toLowerCase();
      const value = String(target ?? '').trim();
      if (!key || !value) continue;
      labels.set(key, value);
    }
    if (labels.size) byLocale.set(String(locale).trim(), labels);
  }
  return byLocale;
}

/**
 * Read the CLI Reference header wording (`config/cli-labels.yml`
 * `headers` / `headers_by_locale`), the same table `cli-tables.mjs` reads.
 *
 * The CLI pages are MDX: their table header is the attribute row of an
 * `<ArgTable>` element, not a Markdown `|`-row. The reviewed wording lives in
 * the same reviewed table as the widget labels, keyed by the English header
 * (`Argument`, `Type`, `Description`, `Flag`, `Name`, ...). A missing or
 * malformed file yields no mapping, so the pass is a no-op.
 *
 * @returns {Map<string, Map<string, string>>} locale -> lower-case label -> wording
 */
export function loadCliTableHeaders(file = CLI_LABELS_FILE) {
  const byLocale = new Map();
  let parsed = {};
  try {
    if (fs.existsSync(file)) parsed = YAML.parse(fs.readFileSync(file, 'utf8')) || {};
  } catch {
    parsed = {};
  }
  for (const [locale, entries] of Object.entries(parsed.headers_by_locale || {})) {
    const labels = new Map();
    for (const [english, target] of Object.entries(entries || {})) {
      const key = String(english ?? '').trim().toLowerCase();
      const value = String(target ?? '').trim();
      if (!key || !value) continue;
      labels.set(key, value);
    }
    if (labels.size) byLocale.set(String(locale).trim(), labels);
  }
  // The flat `headers` map is the reviewed wording for the default locale
  // (and the fallback for a locale that has not filled its row yet), exactly
  // like `cli-tables.mjs` reads it.
  const flat = parsed.headers;
  if (flat && typeof flat === 'object' && Object.keys(flat).length) {
    const labels = new Map();
    for (const [english, target] of Object.entries(flat)) {
      const key = String(english ?? '').trim().toLowerCase();
      const value = String(target ?? '').trim();
      if (!key || !value) continue;
      labels.set(key, value);
    }
    if (labels.size) {
      const def = String(DEFAULT_TARGET_LOCALE).trim();
      if (!byLocale.has(def)) byLocale.set(def, labels);
    }
  }
  return byLocale;
}

/**
 * Does `text` carry the locale's writing system?
 *
 * Mirrors `targetScriptPresent` (units.mjs) without importing the planner:
 * script characters, or CJK punctuation for a CJK locale.
 */
export function carriesTargetText(text, locale) {
  const value = String(text ?? '');
  const script = scriptClassForLocale(locale);
  if (scriptCount(value, script) > 0) return true;
  return script === 'CJK' && /[\u3000-\u303f\uff00-\uffef]/.test(value);
}

/** Cells of one table row, outer pipes removed, separators kept in place. */
function splitRow(line) {
  return String(line).split('|');
}

/**
 * Rewrite the configured labels of one Markdown pipe-table header row.
 *
 * Only a whole cell is matched: `Property` is rewritten, `**Property**` or
 * `Property (see below)` is not, because the wording of a decorated label is
 * the page's own.
 */
export function rewriteHeaderRow(line, labels) {
  if (!labels || labels.size === 0) return {line: String(line), replacements: 0};
  let replacements = 0;
  const cells = splitRow(line).map((cell) => {
    const match = /^(\s*)(.*?)(\s*)$/.exec(cell);
    if (!match) return cell;
    const [, before, inner, after] = match;
    const target = labels.get(inner.toLowerCase());
    if (!target) return cell;
    replacements += 1;
    return `${before}${target}${after}`;
  });
  return {line: cells.join('|'), replacements};
}

/**
 * Rewrite the configured labels of one `<ArgTable c1="…" c2="…" c3="…">`
 * header line.
 *
 * The CLI Reference header is a JSX attribute row, so the attributes are
 * matched by name (`c1`/`c2`/`c3`, and `c4`+ when a locale's reviewed wording
 * carries more columns) and only a value that is *exactly* one configured label
 * is rewritten: `c1="Argument"` becomes `c1="参数"`, while `c1="Read-only Argument"`
 * is rewritten only when the reviewed table carries that exact label, and a
 * decorated value (`c1="**Argument**"`) is left alone because the wording of a
 * decorated label is the page's own. Attribute names, order and spacing are
 * preserved byte for byte.
 */
export function rewriteArgTableHeader(line, labels) {
  if (!labels || labels.size === 0) return {line: String(line), replacements: 0};
  let replacements = 0;
  const next = String(line).replace(/(\b(c\d+)=")([^"]*)(")/g, (whole, open, name, value, close) => {
    const target = labels.get(String(value ?? '').trim().toLowerCase());
    if (!target) return whole;
    replacements += 1;
    return `${open}${target}${close}`;
  });
  return {line: next, replacements};
}

/**
 * Normalize every table header in one Markdown document.
 *
 * For a Markdown pipe table the body is the run of table lines after the
 * separator; it is scanned for target text before the header is touched, so a
 * table that is still English keeps its English header. `<ArgTable>` headers
 * are structural component labels and are rewritten without that check.
 *
 * @returns {{text: string, changed: boolean, replacements: number}}
 */
export function normalizeTableHeaders(markdown, {locale, labels}) {
  const lines = String(markdown ?? '').split('\n');
  let inFence = false;
  let replacements = 0;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (FENCE_LINE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!TABLE_LINE.test(line)) continue;
    if (index + 1 >= lines.length || !TABLE_SEPARATOR.test(lines[index + 1])) continue;
    let end = index + 2;
    while (end < lines.length && TABLE_LINE.test(lines[end])) end += 1;
    const body = lines.slice(index + 2, end);
    if (!body.some((row) => carriesTargetText(row, locale))) {
      index = end - 1;
      continue;
    }
    const rewritten = rewriteHeaderRow(line, labels);
    if (rewritten.replacements > 0) {
      lines[index] = rewritten.line;
      replacements += rewritten.replacements;
    }
    index = end - 1;
  }
  // The CLI Reference tables are MDX: the header is the attribute row of an
  // `<ArgTable>` element and the body is the run of `<ArgTableRow>` elements
  // after it. These pages live in the locale overlay, so localizing the
  // structural header (Argument/Type/Description/Flag/Name/Read-only …) is safe
  // even when parameter rows are mostly identifiers or empty descriptions.
  // Fenced code is skipped line by line, so a table shown as an example is
  // never rewritten.
  inFence = false;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    // A closing fence must be recognised while `inFence` is true, otherwise the
    // first fence in the document swallows every later line (and a translated
    // table after an example fence is never rewritten).
    if (FENCE_LINE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!ARG_TABLE_HEADER.test(line)) continue;
    const rewritten = rewriteArgTableHeader(line, labels);
    if (rewritten.replacements > 0) {
      lines[index] = rewritten.line;
      replacements += rewritten.replacements;
    }
  }
  const text = lines.join('\n');
  return {text, changed: replacements > 0, replacements};
}

/** CLI: rewrite the overlays of one locale. */
function main(argv) {
  const args = argv.slice(2);
  const check = args.includes('--check');
  const requested = args.find((arg) => arg.startsWith('--locale='))?.slice('--locale='.length);
  if (args.some((arg) => arg.startsWith('--') && !arg.startsWith('--locale=') && arg !== '--check')) {
    console.error('usage: normalize-table-headers.mjs [--check] [--locale=zh-Hans]');
    process.exit(2);
  }
  let locale;
  try {
    // `--check` is read-only, so a locale that is only conventional is probed.
    locale = assertTranslationLocale(requested || DEFAULT_TARGET_LOCALE, {readOnly: check});
  } catch (error) {
    if (!(error instanceof LocaleError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
  // The reviewed wording is the union of the two reviewed tables: Markdown
  // table headers from `config/table-headers.yml`, CLI Reference `<ArgTable>`
  // headers from `config/cli-labels.yml` (the same table `cli-tables.mjs`
  // reads). A label configured in either table is rewritten; a locale without
  // any wording keeps its current headers.
  const labels = new Map([...(loadTableHeaders().get(locale) || new Map()), ...(loadCliTableHeaders().get(locale) || new Map())]);
  const report = {schema: 1, locale, mode: check ? 'check' : 'write', sections: {}, totals: {files: 0, changed: 0, replacements: 0}};
  for (const section of sectionsFor(locale)) {
    const dir = path.join(REPO, section.overlay);
    const stat = {files: 0, changed: 0, replacements: 0};
    for (const file of walkMarkdown(dir)) {
      const text = fs.readFileSync(file, 'utf8');
      const result = normalizeTableHeaders(text, {locale, labels});
      stat.files += 1;
      report.totals.files += 1;
      if (!result.changed) continue;
      stat.changed += 1;
      stat.replacements += result.replacements;
      report.totals.changed += 1;
      report.totals.replacements += result.replacements;
      if (!check) writeFileAtomic(file, result.text);
      else console.log(`would rewrite ${relative(dir, file)} (${result.replacements})`);
    }
    report.sections[section.name] = stat;
  }
  console.log(JSON.stringify(report, null, 1));
  console.log(
    check
      ? `table headers would touch ${report.totals.changed} overlay file(s), ${report.totals.replacements} cell(s)`
      : `table headers touched ${report.totals.changed} overlay file(s), ${report.totals.replacements} cell(s)`,
  );
  if (check && report.totals.changed > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main(process.argv);
}
