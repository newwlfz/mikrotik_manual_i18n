/**
 * Unit tests for the page-level MDX salvage planner.
 *
 * The writer used to replace a page with its English source when the assembled
 * document did not compile, losing every good block on it. These tests pin the
 * planning half: which part of the assembled page an MDX error points at, and
 * which translated parts are worth putting back to English before the writer
 * re-assembles and re-validates.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/page-salvage.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  bodyStartLine,
  introducedTags,
  mdxErrorLine,
  partAtLine,
  planSalvage,
  sharesToken,
} from './page-salvage.mjs';

test('the MDX error line is read from the compiler message', () => {
  assert.equal(
    mdxErrorLine('Expected a closing tag for `<REASON>` (41:6-41:14) before the end of `paragraph`'),
    41,
  );
  assert.equal(mdxErrorLine('Unexpected character `@` (U+0040) in name'), null);
});

test('the body starts after the front matter, the fences and the blank line', () => {
  // ---\ntitle: x\n---\n\n  ->  the first body line is line 5
  assert.equal(bodyStartLine('title: x'), 5);
  assert.equal(bodyStartLine('title: x\ndescription: y'), 6);
});

test('a body line maps to the part that contains it, across newline boundaries', () => {
  const parts = [{value: 'a\n'}, {value: 'b\nc'}, {value: '\n\nd'}];
  // joined: "a\nb\nc\n\nd"
  assert.equal(partAtLine(parts, 0), 0);
  assert.equal(partAtLine(parts, 1), 1);
  assert.equal(partAtLine(parts, 2), 1);
  assert.equal(partAtLine(parts, 3), 2);
  assert.equal(partAtLine(parts, 4), 2);
  assert.equal(partAtLine(parts, 9), null);
});

test('a token shared by the error line and the translation is recognised', () => {
  assert.equal(sharesToken('客户端因 <REASON> 与 AP 断开连接。', '客户端因 <REASON> 与 AP 断开连接。'), true);
  assert.equal(sharesToken('无关的一行', '客户端因 <REASON> 与 AP 断开连接。'), false);
});

test('introduced tags are the translation tags the source does not carry', () => {
  assert.deepEqual(introducedTags('plain text', 'text <Badge>x</Badge>'), ['open:Badge', 'close:Badge']);
  assert.deepEqual(introducedTags('<Badge>x</Badge>', '<Badge>y</Badge>'), []);
});

test('the part on the error line is planned for revert, and only that part', () => {
  const frontMatter = 'title: x';
  const parts = [
    {value: '客户端因 <REASON> 与 AP 断开连接。'},
    {value: '\n\n'},
    {value: '这是正常翻译。'},
  ];
  const candidates = new Map([
    [0, {part: 0, source: 'Station has lost connection because of \\<REASON\\>.', text: parts[0].value}],
    [2, {part: 2, source: 'This is a normal translation.', text: parts[2].value}],
  ]);
  const rendered = `---\n${frontMatter}\n---\n\n${parts.map((part) => part.value).join('')}`;
  const plan = planSalvage({
    reason: 'Expected a closing tag for `<REASON>` (5:6-5:14) before the end of `paragraph`',
    rendered,
    parts,
    candidates,
    frontMatter,
  });
  assert.deepEqual(plan, {parts: [0], basis: 'error-line'});
});

test('without a usable line, a translation that introduced tags is still planned', () => {
  const parts = [{value: 'text <Badge>x</Badge>'}, {value: '\n\n'}, {value: '中文。'}];
  const candidates = new Map([
    [0, {part: 0, source: 'text', text: 'text <Badge>x</Badge>'}],
    [2, {part: 2, source: 'Chinese.', text: '中文。'}],
  ]);
  const plan = planSalvage({
    reason: 'Unexpected character `@` (U+0040) in name',
    rendered: `---\ntitle: x\n---\n\n${parts.map((part) => part.value).join('')}`,
    parts,
    candidates,
    frontMatter: 'title: x',
  });
  assert.deepEqual(plan, {parts: [0], basis: 'introduced-tags'});
});

test('nothing suspicious means no plan, so the caller reverts the page', () => {
  const parts = [{value: '中文。'}];
  const candidates = new Map([[0, {part: 0, source: 'Chinese.', text: '中文。'}]]);
  const plan = planSalvage({
    reason: 'Something else (2:1-2:2)',
    rendered: '---\ntitle: x\n---\n\n中文。',
    parts,
    candidates,
    frontMatter: 'title: x',
  });
  assert.deepEqual(plan, {parts: [], basis: 'none'});
});
