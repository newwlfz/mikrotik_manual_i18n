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


test('a model refusal in place of the translation is counted as untranslated', () => {
  const source = [
    '-----------',
    '',
    '## interface/lte/esim/delete ',
    '**Conditions:** !smips',
    '**Type:** Command',
    '',
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="force-delete" typ="bool">disables profile before deleting it, default: no</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const refusal =
    '我还没有收到需要翻译的内容。请把 RouterOS 文档的英文原文（或文件路径）发给我，我会按简体中文（中国大陆）的文档风格翻译，并原样保留代码块、命令、参数名、锚点和 HTML/MDX 标签。';
  const target = source
    .replace('## interface/lte/esim/delete \n**Conditions:** !smips\n**Type:** Command', refusal)
    .replace('disables profile before deleting it, default: no', '删除前禁用配置文件，默认：否');
  const result = untranslatedBlocks(source, target, {locale: 'zh-Hans'});
  assert.ok(
    result.prose.some((line) => line.startsWith('我还没有收到需要翻译的内容')),
    JSON.stringify(result.prose),
  );
});

test('ordinary Chinese that asks for information is not counted as a refusal', () => {
  const target = TARGET.replace(
    '路由器通告消息中发送的前缀信息。',
    '如果密码丢失，请提供设备的序列号。',
  );
  const result = untranslatedBlocks(SOURCE, target, {locale: 'zh-Hans'});
  assert.deepEqual(result.prose, []);
});
