/**
 * Unit tests for the deliberately-English block policy.
 *
 * The reported failure was that `config/english-only-blocks.yml` was dead: its
 * entries are single-line prefixes, while the blocks a page yields keep their
 * line breaks, so a raw `startsWith` never matched. These tests pin the two
 * halves of the fix:
 *
 *   - matching is whitespace-normalised (and supports `re:` patterns);
 *   - a block that already carries target text and only policy names is done,
 *     so the planner stops queueing it every batch.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/english-only.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';

import {matchesEnglishOnly} from './blocks.mjs';
import {
  englishOnlyEntries,
  isDeliberatelyEnglish,
  intentionalEnglishVerdict,
  pendingSegments,
  policyNames,
  residualEnglishIsPolicy,
} from './units.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = YAML.parse(
  fs.readFileSync(path.join(here, '../../../config/english-only-blocks.yml'), 'utf8'),
);
const prefixes = config.prefixes;

test('a multiline notation list matches its single-line configured prefix', () => {
  // The bug: the config says `- dst-port - src-port`, the page has one item per
  // line, and `String(block).startsWith(prefix)` compared the raw bytes.
  assert.equal(matchesEnglishOnly('- dst-port\n- src-port', ['- dst-port - src-port']), true);
  // Whitespace runs (indentation, CRLF, double spaces) are presentation.
  assert.equal(matchesEnglishOnly('  - dst-port\r\n\r\n  - src-port  ', ['- dst-port - src-port']), true);
  assert.equal(matchesEnglishOnly('- dst-port - src-port - other', ['- dst-port - src-port']), true);
});

test('the configured notation classes are matched', () => {
  // MIB name lists (SNMP and switch pages).
  assert.equal(matchesEnglishOnly('MIKROTIK-MIB MIB-2 HOST-RESOURCES-MIB', prefixes), true);
  assert.equal(matchesEnglishOnly('MIKROTIK-MIB\nMIB-2\nHOST-RESOURCES-MIB\nIF-MIB', prefixes), true);
  assert.equal(matchesEnglishOnly('BRIDGE-MIB', prefixes), true);
  // OpenFlow enum lists.
  assert.equal(matchesEnglishOnly('- OFPC_FLOW_STATS\n- OFPC_TABLE_STATS\n- OFPAT_OUTPUT', prefixes), true);
  // BGP session-clear flags.
  assert.equal(
    matchesEnglishOnly('* input-last-notification\n* limit-exceeded\n* stopped', prefixes),
    true,
  );
  // RouterOS script transcripts quoted as a blockquote.
  assert.equal(
    matchesEnglishOnly('>      :local broker "tb"\n>      :local topic "v1/gateway/telemetry"', prefixes),
    true,
  );
  assert.equal(matchesEnglishOnly(':local broker "name"\n:local topic "topic"', prefixes), true);
});

test('ordinary English prose never matches a notation prefix', () => {
  assert.equal(matchesEnglishOnly('Enable the interface and add the address.', prefixes), false);
  assert.equal(
    matchesEnglishOnly('BRIDGE-MIB reports a single bridge interface, and the scalars describe it.', prefixes),
    false,
  );
  assert.equal(matchesEnglishOnly('- hAP ac lite - CRS328-24P-4S+RM', prefixes), false);
});

test('a policy skip names the rule that decided it', () => {
  // The ledger key: verify must be able to say *why* a block is exempt.
  assert.deepEqual(intentionalEnglishVerdict('Board type:', {englishOnly: prefixes}), {
    intentional: true,
    rule: 'prefix',
    unidentified: false,
  });
  // A `re:` entry is a regex rule, not a prefix.
  assert.equal(intentionalEnglishVerdict('MIKROTIK-MIB', {englishOnly: prefixes}).rule, 'regex');
  assert.equal(
    intentionalEnglishVerdict('| *mode* | station |\n| :-- | :-- |\n| *band* | 2ghz-b/g/n |', {
      englishOnly: [{matcher: 'parameter-table'}],
    }).rule,
    'parameter-table',
  );
  assert.deepEqual(intentionalEnglishVerdict('Enable the interface.', {englishOnly: prefixes}), {
    intentional: false,
    rule: null,
    unidentified: false,
  });
});

test('regex entries are explicit and a broken pattern matches nothing', () => {
  assert.equal(matchesEnglishOnly('> :local x', [{regex: '^>\\s*:'}]), true);
  assert.equal(matchesEnglishOnly('plain text', [{regex: '^>\\s*:'}]), false);
  assert.equal(matchesEnglishOnly('anything', [{regex: '([', flags: 'u'}]), false);
  assert.equal(matchesEnglishOnly('anything', ['re:([', 're:^any']), true);
});

test('isDeliberatelyEnglish applies the same matcher to a multiline block', () => {
  assert.equal(
    isDeliberatelyEnglish('- dst-port\n- src-port', {englishOnly: prefixes}),
    true,
  );
  assert.equal(
    isDeliberatelyEnglish('Enable the interface and add the address.', {englishOnly: prefixes}),
    false,
  );
});

test('a block of target text plus policy names is not queued again', () => {
  // `（Windows）` is a Chinese wrapper (full-width punctuation) around a platform
  // name; `Windows（Windows）` is the shape that used to be sent every batch.
  assert.equal(residualEnglishIsPolicy('（Windows）', {locale: 'zh-Hans'}), true);
  assert.equal(residualEnglishIsPolicy('Windows（Windows）', {locale: 'zh-Hans'}), true);
  assert.equal(residualEnglishIsPolicy('使用 Windows 配置接口。', {locale: 'zh-Hans'}), true);
  // A real English word is not policy, even next to a product name.
  assert.equal(residualEnglishIsPolicy('使用 Windows 配置 interface。', {locale: 'zh-Hans'}), false);
  // No target text yet: the block is English or notation, judged elsewhere.
  assert.equal(residualEnglishIsPolicy('Windows', {locale: 'zh-Hans'}), false);

  assert.equal(pendingSegments(':::note\nWindows（Windows）\n:::', {locale: 'zh-Hans'}).blocks.length, 0);
  assert.equal(
    pendingSegments(':::note\nUse Windows to configure the device.\n:::', {locale: 'zh-Hans'}).blocks.length,
    1,
  );
  assert.equal(
    pendingSegments(':::note\n本设备支持 Windows。\n\nPlease read the manual before you configure the device.\n:::', {
      locale: 'zh-Hans',
    }).blocks.length,
    1,
  );
});

test('policy names are data: glossary products plus the configured platform words', () => {
  const names = policyNames('zh-Hans');
  assert.ok(names.includes('Windows'));
  assert.ok(names.includes('RouterOS'));
  // A generic heading word is not a product name and must not be skipped.
  assert.ok(!names.includes('Configuration'));
  assert.ok(englishOnlyEntries().length > 0);
});

test('named matchers cover a notation list: links, placeholders, commands, product names', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  assert.deepEqual(
    matchers.map((entry) => entry.matcher),
    ['notation-list', 'parameter-table', 'model-list'],
  );
  for (const block of [
    // DoH server lists: vendor names only.
    '- Cloudflare\n- Google\n- NextDNS\n- OpenDNS',
    '- Mullvad\n- Yandex\n- UncensoredDNS\n- Quad9',
    // Virtualisation platforms: link-only items plus product names.
    '- [VMware ESXi](/docs/x/esxi)\n- VMware Fusion\n- [Proxmox VE (KVM/QEMU)](/docs/x/proxmox)\n- [Hyper-V](/docs/x/hyperv)\n- [VirtualBox](/docs/x/virtualbox)\n- Xen Server',
    // RouterBOARD model list.
    '- wAP LTE Kit\n- SXT LTE\n- LtAP 4G kit\n- LtAP LTE kit\n- Chateau',
    // Disk placeholders and a command list, all inline code.
    '- `[slot]`\n- `[model]`\n- `[serial]`\n- `[fw-version]`',
    '- `:put`\n- `/ip route get`\n- `find gateway=1.1.1.1`',
    // One-line spelling of the same list (whitespace folding).
    '- Wireless Wire Dish',
  ]) {
    assert.equal(matchesEnglishOnly(block, matchers, {names}), true, `expected notation: ${block}`);
  }
});

test('a list of prose items is not a notation list', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  for (const block of [
    '- Enable the interface\n- Add the address',
    '- The router forwards packets\n- The bridge learns addresses',
    '- hAP ac lite\n- CRS328-24P-4S+RM',
  ]) {
    assert.equal(matchesEnglishOnly(block, matchers, {names}), false, `expected prose: ${block}`);
  }
});

test('a model list is notation, a prose list is not', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  const models = [
    '- RBcAP-2nD (cAP)',
    '- RB750Gr3 (hEX)',
    '- CCR1016-12G r2',
    '- L009UiGS-RM, L009UiGS-2HaxD-IN',
    '- C53UiG+5HPaxD2HPaxD (hAP ax³)',
  ].join('\n');
  assert.equal(matchesEnglishOnly(models, matchers, {names}), true);
  // An ordinary word outside the names rejects the list.
  assert.equal(matchesEnglishOnly('- RB5009 has eight ports', matchers, {names}), false);
  assert.equal(matchesEnglishOnly('- Windows is supported', matchers, {names}), false);
});

test('named matchers cover a parameter table but not a table with sentences', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  const parameterTable = [
    '|  |  |',
    '| :-- | :-- |',
    '| *mode* | station |',
    '| *band* | 2ghz-b/g/n |',
    '| *tx-chains* | 0;1 |',
    '| *installation* | outdoor |',
    '| *wpa2* | no |',
  ].join('\n');
  assert.equal(matchesEnglishOnly(parameterTable, matchers, {names}), true);
  // A table whose cells are commands/flags is notation too.
  assert.equal(
    matchesEnglishOnly(
      '| **station** | V | V | V |\n| :-- | :-- | :-- | :-- |\n| **station-wds** |  | V | V |',
      matchers,
      {names},
    ),
    true,
  );
  for (const block of [
    // Real sentences in a description column.
    '| Name | Description |\n| :-- | :-- |\n| foo | The interface is enabled by default. |',
    '| Parameter | Meaning |\n| :-- | :-- |\n| mode | Selects how the station joins the network |',
    // A table of plain English words with no notation at all.
    '| Name | Value |\n| :-- | :-- |\n| bridge | enabled |',
  ]) {
    assert.equal(matchesEnglishOnly(block, matchers, {names}), false, `expected prose: ${block}`);
  }
});

test('an HTML-rich prose table is not a parameter table', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  // The Marvell Prestera "Features" table: every description cell is HTML
  // (`<ul>`, `<li>`, `<br/>`, `<a href>`), which used to make the whole cell one
  // notation token, so the table counted as 91% notation and the planner
  // skipped it as deliberately English.
  const marvellFeatures = [
    '| Features | Description |',
    '| :-- | :-- |',
    '| **Forwarding** | <ul class="bullets"><li>Configurable ports for switching or routing</li><li>Jumbo frame support</li></ul> |',
    '| **Routing** | <ul><li>Layer 3 Hardware Offloading:<ul><li>IPv4, IPv6 Unicast Routing</li><li>ECMP</li></ul></li></ul><br/><strong>Important:</strong> 1. Applies only to <a href="/docs/x">certain switch models</a><br/> |',
    '| **Spanning Tree Protocol** | <ul class="bullets"><li>STP</li><li>RSTP</li><li>MSTP</li><li>Edge port, BPDU Guard, Root Guard</li></ul> |',
  ].join('\n');
  assert.equal(matchesEnglishOnly(marvellFeatures, matchers, {names}), false);

  // Markup around short labels is still notation: a table of `<code>` values is
  // a parameter table, not prose.
  const htmlOnly = [
    '| *mode* | <code>station</code> |',
    '| :-- | :-- |',
    '| *band* | <code>2ghz-b/g/n</code> |',
    '| *status* | <code>enabled</code> |',
  ].join('\n');
  assert.equal(matchesEnglishOnly(htmlOnly, matchers, {names}), true);
});

test('HTML markup does not hide prose in a list item either', () => {
  const names = policyNames('zh-Hans');
  const matchers = config.prefixes.filter((entry) => typeof entry === 'object' && entry.matcher);
  assert.equal(
    matchesEnglishOnly('- <code>STP</code>\n- <code>RSTP</code>', matchers, {names}),
    true,
  );
  assert.equal(
    matchesEnglishOnly('- <span>Enable the interface</span>\n- <span>Add the address</span>', matchers, {names}),
    false,
  );
});

test('a mixed admonition with terminology left is not queued', () => {
  // The overlay is already translated; the remaining English are terms and
  // config values that the model cannot improve (it answered with the input
  // on every batch: `model-kept-english-after-retry`).
  const mixed = [
    ':::warning',
    '从 v5.0beta2 开始，SSTP 无需证书即可运行，并可使用任何可用的认证类型。此功能仅在两台 MikroTik 路由器之间有效，因为该功能不符合 Microsoft 标准。否则，要建立安全隧道，应使用 **mschap** 认证以及来自同一证书链的客户端/服务器证书。',
    '',
    '**警告：** 从 7.15beta10 版本开始，已添加 TLS SNI 支持；如果勾选“Add SNI”复选框或在 CLI 中设置，该扩展将添加到 client hello 数据包中：',
    '',
    '`/interface/sstp-client/set` add-sni=yes',
    ':::',
  ].join('\n');
  assert.equal(pendingSegments(mixed, {locale: 'zh-Hans'}).blocks.length, 0);
  const configWarning = [
    ':::info',
    '',
    '### CPE RouterMode',
    '',
    '\\* 无线接口连接至提供商网络（WAN）',
    '',
    '此处指的是 LTE 接口，而非无线接口。',
    '',
    '\\* WAN 端口受防火墙保护并已启用 DHCP Client）',
    '',
    '- ip4 firewall: enabled;',
    '- NAT: enabled;',
    '',
    '### 登录 {#login-7}',
    '',
    '- 受密码保护的 admin 用户',
    ':::',
  ].join('\n');
  assert.equal(pendingSegments(configWarning, {locale: 'zh-Hans'}).blocks.length, 0);
  // A real English sentence next to the Chinese is still a unit.
  const sentence = ':::note\n本设备支持 Windows。\n\nPlease read the manual before you configure the device.\n:::';
  assert.equal(pendingSegments(sentence, {locale: 'zh-Hans'}).blocks.length, 1);
  // Identifiers do not hide an English instruction: three ordinary words in an
  // English-only paragraph are a sentence even when they are not consecutive.
  const instruction = ':::note\n本设备支持 Windows。\n\nAdd VLAN-10 to bridge1\n:::';
  assert.equal(pendingSegments(instruction, {locale: 'zh-Hans'}).blocks.length, 1);
});
