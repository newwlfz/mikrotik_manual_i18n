/**
 * Resolve every static relative import/export of a file tree.
 *
 * The hub keeps a subset of the shared locale toolchain (`templates/locale-repo/tools/`).
 * A file copied into the hub can import a sibling that was not mirrored; nothing
 * failed until a workflow imported it (for example `jsx-props.mjs` importing the
 * missing `./scripts.mjs`, which broke the upstream sync). This check makes the
 * import closure explicit and fail-closed.
 *
 * Only relative specifiers (`./...`, `../...`) are resolved: bare package names
 * belong to `node_modules`. Dynamic `import('...')` calls are deliberately not
 * included: the observed intentional uses are optional fallbacks inside
 * `try/catch` (checkpoint.mjs, normalize-hardware-titles.mjs). Test files are
 * not shipped runtime code and contain fixture specifiers.
 */

import fs from 'node:fs';
import path from 'node:path';

const STATIC_IMPORT =
  /(?:^|\n)\s*(?:import|export)\s+(?:[^;'"]*?\s+from\s+)?['"](?:\.{1,2}\/[^'"]+)['"]/g;
const STATIC_SPECIFIER = /['"](\.{1,2}\/[^'"]+)['"]/;

function specifiers(source) {
  const found = new Set();
  STATIC_IMPORT.lastIndex = 0;
  let match;
  while ((match = STATIC_IMPORT.exec(source)) !== null) {
    const specifier = STATIC_SPECIFIER.exec(match[0])?.[1];
    if (specifier) found.add(specifier);
  }
  return [...found];
}

/** Does a relative specifier resolve to an existing regular file? */
function resolves(file, specifier) {
  const base = path.resolve(path.dirname(file), specifier);
  const candidates = [base, `${base}.mjs`, `${base}.js`, `${base}.cjs`, path.join(base, 'index.mjs')];
  return candidates.some((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch {
      return false;
    }
  });
}

/**
 * @param {string} root Absolute repository root.
 * @param {string[]} files Repository-relative paths (e.g. `tools/x.mjs`).
 * @returns {{file: string, specifier: string}[]} unresolved relative imports.
 */
export function findUnresolvedRelativeImports(root, files) {
  const issues = [];
  for (const rel of files) {
    if (!/\.(?:mjs|js|cjs)$/.test(rel) || rel.endsWith('.test.mjs')) continue;
    const file = path.join(root, rel);
    let source;
    try {
      source = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const specifier of specifiers(source)) {
      if (!resolves(file, specifier)) issues.push({file: rel, specifier});
    }
  }
  return issues;
}
