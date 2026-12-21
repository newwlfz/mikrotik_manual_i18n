#!/usr/bin/env node
/**
 * Make the sidebar category labels of one locale's catalogues follow
 * `config/sidebar-labels.yml`.
 *
 * The policy file is the single source of truth for category wording, and
 * `generate-ui.mjs` already reads it when it builds a catalogue from scratch.
 * But CI's translation round runs `translate:batch` and then only
 * `translate:labels` / `translate:cli-headers`: the catalogue is never
 * regenerated, so an English message the model left behind survives forever.
 * The live case: `sidebar.docs.category.containers` was `Container` while the
 * policy says `容器`, in `current.json` and in every version catalogue.
 *
 * This pass rewrites *only* `sidebar.<section>.category.*` messages from the
 * policy, in every docs/hardware catalogue of the locale:
 *
 *   - a category the policy maps is set to the reviewed wording;
 *   - a category under a `keep_english` prefix is left English;
 *   - a category without a mapping is left untouched (never invented);
 *   - the locale-aware map (`locales.<tag>.<section>.categories`) wins; a
 *     zh-Hant catalogue never falls back to the Simplified wording;
 *   - nothing else in the file changes, so a rerun is a no-op.
 *
 *   node tools/translate/sync-sidebar-catalog.mjs              # write
 *   node tools/translate/sync-sidebar-catalog.mjs --check      # exit 1 if stale
 *   node tools/translate/sync-sidebar-catalog.mjs --locale=zh-Hant --json
 */

import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import YAML from 'yaml';
import {
  DEFAULT_TARGET_LOCALE,
  LocaleError,
  REPO,
  assertTranslationLocale,
  localeRoot,
  writeFileAtomic,
} from './lib/paths.mjs';

const DOCS_PLUGINS = ['docusaurus-plugin-content-docs', 'docusaurus-plugin-content-docs-hardware'];

/** `--name=value` or `--name value`; null when absent. */
function option(name) {
  const argv = process.argv.slice(2);
  const inline = argv.find((arg) => arg.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const at = argv.findIndex((arg) => arg === `--${name}`);
  if (at !== -1 && argv[at + 1] && !argv[at + 1].startsWith('--')) return argv[at + 1];
  return null;
}
const CHECK = process.argv.slice(2).includes('--check');
const JSON_OUTPUT = process.argv.slice(2).includes('--json');


/** Reviewed category wording for one locale and policy section. */
export function policyCategories(policy, section, locale) {
  const localized = policy?.locales?.[locale]?.[section]?.categories;
  if (localized) return localized;
  // Falling back to the legacy (zh-Hans) map would write Simplified wording
  // into a zh-Hant catalogue: exactly the bug the locale split exists to stop.
  if (locale === 'zh-Hant') return {};
  return policy?.[section]?.categories || {};
}

/** Prefixes whose whole subtree keeps the English label. */
export function keepEnglishPrefixes(policy, section, locale) {
  const localized = policy?.locales?.[locale]?.[section]?.keep_english;
  if (Array.isArray(localized)) return localized;
  const legacy = policy?.[section]?.keep_english;
  return Array.isArray(legacy) ? legacy : [];
}

/** The catalogue key shape a Docusaurus sidebar item uses for a label. */
const CATEGORY_KEY = /^sidebar\.(docs|hardware)\.category\.(.+)$/;

/** Slug used by the hardware sidebar keys (`Quick Guides` -> `quick-guides`). */
export function categorySlug(label) {
  return String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Rewrite one parsed catalogue in place-safe form.
 *
 * Returns `{catalogue, changes}`; the input object is not mutated.
 */
export function syncCatalog(catalogue, {policy, locale, section}) {
  const categories = policyCategories(policy, section, locale);
  const keep = keepEnglishPrefixes(policy, section, locale);
  const bySlug = new Map(
    Object.entries(categories).map(([label, wording]) => [categorySlug(label), wording]),
  );
  const out = {};
  const changes = [];
  for (const [key, entry] of Object.entries(catalogue)) {
    const match = CATEGORY_KEY.exec(key);
    if (!match || match[1] !== section || !entry || typeof entry !== 'object') {
      out[key] = entry;
      continue;
    }
    const identity = match[2];
    if (keep.some((prefix) => identity.startsWith(prefix))) {
      out[key] = entry;
      continue;
    }
    const wording = section === 'docs' ? categories[identity] : bySlug.get(identity);
    if (!wording || entry.message === wording) {
      out[key] = entry;
      continue;
    }
    changes.push({key, from: entry.message ?? null, to: wording});
    out[key] = {...entry, message: wording};
  }
  return {catalogue: out, changes};
}

/** Catalogue files of one locale: the JSON files of its docs/hardware plugin directories. */
export function catalogFiles(locale) {
  const root = path.join(REPO, localeRoot(locale));
  const files = [];
  if (!fs.existsSync(root)) return files;
  for (const name of fs.readdirSync(root)) {
    const dir = path.join(root, name);
    if (!DOCS_PLUGINS.includes(name) || !fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (/\.json$/.test(file)) files.push(path.join(dir, file));
    }
  }
  return files.sort();
}

function main() {
  let locale;
  try {
    locale = assertTranslationLocale(option('locale') || DEFAULT_TARGET_LOCALE, {readOnly: CHECK});
  } catch (error) {
    if (!(error instanceof LocaleError)) throw error;
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  const policyFile = path.join(REPO, 'config/sidebar-labels.yml');
  const policy = fs.existsSync(policyFile)
    ? YAML.parse(fs.readFileSync(policyFile, 'utf8')) || {}
    : {};
  const report = {locale, mode: CHECK ? 'check' : 'apply', files: 0, changed: 0, detail: []};
  for (const file of catalogFiles(locale)) {
    const plugin = path.basename(path.dirname(file));
    const section = plugin === 'docusaurus-plugin-content-docs-hardware' ? 'hardware' : 'docs';
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      process.stderr.write(`skip ${path.relative(REPO, file)}: ${error.message}\n`);
      continue;
    }
    report.files += 1;
    const {catalogue, changes} = syncCatalog(parsed, {policy, locale, section});
    if (changes.length === 0) continue;
    report.changed += changes.length;
    for (const change of changes) {
      report.detail.push({file: path.relative(REPO, file).split(path.sep).join('/'), ...change});
    }
    if (!CHECK && JSON.stringify(catalogue) !== JSON.stringify(parsed)) {
      writeFileAtomic(file, `${JSON.stringify(catalogue, null, 2)}\n`);
    }
  }
  if (JSON_OUTPUT) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else {
    process.stdout.write(
      `sidebar-catalogue ${report.mode} locale=${report.locale} files=${report.files} ` +
        `changed=${report.changed}\n`,
    );
    for (const change of report.detail.slice(0, 20)) {
      process.stdout.write(`  ${change.file} ${change.key}: ${change.from} -> ${change.to}\n`);
    }
  }
  if (CHECK && report.changed > 0) process.exit(1);
}

// Importing this module (the test does) must not run the pass.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
