#!/usr/bin/env node
/**
 * One canonical wording for the recurring "Newsletter <Month> <Year>" posts.
 *
 * Six posts carried six different renderings (新闻通讯 / 通讯 / 简报 / 新闻简报 …),
 * because each title was translated once, years apart, with no shared rule. This
 * pass rewrites them from the English title and stores the result in the title
 * memory, so `apply` reproduces it instead of asking the model again.
 *
 *   node tools/translate/normalize-titles.mjs            # report only
 *   node tools/translate/normalize-titles.mjs --apply    # rewrite overlays + TM
 */

import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {SECTIONS, REPO, DEFAULT_TARGET_LOCALE, walkMarkdown, relative} from './lib/paths.mjs';
import {splitFrontMatter, readField, renderDocument} from './lib/frontmatter.mjs';
import {loadModelMemory, saveModelMemory} from './lib/model-memory.mjs';
import {canonicalTitle} from './lib/titles.mjs';

// Re-exported: `verify/labels.mjs` imports the canonical rule from here.
export {canonicalTitle};

export function main() {
  const APPLY = process.argv.includes('--apply');
  const model = loadModelMemory();
  let changed = 0;
  const report = {};

  for (const section of SECTIONS) {
    if (section.name !== 'blog') continue;
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    if (!fs.existsSync(overlayBase)) continue;
    let count = 0;
    for (const file of walkMarkdown(overlayBase)) {
      const rel = relative(overlayBase, file);
      const sourceFile = path.join(sourceBase, rel);
      if (!fs.existsSync(sourceFile)) continue;
      const english = readField(splitFrontMatter(fs.readFileSync(sourceFile, 'utf8')).frontMatter, 'title');
      const wanted = english
        ? canonicalTitle(english, section.locale || DEFAULT_TARGET_LOCALE)
        : null;
      if (!wanted) continue;
      const overlayText = fs.readFileSync(file, 'utf8');
      const overlay = splitFrontMatter(overlayText);
      const current = readField(overlay.frontMatter, 'title');
      model.set(`title:${english}`, wanted);
      if (current === wanted) continue;
      count++;
      if (APPLY) {
        // Keep the YAML delimiters byte for byte. Writing only the front-matter
        // block (the old behaviour) dropped both `---` markers, so Docusaurus
        // found no `date` and fell back to `git log` — fatal in a locale repo
        // whose main branch has no commits yet.
        const header = overlayText.slice(0, overlayText.length - overlay.body.length);
        const frontMatter = overlay.frontMatter.replace(
          /^title:\s*.*$/m,
          `title: ${JSON.stringify(wanted)}`,
        );
        const opening = /^---\r?\n/.exec(header);
        const closing = /\r?\n---\r?\n$/.exec(header);
        if (opening && closing && overlay.frontMatter) {
          fs.writeFileSync(file, `${opening[0]}${frontMatter}${closing[0]}${overlay.body}`);
        } else {
          // Defensive repair for an overlay a previous run left without
          // delimiters: recover its leading key/value block before writing a
          // well-formed document, so the next build can read the `date`.
          const lines = overlayText.split('\n');
          const cut = lines.findIndex((line) => /^#\s/.test(line));
          const fm = overlay.frontMatter ||
            (cut > 0 ? lines.slice(0, cut).join('\n').replace(/\s+$/, '') : '');
          const body = overlay.frontMatter
            ? overlay.body
            : (cut > 0 ? lines.slice(cut).join('\n') : overlayText);
          fs.writeFileSync(file, renderDocument(fm, body));
        }
      }
    }
    report[section.name] = count;
    changed += count;
  }

  if (APPLY) saveModelMemory(model);
  console.log(JSON.stringify({apply: APPLY, titles: changed, sections: report}));
}

// Importing this module must not run the pass or print a second JSON line.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
