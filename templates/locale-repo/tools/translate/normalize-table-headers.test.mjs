/**
 * Unit tests for the Markdown table-header normalizer.
 *
 * The observed failure: a table whose body is already Chinese keeps an
 * English label row, the model answers the header with its input, and the
 * table stays pending or quarantined. These tests pin the three rules that
 * keep the pass safe: only configured whole cells, only when the body is
 * translated, and never inside a fence.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/normalize-table-headers.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  carriesTargetText,
  loadTableHeaders,
  normalizeTableHeaders,
  rewriteHeaderRow,
} from './normalize-table-headers.mjs';

const LABELS = new Map([
  ['profile', '配置文件'],
  ['use', '用途'],
  ['property', '属性'],
  ['description', '描述'],
]);

test('a translated table body gets its configured header labels', () => {
  const markdown = [
    '| Profile | `profile=` | Use |',
    '| :-- | :-- | :-- |',
    '| Default | `default` | 通用 IEEE 1588 同步。 |',
    '| 802.1AS | `802.1as` | 以太网时间敏感流量。 |',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: LABELS});
  assert.equal(result.changed, true);
  assert.equal(result.replacements, 2);
  assert.ok(result.text.startsWith('| 配置文件 | `profile=` | 用途 |'));
  // The body is untouched.
  assert.ok(result.text.includes('| 802.1AS | `802.1as` | 以太网时间敏感流量。 |'));
});

test('an all-English parameter table keeps its English header', () => {
  const markdown = [
    '| Property | Description |',
    '| :-- | :-- |',
    '| **channel** (*list*; Default: ) | The channel list. |',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: LABELS});
  assert.equal(result.changed, false);
  assert.equal(result.text, markdown);
});

test('only a whole plain cell is rewritten', () => {
  const row = '| **Property** | Property (see below) | Property |';
  const result = rewriteHeaderRow(row, LABELS);
  assert.equal(result.replacements, 1);
  assert.equal(result.line, '| **Property** | Property (see below) | 属性 |');
});

test('a table inside a fence is not touched', () => {
  const markdown = [
    '```md',
    '| Property | Description |',
    '| :-- | :-- |',
    '| a | 已翻译的说明 |',
    '```',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: LABELS});
  assert.equal(result.changed, false);
});

test('the pass is idempotent', () => {
  const markdown = [
    '| Property | Description |',
    '| :-- | :-- |',
    '| **channel** | 信道列表。 |',
  ].join('\n');
  const once = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: LABELS});
  const twice = normalizeTableHeaders(once.text, {locale: 'zh-Hans', labels: LABELS});
  assert.equal(twice.changed, false);
  assert.equal(twice.text, once.text);
});

test('a locale without a label map is a no-op', () => {
  const markdown = ['| Property | Description |', '| :-- | :-- |', '| a | 说明 |'].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hant', labels: new Map()});
  assert.equal(result.changed, false);
});

test('target text detection is script aware', () => {
  assert.equal(carriesTargetText('通用 IEEE 1588 同步。', 'zh-Hans'), true);
  assert.equal(carriesTargetText('The channel list.', 'zh-Hans'), false);
});

test('the shared config carries the reviewed zh-Hans labels', () => {
  const labels = loadTableHeaders().get('zh-Hans');
  assert.ok(labels);
  assert.equal(labels.get('profile'), '配置文件');
  assert.equal(labels.get('use'), '用途');
});
