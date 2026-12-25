/**
 * Alignment tests for the English-vs-overlay compare.
 *
 * The translation planner splits a heading from the metadata line glued to it
 * in the English source, so an overlay legitimately has one more block and
 * every later block shifts. Comparing by raw index reported the shifted rows as
 * changed JSX identifiers. These tests pin that a shifted but correct overlay
 * is clean while a real attribute change is still reported.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/verify-alignment.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {untranslatedBlocks} from './verify.mjs';

const SOURCE = [
  '## ipv6/nd/prefix ',
  '**Type:** Directory',
  '',
  'Prefix information sent in router advertisement messages.',
  '',
  '<ArgTable c1="Flag" c2="Name" c3="Description">',
  '<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>',
  '<ArgTableRow arg="I" typ="invalid">invalid</ArgTableRow>',
  '<ArgTableRow arg="D" typ="dynamic">dynamic</ArgTableRow>',
  '</ArgTable>',
].join('\n');

// The heading and the metadata are two blocks here, exactly what the planner
// produces; every later block is shifted by one.
const TARGET = [
  '## ipv6/nd/prefix',
  '',
  '**类型：** 目录',
  '',
  '路由器通告消息中发送的前缀信息。',
  '',
  '<ArgTable c1="Flag" c2="Name" c3="Description">',
  '<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>',
  '<ArgTableRow arg="I" typ="invalid">invalid</ArgTableRow>',
  '<ArgTableRow arg="D" typ="dynamic">dynamic</ArgTableRow>',
  '</ArgTable>',
].join('\n');

test('a shifted but correct JSX row is not reported as a changed identifier', () => {
  const result = untranslatedBlocks(SOURCE, TARGET, {locale: 'zh-Hans'});
  assert.deepEqual(result.prose, []);
});

test('localized ArgTable headers are labels, not structural changes', () => {
  const localized = TARGET.replace(
    '<ArgTable c1="Flag" c2="Name" c3="Description">',
    '<ArgTable c1="标志" c2="名称" c3="描述">',
  );
  const result = untranslatedBlocks(SOURCE, localized, {locale: 'zh-Hans'});
  assert.deepEqual(result.prose, []);
});

test('a real attribute change is still reported', () => {
  const broken = TARGET.replace('arg="I" typ="invalid"', 'arg="I" typ="无效"');
  const result = untranslatedBlocks(SOURCE, broken, {locale: 'zh-Hans'});
  assert.ok(result.prose.some((line) => line.startsWith('JSX structure')), JSON.stringify(result.prose));
});
