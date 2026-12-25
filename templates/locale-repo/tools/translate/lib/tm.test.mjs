/**
 * Translation-memory lookup tests for refusal/meta replies.
 *
 * One bad model answer was stored as the translation of the three-line CLI
 * metadata block of cli-reference/interface/lte/esim/delete.md. The overlay
 * inherited it and later batches replayed it from the memory because it carries
 * Han characters and passes the length check. The lookup itself now treats a
 * refusal as a miss, so refresh/apply/derive/table repair cannot re-infect a
 * page from the memory.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/tm.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {buildGlobalTm, lookupBlock} from './tm.mjs';

const SOURCE = '## interface/lte/esim/delete \n**Conditions:** !smips\n**Type:** Command';
const REFUSAL =
  '我还没有收到需要翻译的内容。请把 RouterOS 文档的英文原文（或文件路径）发给我，我会按简体中文（中国大陆）的文档风格翻译，并原样保留代码块、命令、参数名、锚点和 HTML/MDX 标签。';
const TRANSLATION = '## interface/lte/esim/delete\n**条件：** !smips\n**类型：** 命令';

function memory(value) {
  const tm = buildGlobalTm({
    legacy: {},
    model: {[`docs-7.25\u0000${SOURCE}`]: value},
    comment: {entries: {}},
  });
  tm.locale = 'zh-Hans';
  return tm;
}

test('a refusal stored in the memory is a miss, not a translation', () => {
  assert.equal(lookupBlock(memory(REFUSAL), SOURCE), null);
});

test('a real translation stored in the memory is still returned', () => {
  assert.equal(lookupBlock(memory(TRANSLATION), SOURCE), TRANSLATION);
});
