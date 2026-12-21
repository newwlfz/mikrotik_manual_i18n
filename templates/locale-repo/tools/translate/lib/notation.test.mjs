/**
 * Unit tests for notation classification.
 *
 * A batch paid twice for lists of identifiers, MIB names, enum constants and
 * quoted RouterOS script lines: the model answered with the input, the answer
 * was classified as "prose that came back unchanged", retried and reported.
 * These tests pin the structural classes (no word list) and the accept-as-policy
 * predicate the write-back path uses.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/notation.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isNotationBlock,
  isNotationEcho,
  isNotationOnly,
  isNotationToken,
  isParameterTable,
  isScriptLikeBlock,
  isTranslatableProse,
  naturalLanguageWords,
  needsIdentityRetry,
  notationProfile,
  tableRowIsEnglish,
  tableRowsUntranslated,
} from './blocks.mjs';
import {isTranslatableHeading} from './verify.mjs';

test('identifier tokens are notation, plain words are language', () => {
  for (const token of [
    'dst-port',
    'input-last-notification',
    'OFPC_FLOW_STATS',
    'MIKROTIK-MIB',
    'MIB-2',
    'BRIDGE-MIB',
    'hAP',
    'MACsec',
    'RouterOS',
    'IPv6',
    '192.168.88.1/24',
    'aa:bb:cc:dd:ee:ff',
    'yes/no',
    '"tb"',
    ':local',
    'ether1',
    '-',
    '>',
  ]) {
    assert.equal(isNotationToken(token), true, `expected notation: ${token}`);
  }
  for (const token of ['Windows', 'bridge', 'configuration', 'the', 'packets,']) {
    assert.equal(isNotationToken(token), false, `expected language: ${token}`);
  }
});

test('the reported notation blocks carry no natural-language word', () => {
  for (const block of [
    '- dst-port - src-port',
    'MIKROTIK-MIB MIB-2 HOST-RESOURCES-MIB',
    '- OFPC_FLOW_STATS\n- OFPC_TABLE_STATS\n- OFPAT_OUTPUT',
    '* input-last-notification\n* limit-exceeded',
    '- source.ip - source.port',
    '>      :local broker "tb"\n>      :local topic "v1/gateway/telemetry"',
    'BRIDGE-MIB',
  ]) {
    assert.equal(isNotationBlock(block), true, `expected notation: ${block}`);
    assert.equal(isTranslatableProse(block), false, `must not be queued as prose: ${block}`);
  }
  // One natural word beside a model designation is not prose either.
  assert.equal(isTranslatableProse('- **wAP ac**（RBwAPG-5HacD2HnD）'), false);
});

test('real prose is still prose', () => {
  for (const block of [
    'Enable the interface and add the address.',
    'Negative temperature:',
    '**Common server variables:**',
    'Windows configuration',
  ]) {
    assert.equal(isTranslatableProse(block), true, `expected prose: ${block}`);
  }
});

test('headings: one ordinary word is a heading, a CLI/model pair is not', () => {
  // Single-token headings are decided by verify's own rule, not by prose.
  assert.equal(isTranslatableProse('## History'), false);
  assert.equal(isTranslatableHeading('## History', {locale: 'zh-Hans'}), true);
  assert.equal(isTranslatableHeading('## Configuration', {locale: 'zh-Hans'}), true);
  assert.equal(isTranslatableProse('## Detect Internet'), true);
  assert.equal(isTranslatableProse('## LAG (Link Aggregation)'), true);
  assert.equal(isTranslatableProse('## BRIDGE-MIB'), false);
  // Product/CLI headings are exempt by the data policy, not by the prose rule.
  assert.equal(isTranslatableHeading('## CPE RouterMode', {locale: 'zh-Hans'}), false);
  assert.equal(isTranslatableHeading('## data del-rule', {locale: 'zh-Hans'}), false);
  assert.equal(isTranslatableHeading('## OpenFlow', {locale: 'zh-Hans'}), false);
  // An acronym/model heading is exempt by the data policy...
  assert.equal(isTranslatableHeading('## BRIDGE-MIB', {locale: 'zh-Hans'}), false);
});

test('a heading that mixes a technical token with a title word is language', () => {
  // The prose rule drops hyphenated/upper-case tokens as notation and needs two
  // natural words, so these were all `heading-exempt` (intentional English).
  for (const heading of [
    '## Configure PTP',
    '## Troubleshoot PTP',
    '## One-step and two-step',
    '## ACME client',
    '## Read-only properties',
    '## VLAN and VLANs',
  ]) {
    assert.equal(isTranslatableHeading(heading, {locale: 'zh-Hans'}), true, heading);
  }
  // Still notation: CLI paths, model lists and acronym-only titles.
  for (const heading of [
    '## BRIDGE-MIB',
    '## data del-rule',
    '## app/check-update',
    '## 88E6393X, 88E6191X, 88E6190',
    '## GSM / WCDMA / LTE',
  ]) {
    assert.equal(isTranslatableHeading(heading, {locale: 'zh-Hans'}), false, heading);
  }
  // Policy (glossary self-mapping / keep-English) keeps these English.
  assert.equal(isTranslatableHeading('## Precision Time Protocol', {locale: 'zh-Hans'}), false);
  assert.equal(isTranslatableHeading('## Container', {locale: 'zh-Hans'}), false);
});

test('a table header carrying Latin letters is translatable', () => {
  assert.equal(tableRowIsEnglish('| Profile | `profile=` | Use |', {header: true}), true);
  // A translated body with an English header still reports the header row.
  const profile = [
    '| Profile | `profile=` | Use |',
    '| :-- | :-- | :-- |',
    '| 默认 | `default` | 通用的时钟同步机制。 |',
    '| 802.1AS | `802.1as` | 以太网中的音视频与控制流量。 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(profile), [0]);
  // A parameter table is exempt as a whole (interval/technical-details tables).
  const parameter = [
    '| Interval | Value |',
    '| :-- | :-- |',
    '| `sync-interval` | -6 to 1 |',
    '| `announce-interval` | -6 to 1 |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(parameter), []);
});

test('a translated header keeps its acronyms and identifiers', () => {
  // Latin letters alone are not a translation debt: these headers are done,
  // and treating them as English kept whole tables pending forever.
  for (const header of [
    '| 型号 | PTP 端口 | 透明时钟 |',
    '| 型号 | vendor-id | device-id | 测试的 RouterOS 版本 | 备注 | 格式 |',
    '| CPU | DES 和 3DES |  |  |  | AES-CBC |  |  |  | AES-CTR |  |  |  | AES-GCM |  |  |  |',
    '| 交换芯片 | 端口交换 | 端口镜像 | TX 限制¹ | RX 限制¹ | 主机表 | VLAN 表² | 规则表 |',
  ]) {
    assert.equal(tableRowIsEnglish(header, {header: true}), false, header);
  }
  // A real English label is still reported.
  assert.equal(tableRowIsEnglish('| 功能 | HW Offload |', {header: true}), true);
  assert.equal(tableRowIsEnglish('| Property | Description |', {header: true}), true);
  // The mixed table keeps its English header pending, the translated one clears.
  const mixed = ['| 型号 | PTP 端口 | 透明时钟 |', '| :-- | :-- | :-- |', '| CCR2116 | 所有端口 | 否 |'].join('\n');
  assert.deepEqual(tableRowsUntranslated(mixed), []);
  const stillEnglish = ['| 功能 | HW Offload |', '| :-- | :--: |', '| STP/RSTP | ✓ |'].join('\n');
  assert.deepEqual(tableRowsUntranslated(stillEnglish), [0]);
  // A prose table is not exempt: the English header and the English body row
  // both stay pending.
  const proseTable = [
    '| Feature | Notes |',
    '| :-- | :-- |',
    '| STP/RSTP | Keeps the spanning tree running |',
  ].join('\n');
  assert.deepEqual(tableRowsUntranslated(proseTable), [0, 2]);
});

test('a header that already carries target text is judged by balance', () => {
  // A translated label may keep a technical term or unit in English; every
  // Latin word used to count, so these headers were retried forever.
  for (const header of [
    '| 功能 | 硬件卸载（HW Offload） |',
    '| Dante 优先级 | 用途 | DSCP 标签 | DSCP 值 |',
    '| 制造商数据 | Hex（十六进制） | 说明 |',
    '| 待机 | 2 · **容量 (Ah)** 小时，并保持启用状态 | 用于 UPS 应用场景的铅酸电池 |',
  ]) {
    assert.equal(tableRowIsEnglish(header, {header: true}), false, header);
  }
  // English that outweighs the translated text is still debt.
  assert.equal(
    tableRowIsEnglish('| 说明 | This is a long English explanation of the option |', {header: true}),
    true,
  );
});

test('a parameter table stays one after its description column is translated', () => {
  const table = [
    '| Property | Description |',
    '| :-- | :-- |',
    '| **channel** (*list*; Default: ) | 从 Channel 名称中获取的用户自定义列表 |',
    '| **comment** (*string*; Default: ) | 配置模板的简短描述 |',
  ].join('\n');
  assert.equal(isParameterTable(table), true);
  assert.deepEqual(tableRowsUntranslated(table), []);
  // An untranslated English description still rejects the exemption.
  const withEnglish = table.replace(
    '配置模板的简短描述',
    'A short description of the configuration template',
  );
  assert.equal(isParameterTable(withEnglish), false);
});

test('a heading that is only inline code is technical', () => {
  assert.equal(isTranslatableHeading('#### `VLAN Map`', {locale: 'zh-Hans'}), false);
  assert.equal(isTranslatableHeading('## `bridge` and `switch`', {locale: 'zh-Hans'}), true);
  // The product-link heading is declared English by the policy data.
  assert.equal(
    isTranslatableHeading('## [The Things Stack](/docs/internet-of-things/lora/user-guides/the-things-stack)', {
      locale: 'zh-Hans',
    }),
    false,
  );
});

test('a quoted RouterOS transcript is script, not prose', () => {
  assert.equal(isScriptLikeBlock('> :local broker "tb"\n> :local topic "t"'), true);
  assert.equal(isScriptLikeBlock(':local broker "name"'), true);
  assert.equal(isScriptLikeBlock('/iot/mqtt/publish broker=$broker'), true);
  assert.equal(isScriptLikeBlock('A paragraph quoting one command:\n> /interface print'), false);
  assert.equal(isTranslatableProse('> :local broker "tb"\n> :local topic "t"'), false);
});

test('notation echo is accepted as policy, prose echo is not', () => {
  assert.equal(isNotationEcho('BRIDGE-MIB', 'BRIDGE-MIB'), true);
  assert.equal(isNotationEcho('- dst-port\n- src-port', '- dst-port - src-port'), true);
  assert.equal(isNotationEcho('Enable the interface.', 'Enable the interface.'), false);
  assert.equal(isNotationEcho('BRIDGE-MIB', 'BRIDGE-MIB extra'), false);
  // A heading verify queues is language, not notation: its identity answer
  // must still be judged (and retried), never locked as policy English.
  assert.equal(isNotationOnly('### Configuration', {plannableHeading: true}), false);
  assert.equal(isNotationEcho('### Configuration', '### Configuration', {plannableHeading: true}), false);
  assert.equal(isNotationOnly('BRIDGE-MIB'), true);
  assert.equal(isNotationOnly('Enable the interface.'), false);
});

test('notation never triggers the identity retry (no second LLM call)', () => {
  // This predicate is the gate around the second `client.chat` call: false
  // means the batch pays for one answer only.
  assert.equal(needsIdentityRetry('BRIDGE-MIB', 'BRIDGE-MIB'), false);
  assert.equal(needsIdentityRetry('- OFPC_FLOW_STATS\n- OFPC_TABLE_STATS', '- OFPC_FLOW_STATS - OFPC_TABLE_STATS'), false);
  assert.equal(needsIdentityRetry('> :local broker "tb"', '> :local broker "tb"'), false);
  // Real prose is retried once.
  assert.equal(needsIdentityRetry('Enable the interface.', 'Enable the interface.'), true);
  // A queued single-token heading is language, so it is retried too.
  assert.equal(
    needsIdentityRetry('### Configuration', '### Configuration', {plannableHeading: true}),
    true,
  );
});

test('notation profile counts words and notation separately', () => {
  const profile = notationProfile('- dst-port - src-port');
  assert.deepEqual(profile.words, []);
  assert.ok(profile.notation >= 2);
  assert.deepEqual(naturalLanguageWords('**Common server variables:**'), [
    'common',
    'server',
    'variables',
  ]);
});

test('MDX module lines are notation, not prose', () => {
  // MDX evaluates `import`/`export` lines; they never render, so an identity
  // answer is the only correct answer and must not be retried as prose.
  const moduleLines = [
    "import CliCompare from '@site/src/components/CliCompare';",
    'export const Anchor = ({id}) => { useBrokenLinks().collectAnchor(id); return ; }',
    'export default function Widget() { return null; }',
  ];
  for (const line of moduleLines) {
    assert.equal(isTranslatableProse(line), false, line);
    assert.equal(isNotationOnly(line), true, line);
  }
  // An English sentence that merely starts with the same word is still prose.
  assert.equal(isTranslatableProse('Import the file from the server.'), true);
  assert.equal(isTranslatableProse('Export the configuration to a backup file.'), true);
});
