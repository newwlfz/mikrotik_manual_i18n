#!/usr/bin/env node
/**
 * Translate the header row of a Markdown table whose body is already translated.
 *
 * A table header is prose, but the row-level retry cannot finish it: the model
 * sees a label row such as `| Profile | profile= | Use |` above rows that
 * already carry Chinese, decides the table is a parameter table, and answers
 * with the input. The block then stays pending forever (or is quarantined),
 * while every other row of the same table is translated.
 *
 * This pass is deterministic and data-driven:
 *
 *   - `config/table-headers.yml` maps one English label to its reviewed
 *     wording per locale;
 *   - a header cell is rewritten only when it is exactly one configured label
 *     (no markup, no extra words);
 *   - and only when the body of the same table already carries target-language
 *     text. An all-English parameter table is untouched: its header stays
 *     English with the rest of the table, which is the documented CLI
 *     parameter-table policy.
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

const CONFIG_FILE = path.join(REPO, 'config/table-headers.yml');

/** A line that opens or closes a fenced code block (info string included). */
const FENCE_LINE = /^\s{0,3}(?:`{3,}|~{3,})/;
/** A table line: optional indentation, then a pipe. */
const TABLE_LINE = /^\s*\|/;
/** The `| :-- | --: |` row under a header. */
const TABLE_SEPARATOR = /^\s*\|?[\s:|-]+\|?$/;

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
 * Rewrite the configured labels of one header line.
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
 * Normalize every table header in one Markdown document.
 *
 * The table body is the run of table lines after the separator; it is scanned
 * for target text before the header is touched, so a table that is still
 * English keeps its English header.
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
  const labels = loadTableHeaders().get(locale) || new Map();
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
