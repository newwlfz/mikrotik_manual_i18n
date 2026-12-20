/**
 * Regression tests for `config/force-translate.yml` and the planner.
 *
 * `verify` counts an English block in the overlay as debt whether or not the
 * planner thinks it is worth translating. A notation-shaped label such as
 * "Read-only values:" was skipped by `pendingSegments` and counted by
 * `verify`, so the release gate could never go green. The force list is the
 * operator override that makes the two agree by translating the block.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/force-translate.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {isTranslatableProse} from './blocks.mjs';
import {pendingSegments} from './units.mjs';

test('a forced label is planned even though it looks like notation', () => {
  const label = 'Read-only values:';
  // The heuristic still says notation: the override is the data, not a wider rule.
  assert.equal(isTranslatableProse(label), false);
  assert.ok(pendingSegments(label).blocks.includes(label));

  // An ordinary notation label stays out of the queue.
  assert.equal(isTranslatableProse('R2:'), false);
  assert.equal(pendingSegments('R2:').blocks.length, 0);
});

test('a forced block is still one unit among normal prose', () => {
  const body = 'Read-only values:\n\nThis paragraph explains the table in one sentence.';
  const planned = pendingSegments(body);
  assert.equal(planned.blocks.length, 2);
  assert.equal(planned.blocks[0], 'Read-only values:');
});
