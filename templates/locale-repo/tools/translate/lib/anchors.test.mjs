/**
 * Pairing tests for translated heading anchors.
 *
 * Anchors are paired positionally between an English source and its translated
 * overlay. An overlay that gains a heading used to shift every later pairing by
 * one and report correct anchors as mismatches. These tests pin that an extra
 * heading is skipped while a genuinely stale id is still reported and repaired.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/anchors.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {addHeadingAnchors, anchorMismatches} from './anchors.mjs';

test('an extra translated heading does not shift the anchors after it', () => {
  const source = '## First\n\n## Second\n\n## Third\n';
  const target =
    '## 第一 {#first}\n\n## 额外说明\n\n## 第二 {#second}\n\n## 第三 {#third}\n';
  assert.deepEqual(anchorMismatches(target, source), []);
});

test('a stale id is still reported and corrected', () => {
  const source = '## First\n\n## Second\n';
  const target = '## 第一 {#first}\n\n## 第二 {#wrong}\n';
  const mismatches = anchorMismatches(target, source);
  assert.equal(mismatches.length, 1);
  assert.equal(mismatches[0].expected, 'second');
  const repaired = addHeadingAnchors(target, source);
  assert.equal(repaired.corrected, 1);
  assert.match(repaired.body, /## 第二 \{#second\}/);
});

test('an explicit id is paired even when the level differs', () => {
  const source = '### Example\n\n## Next\n';
  const target = '#### 示例 {#example}\n\n## 下一节 {#next}\n';
  assert.deepEqual(anchorMismatches(target, source), []);
});
