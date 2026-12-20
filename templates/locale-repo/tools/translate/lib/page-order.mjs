/**
 * Deterministic cost-aware ordering of the pages of one section.
 *
 * The planner walks the source tree, so the batch used to start with whatever
 * file happens to be first on disk. Pages are not equal: one page is a single
 * paragraph, another is a 60-block table, and a page that already failed in
 * previous batches is likely to fail again and burn the budget. Ordering the
 * plan cheapest-first keeps the batch productive: many small pages finish
 * before the budget can be spent on one expensive (or stubborn) page, and the
 * expensive/failing ones are the first to be dropped by a stop.
 *
 * The comparator is total and depends only on the item and the quarantine
 * history, never on the filesystem order or the clock, so two runs over the
 * same tree plan the same sequence:
 *
 *   1. pages with prior failures last (more failures = later),
 *   2. then by cost (pending blocks + front-matter units) ascending,
 *   3. then by relative path, which also makes the order stable across hosts.
 */

/** Prior failures of one page, from the quarantine ledger (0 when unknown). */
export function failureCountFor(quarantine, file) {
  if (!quarantine?.entries) return 0;
  let worst = 0;
  for (const [key, entry] of Object.entries(quarantine.entries)) {
    if (key !== file && !key.startsWith(`${file}:`)) continue;
    worst = Math.max(worst, Number(entry?.failures) || 0);
  }
  return worst;
}

/** Units one page may cost: pending blocks plus its front-matter units. */
export function pageCost(item) {
  return (
    (item?.blocks?.length || 0) +
    (item?.needsTitle ? 1 : 0) +
    (item?.needsLabel ? 1 : 0) +
    (item?.needsDescription ? 1 : 0)
  );
}

/**
 * Sort planned pages cheapest-first with previously-failing pages last.
 *
 * `failureCount` is a function of the page path (`<section>/<rel>`) so callers
 * can pass the quarantine ledger directly (see `failureCountFor`) or a test
 * stub. Returns a new array; the input order is kept for exact ties.
 */
export function comparePages(a, b, {failureCount = () => 0} = {}) {
  const failed = (item) => Number(failureCount(item)) || 0;
  return (
    failed(a) - failed(b) ||
    pageCost(a) - pageCost(b) ||
    String(a.rel).localeCompare(String(b.rel))
  );
}

export function orderPagesForBatch(items, {failureCount = () => 0} = {}) {
  return items
    .map((item, index) => ({item, index}))
    .sort(
      (a, b) => comparePages(a.item, b.item, {failureCount}) || a.index - b.index,
    )
    .map((row) => row.item);
}
