/**
 * Row-level convergence for wide tables.
 *
 * The failure these tests pin: a wide table is one block, the model translates
 * some rows and breaks others, `repairTableRows` restores the broken rows to
 * English, and the block still contains Chinese -- so the planner, the page
 * status and verify all called it done and the English rows never reached the
 * model again.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {isNotationEcho, mdxTagSequence, tableRowIsEnglish, tableRowsUntranslated} from './blocks.mjs';
import {deliberatelyEnglishReason, pendingSegments} from './units.mjs';
import {blockKey} from './tm.mjs';
import {validateMdxDocument} from './mdx-validation.mjs';
import {repairTableWithModel} from './table-repair.mjs';

const SOURCE = [
  '| Feature | Description |',
  '| :-- | :-- |',
  '| **Forwarding** | <ul class="bullets"><li>Configurable ports for switching or routing</li><li>Full non-blocking wire-speed switching</li></ul> |',
  '| **Routing** | <ul><li>Layer 3 Hardware Offloading for:<ul><li>IPv4 and IPv6 Unicast Routing</li></ul></li></ul> |',
  '| **Mirroring** | <ul class="bullets"><li>Port based mirroring</li><li>VLAN based mirroring</li></ul> |',
].join('\n');

const FORWARDING_ZH =
  '| **转发** | <ul class="bullets"><li>用于交换或路由的可配置端口</li><li>全速非阻塞线速交换</li></ul> |';
const ROUTING_ZH =
  '| **路由** | <ul><li>用于以下用途的三层硬件卸载：<ul><li>IPv4 和 IPv6 单播路由</li></ul></li></ul> |';
// The model translated the row but changed <ul> into <ol>: the tag sequence no
// longer matches, so the answer is not written as-is.
const ROUTING_BROKEN =
  '| **路由** | <ol><li>三层硬件卸载：<ul><li>IPv4、IPv6 单播路由</li></ul></li></ol> |';
const MIRRORING_EN =
  '| **Mirroring** | <ul class="bullets"><li>Port based mirroring</li><li>VLAN based mirroring</li></ul> |';

/** A model that translates two rows, retries one after an identity answer and never finishes the last. */
function fakeChat(prompt) {
  if (prompt.includes('Markdown table row')) {
    if (prompt.includes('**Forwarding**')) return FORWARDING_ZH;
    if (prompt.includes('**Routing**')) {
      return prompt.includes('previous answer changed the row structure') ? ROUTING_ZH : ROUTING_BROKEN;
    }
    if (prompt.includes('**Mirroring**')) return MIRRORING_EN;
  }
  if (prompt.includes('Markdown table cell')) return MIRRORING_EN.split('|')[2];
  // The last-resort sentence retry: the fake model keeps the English, so the
  // row stays untranslated instead of being written as if it were done.
  return prompt;
}

test('a row the model broke is retried, and the assembled table stays valid MDX', async () => {
  const target = SOURCE;
  const result = await repairTableWithModel({
    source: SOURCE,
    target,
    chat: fakeChat,
    locale: 'zh-Hans',
  });

  assert.equal(result.translated, 2, 'Forwarding and the retried Routing row');
  assert.deepEqual(result.rows, [4], 'Mirroring is reported, not silently accepted');
  assert.equal(result.failed, 1);

  const final = result.text;
  assert.match(final, /转发/);
  assert.match(final, /路由/);
  assert.match(final, /Mirroring/, 'the failed row keeps the English text');
  assert.equal(
    mdxTagSequence(final).join('\u0000'),
    mdxTagSequence(SOURCE).join('\u0000'),
    'the table skeleton is the source row',
  );
  assert.equal((await validateMdxDocument(final)).ok, true);
  assert.deepEqual(tableRowsUntranslated(final), [4], 'the English row is still pending');
  assert.equal(pendingSegments(final).blocks.length, 1, 'the block stays in the queue');
});

test('a parameter table is deliberately English and costs no request', async () => {
  const parameter = [
    '| Model | MTU |',
    '| :-- | :-- |',
    '| RB4011iGS+ | 9578 |',
    '| CCR2116-12G-4S+ | 9570 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(parameter), []);
  let requests = 0;
  const result = await repairTableWithModel({
    source: parameter,
    target: parameter,
    chat: () => {
      requests += 1;
      return '';
    },
    locale: 'zh-Hans',
  });
  assert.equal(requests, 0);
  assert.equal(result.requests, 0);
  assert.equal(result.text, parameter);
});

test('a fully translated table has no pending rows', () => {
  const translated = [
    '| 功能 | 描述 |',
    '| :-- | :-- |',
    '| **转发** | 用于交换或路由的可配置端口。 |',
    '| **路由** | 三层硬件卸载。 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(translated), []);
  assert.equal(pendingSegments(translated).blocks.length, 0);
});

test('a half-translated table is a pending unit even though it has Han characters', () => {
  const mixed = [
    '| 功能 | 描述 |',
    '| :-- | :-- |',
    '| **转发** | Forwarding moves packets between ports. |',
    '| **路由** | 三层硬件卸载。 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(mixed), [2]);
  assert.equal(pendingSegments(mixed).blocks.length, 1);
});

test('a row that is finally translated on retry leaves no pending row behind', async () => {
  const chat = (prompt) => {
    if (prompt.includes('Markdown table row')) {
      if (prompt.includes('**Forwarding**')) return FORWARDING_ZH;
      if (prompt.includes('**Routing**')) return ROUTING_ZH;
      if (prompt.includes('**Mirroring**')) return '| **镜像** | <ul class="bullets"><li>基于端口的镜像</li><li>基于 VLAN 的镜像</li></ul> |';
    }
    return prompt;
  };
  const result = await repairTableWithModel({source: SOURCE, target: SOURCE, chat, locale: 'zh-Hans'});
  assert.equal(result.failed, 0);
  assert.deepEqual(result.rows, []);
  assert.equal(result.translated, 3);
  assert.deepEqual(tableRowsUntranslated(result.text), []);
  assert.equal((await validateMdxDocument(result.text)).ok, true);
});

test('an image + definition-list row is finished by translating its one prose run', async () => {
  const CELL =
    ' <br/> Mikrotik RouterOS recognizes several types of MTU: <br/><ul><li>IP/Layer-3/L3 MTU</li><li>Full frame MTU</li></ul> ';
  const ROW = `| ![Diagram of MTU spans](/img/x.webp) |${CELL}|`;
  const source = ['|  |  |', '| :-- | :-- |', ROW].join('\n');
  const chat = (prompt) => {
    // The model keeps answering the row and the cell with their input ...
    if (prompt.includes('Markdown table row')) return ROW;
    if (prompt.includes('Markdown table cell')) return CELL;
    // ... but a plain sentence is translated.
    if (prompt.includes('recognizes several types of MTU')) {
      return 'MikroTik RouterOS 可识别多种类型的 MTU：';
    }
    return prompt;
  };
  const result = await repairTableWithModel({source, target: source, chat, locale: 'zh-Hans'});
  assert.equal(result.translated, 1);
  assert.deepEqual(result.rows, []);
  assert.match(result.text, /可识别多种类型的 MTU/);
  assert.match(result.text, /!\[Diagram of MTU spans\]\(\/img\/x\.webp\)/, 'the picture survives');
  assert.deepEqual(tableRowsUntranslated(result.text), []);
});

test('verify counts the English rows of a mixed table as prose debt', async () => {
  const {untranslatedBlocks} = await import('./verify.mjs');
  const source = [
    '| Feature | Description |',
    '| :-- | :-- |',
    '| **Forwarding** | Forwarding moves packets between ports. |',
    '| **Routing** | Routing selects the next hop. |',
  ].join('\n');
  const target = [
    '| 功能 | 描述 |',
    '| :-- | :-- |',
    '| **转发** | Forwarding moves packets between ports. |',
    '| **路由** | 路由选择下一跳。 |',
  ].join('\n');
  const {prose} = untranslatedBlocks(source, target, {locale: 'zh-Hans'});
  assert.equal(prose.length, 1, 'the still-English row is reported');
  // A parameter table is deliberately English and reports no prose debt.
  const parameter = [
    '| Model | MTU |',
    '| :-- | :-- |',
    '| RB4011iGS+ | 9578 |',
    '| CCR2116-12G-4S+ | 9570 |',
  ].join('\n');
  assert.deepEqual(untranslatedBlocks(parameter, parameter, {locale: 'zh-Hans'}).prose, []);
});

test('a command example cell does not make a translated row English', () => {
  // scripting.md: the Example column is shell commands, the description is
  // translated. Stripping HTML used to leave the command text behind, and its
  // lower-case words read as an English sentence, so the row never converged.
  const row =
    '| **deserialize** | `:deserialize [<value>] from=[arg]` | 从 JSON 或 dsv 格式反序列化指定的值。 ' +
    '<br/><strong><code>from</code></strong> 指定格式 - <em>json, dsv</em><br/>' +
    '<code>:put [:deserialize from=json value="a;b"]</code> |';
  assert.equal(tableRowIsEnglish(row), false);
  // A real English sentence in a row is still English.
  assert.equal(
    tableRowIsEnglish('| **deserialize** | This command deserializes a value from JSON. |'),
    true,
  );
});

test('a translated row that keeps a technical English phrase is not untranslated', () => {
  const table = [
    '| 属性 | 说明 |',
    '| :-- | :-- |',
    '| **vrf**（name；默认值：main） | 要使用的 Virtual Routing and Forwarding 实例。 |',
    '| **port**（integer） | 监听端口。 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(table), []);
});

test('an identity TM entry cannot freeze a mixed table', () => {
  const table = [
    '| 属性 | 说明 |',
    '| :-- | :-- |',
    '| **disabled** | 是否启用。 |',
    '| **frequency** | Channel frequency value in MHz on which AP will operate. |',
  ].join('\n');
  const tm = {entries: new Map([[blockKey(table), {text: table}]])};
  assert.equal(deliberatelyEnglishReason(table, {tm}), null, 'the English row stays queued');

  // A table that is notation only keeps its identity entry.
  const notation = '| ether1 | 2028 |\n| :-- | :-- |\n| ether2 | 4076 |';
  const notationTm = {entries: new Map([[blockKey(notation), {text: notation}]])};
  assert.equal(deliberatelyEnglishReason(notation, {tm: notationTm}), 'tm-identity');
});

test('a row that gains Chinese is kept even while English remains', async () => {
  const source = [
    '| Feature | Description |',
    '| :-- | :-- |',
    '| **frequency** | Channel frequency value in MHz on which AP will operate. |',
  ].join('\n');
  const chat = (prompt) =>
    prompt.includes('Markdown table row')
      ? '| **frequency** | 频道频率值 in MHz on which AP will operate. |'
      : prompt;
  const result = await repairTableWithModel({source, target: source, chat, locale: 'zh-Hans'});
  assert.equal(result.translated, 1);
  assert.match(result.text, /频道频率值/);
  assert.deepEqual(tableRowsUntranslated(result.text), [2], 'still pending for the next batch');
});

test('a mixed table identity answer is not a notation echo', () => {
  const mixed = [
    '| 属性 | 说明 |',
    '| :-- | :-- |',
    '| **disabled** | 是否启用。 |',
    '| **frequency** | Channel frequency value in MHz on which AP will operate. |',
  ].join('\n');
  assert.equal(isNotationEcho(mixed, mixed), false, 'the English row must be retried');
  const notation = '| ether1 | 2028 |\n| :-- | :-- |\n| ether2 | 4076 |';
  assert.equal(isNotationEcho(notation, notation), true, 'a parameter table is notation');
});
