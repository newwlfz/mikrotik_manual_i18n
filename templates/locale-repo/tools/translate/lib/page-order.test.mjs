/**
 * Cost-aware planning order tests.
 *
 * Two properties matter: cheap pages first (so a batch finishes many pages
 * before the budget runs out) and failing pages last (they are the ones that
 * waste the budget), with a deterministic tie-break.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/page-order.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {failureCountFor, orderPagesForBatch, pageCost} from './page-order.mjs';

const page = (rel, blocks, extra = {}) => ({
  rel,
  blocks: Array.from({length: blocks}, (_, index) => `block ${index}`),
  needsTitle: false,
  needsLabel: false,
  needsDescription: false,
  ...extra,
});

test('cheapest page first, largest last, regardless of input order', () => {
  const items = [page('c.md', 9), page('a.md', 1), page('b.md', 4)];
  assert.deepEqual(
    orderPagesForBatch(items).map((item) => item.rel),
    ['a.md', 'b.md', 'c.md'],
  );
  // Front-matter units count as cost: a page with one block and a title costs 2.
  assert.equal(pageCost(page('x.md', 1, {needsTitle: true})), 2);
});

test('previously failing pages go last even when they are cheap', () => {
  const items = [page('broken.md', 1), page('big.md', 20), page('small.md', 1)];
  const failures = {'docs/broken.md': 3};
  assert.deepEqual(
    orderPagesForBatch(items, {
      failureCount: (item) => failures[`docs/${item.rel}`] || 0,
    }).map((item) => item.rel),
    ['small.md', 'big.md', 'broken.md'],
  );
  // More failures sort later than fewer.
  const ordered = orderPagesForBatch([page('a.md', 1), page('b.md', 1)], {
    failureCount: (item) => (item.rel === 'a.md' ? 1 : 5),
  });
  assert.deepEqual(ordered.map((item) => item.rel), ['a.md', 'b.md']);
});

test('the order is deterministic for equal costs', () => {
  const items = [page('z.md', 2), page('a.md', 2), page('m.md', 2)];
  assert.deepEqual(
    orderPagesForBatch(items).map((item) => item.rel),
    ['a.md', 'm.md', 'z.md'],
  );
});

test('failureCountFor reads the quarantine ledger by page key', () => {
  const quarantine = {
    entries: {
      'docs/a.md:deadbeef': {failures: 2},
      'docs/a.md:cafebabe': {failures: 4},
      'docs/b.md:deadbeef': {failures: 1},
      'docs/ab.md:deadbeef': {failures: 9},
    },
  };
  assert.equal(failureCountFor(quarantine, 'docs/a.md'), 4);
  assert.equal(failureCountFor(quarantine, 'docs/b.md'), 1);
  // A prefix match must end at the key separator: `docs/ab.md` is another page.
  assert.equal(failureCountFor(quarantine, 'docs/a.md'), 4);
  assert.equal(failureCountFor({entries: {}}, 'docs/a.md'), 0);
  assert.equal(failureCountFor(null, 'docs/a.md'), 0);
});
