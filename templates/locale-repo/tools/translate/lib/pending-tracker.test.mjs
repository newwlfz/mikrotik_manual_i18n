/**
 * Incremental pending tests.
 *
 * The property that matters is equality: after any sequence of page deltas the
 * tracked pending must equal a full recount, page list included (order aside,
 * which is documented as non-authoritative). The fallback path must produce the
 * same authoritative value when a page cannot be re-planned.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/pending-tracker.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPageDelta,
  createPendingTracker,
  pendingEntryFromItems,
  pendingEntryOf,
  pendingSnapshot,
  recountPending,
} from './pending-tracker.mjs';

const zero = () => ({blocks: 0, title: 0, label: 0, description: 0});

/** Build the object `countPending` returns from a page map. */
function fullCount(pages) {
  const bySection = {};
  const pageList = [];
  const totals = {blocks: 0, titles: 0, labels: 0, descriptions: 0, pages: 0};
  for (const [rel, entry] of [...pages].sort(([a], [b]) => a.localeCompare(b))) {
    const section = rel.split('/')[0];
    const stat = bySection[section] || {blocks: 0, titles: 0, sidebar_labels: 0, descriptions: 0};
    stat.blocks += entry.blocks;
    stat.titles += entry.title;
    stat.sidebar_labels += entry.label;
    stat.descriptions += entry.description;
    if (entry.blocks || entry.title || entry.label || entry.description) {
      bySection[section] = stat;
      pageList.push({
        section,
        path: rel,
        blocks: entry.blocks,
        title: Boolean(entry.title),
        sidebar_label: Boolean(entry.label),
        description: Boolean(entry.description),
      });
      totals.pages += 1;
    }
    totals.blocks += entry.blocks;
    totals.titles += entry.title;
    totals.labels += entry.label;
    totals.descriptions += entry.description;
  }
  return {
    blocks: totals.blocks,
    titles: totals.titles,
    labels: totals.labels,
    descriptions: totals.descriptions,
    pages: totals.pages,
    units: totals.blocks + totals.titles + totals.labels + totals.descriptions,
    bySection,
    pageList,
    pageListTruncated: false,
  };
}

function sortedPages(pending) {
  return [...pending.pageList].sort((a, b) => `${a.section}/${a.path}`.localeCompare(`${b.section}/${b.path}`));
}

function assertSamePending(actual, expected, message) {
  assert.equal(actual.blocks, expected.blocks, `${message}: blocks`);
  assert.equal(actual.titles, expected.titles, `${message}: titles`);
  assert.equal(actual.labels, expected.labels, `${message}: labels`);
  assert.equal(actual.descriptions, expected.descriptions, `${message}: descriptions`);
  assert.equal(actual.pages, expected.pages, `${message}: pages`);
  assert.equal(actual.units, expected.units, `${message}: units`);
  assert.deepEqual(actual.bySection, expected.bySection, `${message}: bySection`);
  assert.deepEqual(sortedPages(actual), sortedPages(expected), `${message}: pageList`);
}

test('N page deltas equal a full recount at every step', () => {
  // Two sections, mixed page shapes; each step translates part of one page.
  const pages = new Map([
    ['docs/a.md', {blocks: 3, title: 1, label: 0, description: 1}],
    ['docs/b.md', {blocks: 1, title: 0, label: 0, description: 0}],
    ['docs/c.md', {blocks: 5, title: 0, label: 1, description: 0}],
    ['hardware/d.md', {blocks: 2, title: 1, label: 0, description: 0}],
  ]);
  const tracker = createPendingTracker(fullCount(pages));
  const steps = [
    ['docs/a.md', {blocks: 1, title: 1, label: 0, description: 0}],
    ['docs/a.md', zero()],
    ['docs/b.md', zero()],
    ['docs/c.md', {blocks: 2, title: 0, label: 1, description: 0}],
    ['hardware/d.md', {blocks: 2, title: 1, label: 0, description: 0}],
  ];
  for (const [rel, after] of steps) {
    const before = {...pages.get(rel)};
    pages.set(rel, after);
    const result = applyPageDelta(tracker, {
      section: rel.split('/')[0],
      rel,
      before,
      after,
      fullRecount: () => assert.fail('a computable delta must not recount'),
    });
    assert.equal(result.mode, 'incremental');
    assertSamePending(result.pending, fullCount(pages), `after ${rel}`);
  }
  assert.equal(tracker.incremental, steps.length);
  assert.equal(tracker.fallbacks, 0);
});

test('an unreliable page falls back to the full recount', () => {
  const pages = new Map([['docs/a.md', {blocks: 2, title: 0, label: 0, description: 0}]]);
  const tracker = createPendingTracker(fullCount(pages));
  // The page was written but cannot be re-planned: the tracker must ask for the
  // authoritative count instead of guessing the delta.
  pages.set('docs/a.md', {blocks: 1, title: 0, label: 0, description: 0});
  let recounts = 0;
  const result = applyPageDelta(tracker, {
    section: 'docs',
    rel: 'docs/a.md',
    before: {blocks: 2, title: 0, label: 0, description: 0},
    after: null,
    fullRecount: () => {
      recounts += 1;
      return fullCount(pages);
    },
  });
  assert.equal(result.mode, 'recount');
  assert.equal(recounts, 1);
  assert.equal(tracker.fallbacks, 1);
  assert.equal(tracker.lastFallback, 'docs/a.md');
  assertSamePending(result.pending, fullCount(pages), 'fallback');
});

test('the final full recount is the authoritative value', () => {
  const pages = new Map([['docs/a.md', {blocks: 2, title: 0, label: 0, description: 0}]]);
  const tracker = createPendingTracker(fullCount(pages));
  applyPageDelta(tracker, {
    section: 'docs',
    rel: 'docs/a.md',
    before: {blocks: 2, title: 0, label: 0, description: 0},
    after: {blocks: 1, title: 0, label: 0, description: 0},
    fullRecount: () => assert.fail('no recount expected'),
  });
  // Meanwhile something outside the page changed (a lock taken elsewhere, a
  // TM shard): the batch end recounts and the tracker takes that value.
  pages.set('docs/a.md', zero());
  recountPending(tracker, fullCount(pages));
  assertSamePending(pendingSnapshot(tracker), fullCount(pages), 'final');
  assert.equal(pendingSnapshot(tracker).units, 0);
});

test('pending entries come from the planner item shape', () => {
  assert.deepEqual(
    pendingEntryOf({blocks: ['x', 'y'], needsTitle: true, needsLabel: false, needsDescription: true}),
    {blocks: 2, title: 1, label: 0, description: 1},
  );
  assert.deepEqual(pendingEntryOf(null), zero());
  assert.deepEqual(
    pendingEntryFromItems([
      {blocks: ['x'], needsTitle: true},
      {blocks: ['y', 'z'], needsLabel: true},
    ]),
    {blocks: 3, title: 1, label: 1, description: 0},
  );
});
