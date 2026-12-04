#!/usr/bin/env node
/**
 * Deterministically fill the `sidebar_label` every section still owes.
 *
 * Why a separate stage: `apply` rebuilds the canonical section only and
 * `derive` walks the `derivedFrom` chain (7.25 ← 7.24, current ← 7.25). The
 * canonical *oldest* archive has no `derivedFrom`, so no pass ever visits it;
 * an overlay there can keep a translated title with no label and Docusaurus
 * falls back to the English sidebar item on the Previous/Next cards. The same
 * gap exists in the non-versioned sections (hardware/blog/changelog), which the
 * chain does not derive either.
 *
 * This stage walks **every** section returned by `sectionsFor()`, including the
 * oldest archive, and writes one field only: an overlay with a translated
 * title and no `sidebar_label` gets
 *
 *   sidebarLabelZh({englishLabel: sidebarItemLabel(section, rel), zhTitle: title})
 *
 * Both helpers are the repository's own offline policy (sidebar JSON + front
 * matter only): no LLM, no TM, no network, no new translation unit. Existing
 * labels are never overwritten, so a rerun is a no-op (idempotent). CLI
 * Reference pages are skipped: their label is the command name, not prose.
 *
 *   node tools/translate/fill-sidebar-labels.mjs                   # write
 *   node tools/translate/fill-sidebar-labels.mjs --check           # report only, exit 1 if pending
 *   node tools/translate/fill-sidebar-labels.mjs --locale=ru-RU --section=docs-7.24
 */

import fs from 'node:fs';
import path from 'node:path';

import {
  DEFAULT_TARGET_LOCALE,
  LocaleError,
  assertTranslationLocale,
  sectionsFor,
  walkMarkdown,
} from './lib/paths.mjs';
import {splitFrontMatter, readField, withFields} from './lib/frontmatter.mjs';
import {sidebarLabelZh, isCliReferencePage} from './lib/labels.mjs';
import {sidebarItemLabel} from './lib/apply.mjs';
import {buildWhitelist, looksUntranslated} from './lib/ui-copy.mjs';

const CHECK = process.argv.includes('--check');
const arg = (name) =>
  process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;

let locale;
try {
  locale = assertTranslationLocale(arg('locale') || DEFAULT_TARGET_LOCALE, {readOnly: CHECK});
} catch (error) {
  if (!(error instanceof LocaleError)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}

const only = arg('section');
const sections = sectionsFor(locale).filter((section) => !only || section.name === only);
if (only && sections.length === 0) {
  process.stderr.write(
    `unknown section "${only}"; expected ${sectionsFor(locale).map((s) => s.name).join(', ')}\n`,
  );
  process.exit(1);
}

/** Any non-ASCII script counts as translated wording, for any target locale. */
const HAS_LOCALIZED_SCRIPT = /[^\x00-\x7F]/;

const whitelist = buildWhitelist(locale);
const result = {
  locale,
  mode: CHECK ? 'check' : 'apply',
  sections: {},
  written: 0,
  pending: 0,
  skippedCli: 0,
  skippedEnglishTitle: 0,
  skippedHasLabel: 0,
  detail: [],
};

for (const section of sections) {
  const root = path.join(section.overlay);
  const per = {files: 0, written: 0, pending: 0};
  result.sections[section.name] = per;
  if (!fs.existsSync(root)) continue;

  for (const file of walkMarkdown(root)) {
    per.files++;
    const raw = fs.readFileSync(file, 'utf8');
    const {frontMatter, body} = splitFrontMatter(raw);
    if (!frontMatter) continue;

    const title = readField(frontMatter, 'title');
    const label = readField(frontMatter, 'sidebar_label');
    if (label) {
      result.skippedHasLabel++;
      continue;
    }
    if (!title) continue;
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (isCliReferencePage(rel)) {
      result.skippedCli++;
      continue;
    }
    // Only a title that actually carries translated wording qualifies: an
    // overlay still showing its English title has no Chinese (or Cyrillic,
    // Japanese, ...) label to derive. The non-ASCII script test keeps pure-ASCII
    // identifiers / proper nouns out (they are policy, not pending work);
    // `looksUntranslated` is the same policy the label verifier uses.
    if (!HAS_LOCALIZED_SCRIPT.test(title) || looksUntranslated(title, {whitelist})) {
      result.skippedEnglishTitle++;
      continue;
    }

    const derived = sidebarLabelZh({
      englishLabel: sidebarItemLabel(section, rel),
      zhTitle: title,
    });
    if (!derived || derived === title && !derived.trim()) continue;

    if (CHECK) {
      per.pending++;
      result.pending++;
      if (result.detail.length < 20) result.detail.push({section: section.name, rel, label: derived});
      continue;
    }

    const nextFm = withFields(frontMatter, {sidebar_label: derived});
    // Replace only the front-matter text inside the original bytes: line
    // endings, delimiters and the body are preserved exactly.
    const next = raw.replace(frontMatter, nextFm);
    const check = splitFrontMatter(next);
    if (check.body !== body) throw new Error(`body changed: ${section.name}/${rel}`);
    if (readField(check.frontMatter, 'title') !== title) {
      throw new Error(`title changed: ${section.name}/${rel}`);
    }
    if (readField(check.frontMatter, 'sidebar_label') !== derived) {
      throw new Error(`label readback failed: ${section.name}/${rel}`);
    }
    fs.writeFileSync(file, next);
    per.written++;
    result.written++;
    if (result.detail.length < 20) result.detail.push({section: section.name, rel, label: derived});
  }
}

console.log(
  JSON.stringify(
    {
      ...result,
      sections: Object.fromEntries(
        Object.entries(result.sections).map(([name, value]) => [
          name,
          {files: value.files, ...(value.written ? {written: value.written} : {}), ...(value.pending ? {pending: value.pending} : {})},
        ]),
      ),
    },
    null,
    2,
  ),
);
process.exit(CHECK && result.pending ? 1 : 0);
