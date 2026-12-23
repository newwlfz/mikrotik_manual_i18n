/**
 * A multiline `<ArgTableRow>` description keeps its edge newlines.
 *
 * The failure: TM/model answers are trimmed, and splicing them into the cell's
 * exact source slice glued `</ArgTableRow>` to a list item (`- item</ArgTableRow>`).
 * MDX then reported "Unexpected lazy line in container" or "Expected a closing
 * tag", and the whole page was reverted, so pending never dropped.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {preserveBlockEdgeWhitespace} from './blocks.mjs';
import {validateMdxDocument} from './mdx-validation.mjs';

const cell =
  '\nAction to take if a packet is matched by the rule:\n- `sniff` - sniff the packet.\n- `sniff-pc` - send it on.\n';
const translated = '数据包被规则匹配时采取的操作：\n- `sniff` - 嗅探数据包。\n- `sniff-pc` - 发送它。';

test('a trimmed answer keeps the source cell edge newlines', () => {
  const applied = preserveBlockEdgeWhitespace(cell, translated);
  assert.equal(applied, `\n${translated}\n`);
});

test('the rebuilt row compiles when the trimmed answer is preserved', async () => {
  const source = `<ArgTableRow arg="action" typ="enum (sniff | sniff-pc)">${cell}</ArgTableRow>`;
  const bad = `<ArgTableRow arg="action" typ="enum (sniff | sniff-pc)">${translated}</ArgTableRow>`;
  const good = `<ArgTableRow arg="action" typ="enum (sniff | sniff-pc)">${preserveBlockEdgeWhitespace(cell, translated)}</ArgTableRow>`;
  assert.equal((await validateMdxDocument(bad)).ok, false);
  assert.equal((await validateMdxDocument(good)).ok, true);
});

test('blocks without structural edge whitespace are returned unchanged', () => {
  assert.equal(preserveBlockEdgeWhitespace('Hello', '你好'), '你好');
  assert.equal(preserveBlockEdgeWhitespace('Hello', ' 你好 '), ' 你好 ');
});
