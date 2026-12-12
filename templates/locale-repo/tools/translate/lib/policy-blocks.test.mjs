/**
 * Unit tests for the bilingual-policy gate and the block shapes it protects.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/policy-blocks.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {splitBlockSpans} from './blocks.mjs';
import {
  assessPolicyBlock,
  loadPolicyBlocks,
  matchPolicyBlock,
  policySatisfiedBlock,
  resetPolicyBlocksCache,
} from './policy-blocks.mjs';
import {headingTranslationVerdict} from './verify.mjs';

const SOURCE =
  ':::warning\n' +
  'This MikroTik device meets the Maximum TX power limits per ETSI regulations. ' +
  'For more information see the Declaration of Conformity above.\n' +
  ':::\n';
const BILINGUAL =
  ':::warning\n' +
  '本 MikroTik 设备符合 ETSI 法规规定的最大发射功率限值。更多信息请参阅上方的符合性声明。\n' +
  'This MikroTik device meets the Maximum TX power limits per ETSI regulations. ' +
  'For more information see the Declaration of Conformity above.\n' +
  ':::\n';

function fixturePolicy() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'policy-blocks-'));
  const file = path.join(root, 'policy-blocks.yml');
  fs.writeFileSync(
    file,
    'schema: 1\n' +
      'blocks:\n' +
      '  - id: demo-legal\n' +
      '    match:\n' +
      '      containsAll: [ETSI]\n' +
      '      containsAny: [MikroTik]\n' +
      '    require:\n' +
      '      targetScript: true\n' +
      '      preservesSource: true\n',
  );
  resetPolicyBlocksCache();
  const policy = loadPolicyBlocks({file, reload: true});
  return {policy, cleanup: () => resetPolicyBlocksCache()};
}

test('accepts a bilingual answer that keeps the legal original', () => {
  const {policy, cleanup} = fixturePolicy();
  try {
    const entry = matchPolicyBlock(SOURCE, {policy});
    assert.equal(entry?.id, 'demo-legal');
    const verdict = assessPolicyBlock(entry, {source: SOURCE, output: BILINGUAL, locale: 'zh-Hans'});
    assert.equal(verdict.ok, true, JSON.stringify(verdict.metrics));
    assert.ok(verdict.metrics.run >= verdict.metrics.required);
  } finally {
    cleanup();
  }
});

test('rejects a matching block when no target-language text was added', () => {
  const {policy, cleanup} = fixturePolicy();
  try {
    const entry = matchPolicyBlock(SOURCE, {policy});
    const verdict = assessPolicyBlock(entry, {source: SOURCE, output: SOURCE, locale: 'zh-Hans'});
    assert.equal(verdict.ok, false);
    assert.equal(verdict.reason, 'not_translated');
    assert.equal(verdict.metrics.output_script_chars, 0);
  } finally {
    cleanup();
  }
});

test('rejects a translation that dropped the original legal wording', () => {
  const {policy, cleanup} = fixturePolicy();
  try {
    const entry = matchPolicyBlock(SOURCE, {policy});
    const verdict = assessPolicyBlock(entry, {
      source: SOURCE,
      output: ':::warning\n本 MikroTik 设备符合相关法规。\n:::\n',
      locale: 'zh-Hans',
    });
    assert.equal(verdict.ok, false);
    assert.equal(verdict.reason, 'not_translated');
    assert.ok(verdict.metrics.run < verdict.metrics.required);
  } finally {
    cleanup();
  }
});

test('does not match an ordinary block', () => {
  const {policy, cleanup} = fixturePolicy();
  try {
    assert.equal(matchPolicyBlock('The bridge forwards packets.', {policy}), null);
  } finally {
    cleanup();
  }
});

test('a bilingual overlay clears pending, an untouched source does not', () => {
  const {policy, cleanup} = fixturePolicy();
  try {
    assert.equal(policySatisfiedBlock(BILINGUAL, {sourceBlocks: [SOURCE], policy}), true);
    assert.equal(policySatisfiedBlock(SOURCE, {sourceBlocks: [SOURCE], policy}), false);
  } finally {
    cleanup();
  }
});

test('an ArgTableRow with a blank line stays one complete block', () => {
  const table =
    '<ArgTable c1="Argument" c2="Type" c3="Description">\n' +
    '<ArgTableRow arg="x" typ="num" unset="1">\n' +
    'First paragraph of the description.\n\n' +
    'Second paragraph of the description.\n' +
    '</ArgTableRow>\n' +
    '<ArgTableRow arg="y" typ="bool" />\n' +
    '</ArgTable>';
  const spans = splitBlockSpans(table);
  const rows = spans.filter((span) => span.text.startsWith('<ArgTableRow'));
  assert.equal(rows.length, 2);
  assert.ok(rows[0].text.includes('First paragraph'));
  assert.ok(rows[0].text.includes('Second paragraph'));
  assert.equal(
    spans.some((span) => span.text.startsWith('Second paragraph')),
    false,
  );
});

test('data del-rule is a technical heading, like data poll-cfg', () => {
  assert.equal(headingTranslationVerdict('data del-rule'), false);
  assert.equal(headingTranslationVerdict('data poll-cfg'), false);
});
