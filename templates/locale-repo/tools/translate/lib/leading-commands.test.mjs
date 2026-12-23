import test from 'node:test';
import assert from 'node:assert/strict';

import {escapeLeadingCommandWords} from './leading-commands.mjs';

test('a line-leading RouterOS command word in Chinese prose is wrapped in code', () => {
  assert.equal(
    escapeLeadingCommandWords('import 命令可从根菜单中使用。\n'),
    '`import` 命令可从根菜单中使用。\n',
  );
  assert.equal(
    escapeLeadingCommandWords('  export 用于导出配置。\n'),
    '  `export` 用于导出配置。\n',
  );
});

test('fences, ESM, already-wrapped words and English lines stay untouched', () => {
  const fenced = '```ros\nimport test.rsc\n```\n';
  assert.equal(escapeLeadingCommandWords(fenced), fenced);
  const esm = 'export const Anchor = () => null;\n';
  assert.equal(escapeLeadingCommandWords(esm), esm);
  const already = '`import` 命令可从根菜单中使用。\n';
  assert.equal(escapeLeadingCommandWords(already), already);
  assert.equal(escapeLeadingCommandWords('import x from "y";\n'), 'import x from "y";\n');
});

test('escaping is idempotent', () => {
  const once = escapeLeadingCommandWords('import 命令可从根菜单中使用。\n');
  assert.equal(escapeLeadingCommandWords(once), once);
});
