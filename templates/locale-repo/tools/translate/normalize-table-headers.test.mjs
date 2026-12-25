/**
 * Unit tests for the table-header normalizer.
 *
 * The observed failure: a table whose body is already Chinese keeps an
 * English label row, the model answers the header with its input, and the
 * table stays pending or quarantined. These tests pin the rules that keep the
 * pass safe: only configured whole cells / attribute values, the pipe-table
 * body check, and never inside a fence. The CLI Reference MDX argument tables
 * are structural component labels, so their `<ArgTable>` attribute header is
 * localized even when the parameter rows are mostly identifiers.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/normalize-table-headers.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  carriesTargetText,
  loadCliTableHeaders,
  loadTableHeaders,
  normalizeTableHeaders,
  rewriteArgTableHeader,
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

// --- CLI Reference MDX argument tables ---------------------------------------
//
// The CLI pages are generated MDX: the header is the attribute row of an
// `<ArgTable>` element. The planner classifies that line as component
// structure, so nothing in the batch chain rewrote it and every translated
// CLI page kept English headers (`Flag | Name | Description`). These cases pin
// the rules the pipe tables follow: only configured whole values and never
// inside a fence. Unlike a pipe table, the ArgTable header is structural UI
// copy in a locale overlay, so the body-translated check does not apply.

const CLI_LABELS = new Map([
  ['argument', '参数'],
  ['type', '类型'],
  ['description', '描述'],
  ['flag', '标志'],
  ['name', '名称'],
  ['read-only argument', '只读参数'],
]);

test('a translated ArgTable body gets its configured header labels', () => {
  const markdown = [
    '<ArgTable c1="Flag" c2="Name" c3="Description">',
    '<ArgTableRow arg="I" typ="inactive">非活动；`about` 属性会说明原因。</ArgTableRow>',
    '<ArgTableRow arg="X" typ="disabled">disabled</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: CLI_LABELS});
  assert.equal(result.changed, true);
  assert.equal(result.replacements, 3);
  assert.ok(result.text.startsWith('<ArgTable c1="标志" c2="名称" c3="描述">'));
  // The body rows are untouched.
  assert.ok(result.text.includes('<ArgTableRow arg="I" typ="inactive">非活动'));
});

test('an ArgTable parameter table localizes structural headers even when rows are mostly identifiers', () => {
  const markdown = [
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="mode" typ="enum">managed</ArgTableRow>',
    '<ArgTableRow arg="flag" typ="enum">yes/no</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: CLI_LABELS});
  assert.equal(result.changed, true);
  assert.equal(result.replacements, 3);
  assert.ok(result.text.startsWith('<ArgTable c1="参数" c2="类型" c3="描述">'));
});

test('only a whole plain attribute value is rewritten', () => {
  const row = '<ArgTable c1="Read-only Argument" c2="Type" c3="**Description**" c1x="Argument">';
  const result = rewriteArgTableHeader(row, CLI_LABELS);
  assert.equal(result.replacements, 2);
  assert.equal(result.line, '<ArgTable c1="只读参数" c2="类型" c3="**Description**" c1x="Argument">');
});

test('an ArgTable inside a fence is not touched', () => {
  const markdown = [
    '```md',
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="disk" typ="file">用于应用数据的磁盘。</ArgTableRow>',
    '</ArgTable>',
    '```',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: CLI_LABELS});
  assert.equal(result.changed, false);
});

test('the ArgTable pass is idempotent', () => {
  const markdown = [
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="disk" typ="file">用于应用数据的磁盘。</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const once = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: CLI_LABELS});
  const twice = normalizeTableHeaders(once.text, {locale: 'zh-Hans', labels: CLI_LABELS});
  assert.equal(twice.changed, false);
  assert.equal(twice.text, once.text);
});

test('the shared config carries the reviewed CLI header labels', () => {
  // The locale scaffold carries the reviewed wording under its `{{LOCALE}}`
  // placeholder row (a fresh repository substitutes its own locale there);
  // the hub config carries the same wording in its flat `headers` map. Both
  // are valid states the loader must survive; this checkout is the scaffold.
  const labels = loadCliTableHeaders().get('{{LOCALE}}');
  assert.ok(labels);
  assert.equal(labels.get('argument'), '参数');
  assert.equal(labels.get('flag'), '标志');
});

test('a table after a fenced example is still normalized (the closing fence must close)', () => {
  // The second loop used to `continue` while `inFence` was true, so the first
  // opening fence never closed and every later table was skipped. A translated
  // table after one fenced example must still get its header rewritten.
  const markdown = [
    '```md',
    '| Property | Description |',
    '| :-- | :-- |',
    '| a | 已翻译。 |',
    '```',
    '',
    '<ArgTable c1="Flag" c2="Name" c3="Description">',
    '<ArgTableRow arg="I" typ="inactive">非活动。</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  const result = normalizeTableHeaders(markdown, {locale: 'zh-Hans', labels: CLI_LABELS});
  assert.equal(result.changed, true);
  assert.ok(
    result.text.includes('<ArgTable c1="标志" c2="名称" c3="描述">'),
    result.text,
  );
});
