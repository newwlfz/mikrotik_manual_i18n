/**
 * Regression tests for the MDX guard the batch writer relies on.
 *
 * Each case reproduces one shape the zh-Hans release gate reported and asserts
 * that the guard either makes the document compile or gives up (so the caller
 * keeps the English block / reverts the page). Run from the hub root:
 *
 *   node --test templates/locale-repo/tools/translate/lib/mdx-guard.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {mdxTagSequence, repairInlineCode, repairMdxTags, repairTableRows, stripMdxHtmlComments} from './blocks.mjs';
import {validateMdxDocument} from './mdx-validation.mjs';

/** The repair decision `index.mjs#alignMdxStructure` makes for one block. */
function align(source, target) {
  const left = mdxTagSequence(source);
  const right = mdxTagSequence(target);
  if (left.length === right.length && left.every((tag, index) => tag === right[index])) {
    return {text: target, unfixable: false};
  }
  const repaired = repairMdxTags(source, target);
  return {text: repaired.text, unfixable: repaired.unfixable};
}

/**
 * Put a row fragment back into the table it belongs to, with an open row before
 * it: the fragments start mid-row, exactly like the blank-line blocks the
 * translator sends one at a time.
 */
const inTable = (text) =>
  `<ArgTable c1="Argument" c2="Type" c3="Description">\n` +
  `<ArgTableRow arg="head" typ="num">\n` +
  `${text}\n</ArgTable>`;

test('stripMdxHtmlComments removes the "! before name" shape and keeps fences', async () => {
  // zh-Hans action.md carried this line, which MDX parses as a JSX tag.
  const broken = '<!-- Original: Directory | Level: ... -->\n**类型：** 目录\n';
  assert.equal((await validateMdxDocument(broken)).ok, false);

  const cleaned = stripMdxHtmlComments(broken);
  assert.ok(!cleaned.includes('<!--'));
  assert.equal((await validateMdxDocument(cleaned)).ok, true);

  // Code is data: a shell sample may legitimately contain the same marker.
  const fenced = '```sh\n<!-- keep me -->\n```\n';
  assert.equal(stripMdxHtmlComments(fenced), fenced);

  // A multi-line comment is removed as a whole.
  assert.equal(stripMdxHtmlComments('a\n<!-- x\ny -->\nb\n'), 'a\n\n\nb\n');
});

test('a dropped </ArgTableRow> is repaired from the English skeleton', async () => {
  // The block boundary shape of ip/settings.md: the source closes a row and
  // continues with another one; the translation lost the closing line.
  const source =
    'With [L3 hardware offloading](/docs/x) enabled, hardware-forwarded ECMP uses the switch hash mask.\n' +
    '</ArgTableRow>\n' +
    '<ArgTableRow arg="tcp-syncookies" typ="bool">Send syncookies.</ArgTableRow>';
  const target =
    '启用 [L3 硬件卸载](/docs/x) 后，硬件转发的 ECMP 使用交换芯片的哈希掩码。\n' +
    '<ArgTableRow arg="tcp-syncookies" typ="bool">发送 syncookie。</ArgTableRow>';

  assert.equal((await validateMdxDocument(inTable(source))).ok, true);
  assert.equal((await validateMdxDocument(inTable(target))).ok, false);

  const repaired = align(source, target);
  // The block is a fragment of a table, so the compiler may reject it in
  // isolation even after a correct repair; the writer then keeps the English
  // block. Both outcomes are safe, a broken MDX block is not.
  if (repaired.unfixable) {
    assert.equal(repaired.text, source);
    assert.equal((await validateMdxDocument(inTable(source))).ok, true);
  } else {
    assert.ok(repaired.text.includes('</ArgTableRow>'));
    assert.equal((await validateMdxDocument(inTable(repaired.text))).ok, true);
  }
});

test('a dropped escape on a placeholder tag is restored, not treated as a lost block', async () => {
  // wireless-troubleshooting.md: the source writes `\<REASON\>` so MDX renders
  // it, the memory value dropped the backslashes and the page failed to compile.
  const source = 'Station has lost connection to the AP because of \\<REASON\\>.';
  const target = '客户端因 <REASON> 与 AP 断开连接。';
  assert.equal((await validateMdxDocument(target)).ok, false);

  const repaired = repairMdxTags(source, target);
  assert.equal(repaired.unfixable, false);
  assert.ok(repaired.text.includes('\\<REASON\\>'));
  assert.equal((await validateMdxDocument(repaired.text)).ok, true);
});

test('a fragment the source cannot compile alone is judged by structure, not by the compiler', async () => {
  // A table-row fragment starts with a closing tag, so the bare compiler
  // rejects it even though it is valid inside its table. The translation keeps
  // the tag sequence: that is the whole promise the guard can check.
  const source = 'Prose line.\n</ArgTableRow>\n<ArgTableRow arg="x" typ="num">Value</ArgTableRow>';
  const target = '正文。\n</ArgTableRow>\n<ArgTableRow arg="x" typ="num">值</ArgTableRow>';
  assert.equal((await validateMdxDocument(source)).ok, false);

  const repaired = repairMdxTags(source, target);
  assert.equal(repaired.unfixable, false);
  assert.match(repaired.text, /值/);
});

test('a dropped backtick around a source identifier is restored', () => {
  const source = 'The key is at most 16 characters long, and `key-id` is from 0 to 254.';
  const target = '密钥最长为 16 个字符，key-id 的范围是 0 到 254。';
  const repaired = repairInlineCode(source, target);
  assert.equal(repaired.text, '密钥最长为 16 个字符，`key-id` 的范围是 0 到 254。');
  assert.deepEqual(repaired.restored, ['key-id']);

  // An existing code span is never wrapped twice.
  const already = '密钥最长为 16 个字符，`key-id` 的范围是 0 到 254。';
  assert.equal(repairInlineCode(source, already).changed, false);

  // A span that does not appear verbatim is left to the retry.
  assert.equal(repairInlineCode(source, '密钥最长为 16 个字符。').changed, false);
});

test('a code span that wraps across lines is one span, not a fake tag and a prose gap', () => {
  // ARCHITECTURE-MULTISITE.md: the email is inside a code span that wraps.
  const source = '- The commit identity defaults to `mikrotik-manual-hub\n  <hub@users.noreply.github.com>` (`PUBLISH_GIT_NAME` overrides it).';
  // The old line-by-line mask paired the closing backtick with the next opener,
  // so `<hub@...>` looked like an MDX tag named `hub`.
  assert.deepEqual(mdxTagSequence(source), []);

  const target = '- 提交身份默认为 `mikrotik-manual-hub <hub@users.noreply.github.com>`（可用 `PUBLISH_GIT_NAME` 覆盖）。';
  assert.deepEqual(mdxTagSequence(target), []);
  const repaired = repairInlineCode(source, target);
  assert.equal(repaired.changed, false);
  assert.deepEqual(mdxTagSequence(repaired.text), []);
});

test('a source code span re-wrapped by the answer is restored with its backticks', () => {
  // CI.md: the model kept the command but joined the two lines and lost the ticks.
  const source = '`tools/build/rehearse-pages.mjs` packages the artifact the way\n`actions/upload-pages-artifact@v3` does (`tar --dereference\n--hard-dereference`), then serves it.';
  const target = '`tools/build/rehearse-pages.mjs` 按 `actions/upload-pages-artifact@v3` 的方式打包（tar --dereference --hard-dereference），然后启动服务。';
  const repaired = repairInlineCode(source, target);
  assert.equal(repaired.changed, true);
  assert.ok(repaired.text.includes('`tar --dereference --hard-dereference`'));
  assert.deepEqual(repaired.restored, ['tar --dereference\n--hard-dereference']);
});

test('a table keeps its translated rows and restores only the rows whose structure broke', () => {
  const source =
    '| Property | Description |\n| :-- | :-- |\n| **a** | One. |\n| **b** | Two `x`. |';
  const target =
    '| 属性 | 描述 |\n| :-- | :-- |\n| **a** | 一。 |\n| b | 二 x。 |';
  const repaired = repairTableRows(source, target);
  assert.equal(repaired.changed, true);
  assert.deepEqual(repaired.rows, [3]);
  assert.ok(repaired.text.includes('| **a** | 一。 |'));
  assert.ok(repaired.text.includes('| **b** | Two `x`. |'));

  // A row the model merged or dropped does not shift the later rows: they are
  // paired by their first cell, and an invented row is dropped.
  const merged = '| 属性 | 描述 |\n| :-- | :-- |\n| **a** | 一。 |\n| **b** | 二 x。 |\n| c | 三。 |';
  const aligned = repairTableRows(source, merged);
  assert.equal(aligned.changed, true);
  assert.equal(aligned.kept, 1);
  assert.ok(aligned.text.includes('| **a** | 一。 |'));
  assert.ok(aligned.text.includes('| **b** | Two `x`. |'));
  assert.ok(!aligned.text.includes('| c | 三。 |'));

  // A translation that renamed every row's first cell is still paired by
  // position when the row count is preserved: the first cell is translated
  // like the rest of the row, so a key mismatch alone is not evidence of a
  // broken row. The structure test still decides each row.
  const renamed = '| 属性 | 描述 |\n| :-- | :-- |\n| 甲 | 一。 |\n| 乙 | 二 `x`。 |';
  const kept = repairTableRows(source, renamed);
  assert.equal(kept.kept, 2);
  assert.ok(kept.text.includes('| 甲 | 一。 |'));
  assert.ok(kept.text.includes('| 乙 | 二 `x`。 |'));
});
