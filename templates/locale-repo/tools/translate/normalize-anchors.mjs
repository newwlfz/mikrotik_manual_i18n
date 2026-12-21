#!/usr/bin/env node
/**
 * Re-stamp the English heading ids on translated overlays.
 *
 * A translated heading gets a translated Docusaurus anchor (`## 配置示例` ->
 * `#配置示例`), so the explicit `{#configure-example}` an earlier stage wrote is
 * the only thing keeping the English page's links alive. When the overlay gains
 * or drops a heading the positional pairing shifts, and the stale ids point at
 * the wrong section (the verifier reports `anchorMismatch`).
 *
 * `addHeadingAnchors` (lib/anchors.mjs) is the one authority the pipeline uses
 * for this repair; this pass runs it over every overlay after a batch, because
 * the batch itself only translates blocks and never re-stamps anchors:
 *
 *   - a heading with no id gets the English one;
 *   - a stale id is corrected;
 *   - in-body links to a translated anchor are retargeted to the English id.
 *
 * Idempotent: a second run changes nothing. A page with no English source is
 * skipped (nothing to pair against).
 *
 *   node tools/translate/normalize-anchors.mjs                 # apply
 *   node tools/translate/normalize-anchors.mjs --check         # report only
 *   node tools/translate/normalize-anchors.mjs --locale=zh-Hans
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
import {addHeadingAnchors} from './lib/anchors.mjs';
import {splitFrontMatter, renderDocument} from './lib/frontmatter.mjs';

/**
 * Repair the heading anchors of one overlay document against its English source.
 *
 * @returns {{text: string, added: number, corrected: number, retargeted: number}}
 */
export function normalizeAnchorsInDocument(overlayText, sourceText) {
  const overlay = splitFrontMatter(String(overlayText ?? ''));
  const source = splitFrontMatter(String(sourceText ?? ''));
  const repaired = addHeadingAnchors(overlay.body, source.body);
  if (repaired.added === 0 && repaired.corrected === 0 && repaired.retargeted === 0) {
    return {text: String(overlayText ?? ''), ...repaired};
  }
  return {
    text: renderDocument(overlay.frontMatter, repaired.body),
    added: repaired.added,
    corrected: repaired.corrected,
    retargeted: repaired.retargeted,
  };
}

function main(argv) {
  const args = argv.slice(2);
  const check = args.includes('--check');
  const requested = args.find((arg) => arg.startsWith('--locale='))?.slice('--locale='.length);
  if (args.some((arg) => arg.startsWith('--') && !arg.startsWith('--locale=') && arg !== '--check')) {
    console.error('usage: normalize-anchors.mjs [--check] [--locale=zh-Hans]');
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
  const report = {
    schema: 1,
    locale,
    mode: check ? 'check' : 'write',
    sections: {},
    totals: {files: 0, changed: 0, added: 0, corrected: 0, retargeted: 0},
  };
  for (const section of sectionsFor(locale)) {
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    const stat = {files: 0, changed: 0, added: 0, corrected: 0, retargeted: 0};
    for (const file of walkMarkdown(overlayBase)) {
      const rel = relative(overlayBase, file);
      const sourcePath = path.join(sourceBase, rel);
      if (!fs.existsSync(sourcePath)) continue;
      stat.files += 1;
      report.totals.files += 1;
      const result = normalizeAnchorsInDocument(
        fs.readFileSync(file, 'utf8'),
        fs.readFileSync(sourcePath, 'utf8'),
      );
      if (result.added === 0 && result.corrected === 0 && result.retargeted === 0) continue;
      stat.changed += 1;
      stat.added += result.added;
      stat.corrected += result.corrected;
      stat.retargeted += result.retargeted;
      report.totals.changed += 1;
      report.totals.added += result.added;
      report.totals.corrected += result.corrected;
      report.totals.retargeted += result.retargeted;
      if (check) console.log(`would repair ${rel} (+${result.added} ~${result.corrected} ->${result.retargeted})`);
      else writeFileAtomic(file, result.text);
    }
    report.sections[section.name] = stat;
  }
  console.log(JSON.stringify(report, null, 1));
  console.log(
    check
      ? `anchors would repair ${report.totals.changed} overlay file(s)`
      : `anchors repaired ${report.totals.changed} overlay file(s)`,
  );
  if (check && report.totals.changed > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main(process.argv);
}
