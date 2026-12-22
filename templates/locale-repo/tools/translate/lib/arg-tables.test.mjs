/**
 * Unit tests for the CLI Reference argument-table prose.
 *
 * The reported failure: a CLI reference page was `full` and `translate verify`
 * reported nothing, while every `<ArgTableRow>` description was still English.
 * The table is JSX, so the block-level prose test saw structure; the row text
 * was never a unit and no gate counted it.
 *
 * These tests pin the two halves of the fix:
 *
 *   - the row description (and nothing else) is cut out as a plan unit, so a
 *     description sentence reaches the translator;
 *   - a parameter row (`managed`, `yes/no`, `BGP VPLS`) stays deliberately
 *     English and the table tags never become units.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/arg-tables.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  hasProse,
  parseTables,
  tableCellTextSpans,
  tableRowsWithEnglishProse,
} from './arg-tables.mjs';
import {pendingSegments} from './units.mjs';

const TABLE = [
  '<ArgTable c1="Argument" c2="Type" c3="Description">',
  '<ArgTableRow arg="disk" typ="enum (none)">Disk used for app images, data, and downloads. Default: none.</ArgTableRow>',
  '<ArgTableRow arg="show-in-webfig" typ="bool">Whether WebFig shows links on the login page.</ArgTableRow>',
  '</ArgTable>',
].join('\n');

test('an argument-table description is English prose', () => {
  const rows = tableRowsWithEnglishProse(TABLE);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].text.startsWith('Disk used'), true);
});

test('a parameter-only table is deliberately English', () => {
  const table = [
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="mode" typ="enum">managed</ArgTableRow>',
    '<ArgTableRow arg="flag" typ="enum">yes/no</ArgTableRow>',
    '<ArgTableRow arg="proto" typ="string">BGP VPLS</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  assert.deepEqual(tableRowsWithEnglishProse(table), []);
});

test('a row that already carries Chinese is not reported again', () => {
  const table = [
    '<ArgTable c1="参数" c2="类型" c3="描述">',
    '<ArgTableRow arg="disk" typ="enum (none)">用于应用镜像、数据和下载的磁盘。默认值：none。</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  assert.deepEqual(tableRowsWithEnglishProse(table), []);
});

test('cell spans cover exactly the row text, so a join is byte-identical', () => {
  const spans = tableCellTextSpans(TABLE);
  const table = parseTables(TABLE)[0];
  assert.equal(spans.length, table.rows.length);
  let cursor = 0;
  const pieces = [];
  for (const span of spans) {
    pieces.push(TABLE.slice(cursor, span.start));
    pieces.push(TABLE.slice(span.start, span.end));
    cursor = span.end;
  }
  pieces.push(TABLE.slice(cursor));
  assert.equal(pieces.join(''), TABLE);
  // The opening tag with its attributes stays outside every span.
  for (const span of spans) {
    assert.equal(/^</.test(TABLE.slice(span.start, span.end)), false);
  }
});

test('a standalone HTML table exposes its cell text', () => {
  const html = '<table><tr><td>Enable port forwarding</td><td>yes</td></tr></table>';
  const spans = tableCellTextSpans(html);
  assert.deepEqual(
    spans.map((span) => html.slice(span.start, span.end)),
    ['Enable port forwarding', 'yes'],
  );
});

test('the planner queues a description row but not a parameter row', () => {
  const planned = pendingSegments(TABLE);
  assert.deepEqual(planned.blocks, [
    'Disk used for app images, data, and downloads. Default: none.',
    'Whether WebFig shows links on the login page.',
  ]);

  const parameterOnly = [
    '<ArgTable c1="Argument" c2="Type" c3="Description">',
    '<ArgTableRow arg="mode" typ="enum">managed</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  assert.deepEqual(pendingSegments(parameterOnly).blocks, []);
});

test('a mixed table keeps its translated rows out of the queue', () => {
  const mixed = [
    '<ArgTable c1="参数" c2="类型" c3="描述">',
    '<ArgTableRow arg="disk" typ="file">用于应用数据的磁盘。</ArgTableRow>',
    '<ArgTableRow arg="router-ip" typ="ipAddr">IP address at which clients reach the router.</ArgTableRow>',
    '</ArgTable>',
  ].join('\n');
  assert.deepEqual(pendingSegments(mixed).blocks, [
    'IP address at which clients reach the router.',
  ]);
});

test('hasProse keeps identifiers and names English', () => {
  assert.equal(hasProse('yes/no'), false);
  assert.equal(hasProse('BGP VPLS'), false);
  assert.equal(hasProse('managed'), false);
  assert.equal(hasProse('The port VLAN id.'), true);
});
