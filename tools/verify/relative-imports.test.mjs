import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {findUnresolvedRelativeImports} from './relative-imports.mjs';

function fixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'relative-imports-'));
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  }
  return root;
}

test('the hub import closure rejects a missing sibling module', () => {
  const root = fixture({
    'tools/translate/lib/jsx-props.mjs': "import {x} from './scripts.mjs';\nexport const y = x;\n",
  });
  assert.deepEqual(findUnresolvedRelativeImports(root, ['tools/translate/lib/jsx-props.mjs']), [
    {file: 'tools/translate/lib/jsx-props.mjs', specifier: './scripts.mjs'},
  ]);
});

test('an existing sibling and static re-export resolve; dynamic fallbacks stay optional', () => {
  const root = fixture({
    'tools/a.mjs':
      "import {b} from './dir/b.mjs';\nexport {b} from './dir/b.mjs';\n" +
      "export const c = async () => { try { return await import('./optional.mjs'); } catch { return null; } };\n",
    'tools/dir/b.mjs': 'export const b = 1;\n',
  });
  assert.deepEqual(findUnresolvedRelativeImports(root, ['tools/a.mjs']), []);
});

test('bare package imports are left to node_modules', () => {
  const root = fixture({'tools/a.mjs': "import fs from 'node:fs';\nimport x from 'x';\n"});
  assert.deepEqual(findUnresolvedRelativeImports(root, ['tools/a.mjs']), []);
});
