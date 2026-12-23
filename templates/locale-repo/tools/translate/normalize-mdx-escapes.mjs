#!/usr/bin/env node
/**
 * Restore closing tags that were escaped inside a real element.
 *
 * The translator (or a memory value written by it) sometimes answers with
 * `\</kbd\>` instead of `</kbd>`. Backslash escapes are how MDX renders a
 * placeholder tag literally, but when the matching `<kbd>` opening tag is a
 * real element the escaped close is text: MDX reports an unclosed `<kbd>` and
 * the whole site build fails.
 *
 * The repair is deliberately narrow: an escaped closing tag is unescaped only
 * when the same element is open at that point in the document (opening tags are
 * counted across lines, fenced code is skipped). A genuinely escaped
 * placeholder (`\<REASON\>` with no open `<REASON>`) is left byte for byte.
 * A trailing run of closing tags with no open element on its line is dropped:
 * surplus `</kbd>` runs are the other half of the same bad answer and fail the
 * build just as hard. Only a trailing run is touched, and only beyond what the
 * line itself opens, so a close of a tag opened earlier is never removed.
 *
 *   node tools/translate/normalize-mdx-escapes.mjs                 # apply
 *   node tools/translate/normalize-mdx-escapes.mjs --check         # report only
 *   node tools/translate/normalize-mdx-escapes.mjs --locale=zh-Hans
 */

import fs from 'node:fs';
import path from 'node:path';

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
import {fenceMask} from './lib/blocks.mjs';
import {escapeLeadingCommandWords} from './lib/leading-commands.mjs';

/**
 * One closing tag with its backslash run, or one ordinary tag, in source order.
 *
 * Groups 1-2: `\</kbd\>` (a fully escaped close).
 * Groups 3-4: `\</kbd>` (backslashes in front of a close).
 * Groups 5-7: an ordinary tag (`</kbd>`, `<kbd>`, `<Img ... />`).
 */
const TOKEN =
  /(\\+)<\/([A-Za-z][\w.:-]*)\\>|(\\+)<\/([A-Za-z][\w.:-]*)>|<(\/?)([A-Za-z][\w.:-]*)([^>]*)>/g;

/**
 * Unescape closing tags that close an element opened earlier in the document.
 *
 * @returns {{text: string, replacements: number, removed: number}}
 */
export function unescapeClosingTags(markdown) {
  const source = String(markdown ?? '');
  const lines = source.split('\n');
  const mask = fenceMask(source);
  const open = new Map();
  let replacements = 0;
  let removed = 0;
  for (let index = 0; index < lines.length; index++) {
    if (mask[index]) continue;
    lines[index] = lines[index].replace(
      TOKEN,
      (whole, escapedSlashes, escapedName, slashes, closedName, slash, name, rest) => {
        if (escapedName) {
          const count = open.get(escapedName) || 0;
          if (count === 0 || escapedSlashes.length % 2 === 0) return whole;
          open.set(escapedName, count - 1);
          replacements += 1;
          return `</${escapedName}>`;
        }
        if (closedName) {
          // An odd backslash run before a close escapes it in MDX. Inside an
          // open element the run is content (a rendered backslash): double the
          // last one so the tag closes and the text keeps its meaning.
          if (slashes.length % 2 === 0) {
            open.set(closedName, Math.max(0, (open.get(closedName) || 0) - 1));
            return whole;
          }
          if ((open.get(closedName) || 0) === 0) return whole;
          open.set(closedName, Math.max(0, (open.get(closedName) || 0) - 1));
          replacements += 1;
          return `${slashes}\\</${closedName}>`;
        }
        if (slash) {
          open.set(name, Math.max(0, (open.get(name) || 0) - 1));
          return whole;
        }
        // A self-closing tag opens nothing.
        if (!/\/\s*$/.test(rest)) open.set(name, (open.get(name) || 0) + 1);
        return whole;
      },
    );
    const trimmed = trimTrailingCloses(lines[index]);
    lines[index] = trimmed.line;
    removed += trimmed.removed;
  }
  return {text: lines.join('\n'), replacements, removed};
}

/**
 * Drop the surplus closing tags of a long trailing run.
 *
 * `| /command | 在基础层级使用命令 |</kbd></kbd>…` is the observed shape:
 * a bad answer appended dozens of closings to a row that had none. Removal is
 * limited to a tag that occurs at least three times in the trailing run and
 * more often than the same line opens it, so an ordinary `</ul></li></div>` or
 * the close of a tag opened on an earlier line is never touched.
 */
function trimTrailingCloses(line) {
  const run = /((?:<\/[A-Za-z][\w.:-]*>\s*)+)$/.exec(line);
  if (!run) return {line, removed: 0};
  const prefix = line.slice(0, run.index);
  const opens = new Map();
  for (const tag of prefix.matchAll(/<(\/?)([A-Za-z][\w.:-]*)([^>]*)>/g)) {
    const [, slash, name, rest] = tag;
    if (!slash && !/\/\s*$/.test(rest)) opens.set(name, (opens.get(name) || 0) + 1);
  }
  const counts = new Map();
  for (const match of run[1].matchAll(/<\/([A-Za-z][\w.:-]*)>/g)) {
    counts.set(match[1], (counts.get(match[1]) || 0) + 1);
  }
  const keep = new Map();
  for (const [name, count] of counts) {
    if (count < 3) continue;
    keep.set(name, Math.min(count, opens.get(name) || 0));
  }
  if (keep.size === 0) return {line, removed: 0};
  let removed = 0;
  const kept = run[1].replace(/<\/([A-Za-z][\w.:-]*)>/g, (whole, name) => {
    const allowed = keep.get(name);
    if (allowed === undefined) return whole;
    if (allowed === 0) {
      removed += 1;
      return '';
    }
    keep.set(name, allowed - 1);
    return whole;
  });
  return {line: prefix + kept, removed};
}

function countChangedLines(before, after) {
  const left = String(before ?? '').split('\n');
  const right = String(after ?? '').split('\n');
  let count = 0;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i] !== right[i]) count += 1;
  }
  return count;
}

function main(argv) {
  const args = argv.slice(2);
  const check = args.includes('--check');
  const requested = args.find((arg) => arg.startsWith('--locale='))?.slice('--locale='.length);
  if (args.some((arg) => arg.startsWith('--') && !arg.startsWith('--locale=') && arg !== '--check')) {
    console.error('usage: normalize-mdx-escapes.mjs [--check] [--locale=zh-Hans]');
    process.exit(2);
  }
  let locale;
  try {
    locale = assertTranslationLocale(requested || DEFAULT_TARGET_LOCALE, {readOnly: check});
  } catch (error) {
    if (!(error instanceof LocaleError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
  const report = {schema: 1, locale, mode: check ? 'check' : 'write', sections: {}, totals: {files: 0, changed: 0, replacements: 0, removed: 0, commands: 0}};
  for (const section of sectionsFor(locale)) {
    const dir = path.join(REPO, section.overlay);
    const stat = {files: 0, changed: 0, replacements: 0, removed: 0, commands: 0};
    for (const file of walkMarkdown(dir)) {
      stat.files += 1;
      report.totals.files += 1;
      const text = fs.readFileSync(file, 'utf8');
      const result = unescapeClosingTags(text);
      // A line-leading bare command word (`import 命令...`) is ESM to
      // MDX/acorn. Repair old overlays in this deterministic post-pass too,
      // not only pages the batch happens to rewrite.
      const escaped = escapeLeadingCommandWords(result.text);
      const commandLines = escaped === result.text ? 0 : countChangedLines(result.text, escaped);
      const changed = result.replacements > 0 || result.removed > 0 || commandLines > 0;
      if (!changed) continue;
      stat.changed += 1;
      stat.replacements += result.replacements;
      stat.removed += result.removed;
      stat.commands += commandLines;
      report.totals.changed += 1;
      report.totals.replacements += result.replacements;
      report.totals.removed += result.removed;
      report.totals.commands += commandLines;
      if (check) console.log(`would normalize ${relative(dir, file)} (tags=${result.replacements} close=${result.removed} commands=${commandLines})`);
      else writeFileAtomic(file, escaped);
    }
    report.sections[section.name] = stat;
  }
  console.log(JSON.stringify(report, null, 1));
  console.log(
    check
      ? `mdx escapes would repair ${report.totals.changed} overlay file(s), ${report.totals.replacements} tag(s), drop ${report.totals.removed} surplus close(s), wrap ${report.totals.commands} leading command line(s)`
      : `mdx escapes repaired ${report.totals.changed} overlay file(s), ${report.totals.replacements} tag(s), dropped ${report.totals.removed} surplus close(s), wrapped ${report.totals.commands} leading command line(s)`,
  );
  if (check && report.totals.changed > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main(process.argv);
}
