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
