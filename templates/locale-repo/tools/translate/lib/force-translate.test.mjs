/**
 * Regression tests for the lead-in label rule and `config/force-translate.yml`.
 *
 * `verify` counts an English block in the overlay as debt whether or not the
 * planner thinks it is worth translating. A notation-shaped label such as
 * "Read-only values:" used to be skipped by `pendingSegments` and counted by
 * `verify`, so the release gate could never go green; the force list was the
 * operator override. The rule is now generic (one natural word + a notation
 * token + a trailing sentence mark), so the override list is empty.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/force-translate.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {isTranslatableProse} from './blocks.mjs';
import {pendingSegments} from './units.mjs';

test('a lead-in label is planned without a force entry', () => {
  const label = 'Read-only values:';
  assert.equal(isTranslatableProse(label), true);
  assert.ok(pendingSegments(label).blocks.includes(label));

  // An ordinary notation label stays out of the queue.
  assert.equal(isTranslatableProse('R2:'), false);
  assert.equal(pendingSegments('R2:').blocks.length, 0);
});

test('the rule stays narrow: fragments and other scripts are not labels', () => {
  // A bare fragment between two code blocks has no notation token.
  assert.equal(isTranslatableProse('to:'), false);
  // A line of Cyrillic legal text with one Latin vendor name is not English.
  assert.equal(isTranslatableProse('Производитель: Mikrotikls SIA, Рига, Латвия.'), false);
  // A one-word label that carries notation is prose (`On SW1:`).
  assert.equal(isTranslatableProse('On SW1:'), true);
});

test('a lead-in label is still one unit among normal prose', () => {
  const body = 'Read-only values:\n\nThis paragraph explains the table in one sentence.';
  const planned = pendingSegments(body);
  assert.equal(planned.blocks.length, 2);
  assert.equal(planned.blocks[0], 'Read-only values:');
});
