/**
 * Incremental `pending` accounting inside one translate batch.
 *
 * `countPending` walks and re-plans the whole tree (13-22 s on the observed
 * zh-Hans checkout), and the batch used to call it after **every** page to keep
 * `work/translate/checkpoint.json` honest: 6-10 minutes of a 25-minute batch
 * spent counting instead of translating. This tracker keeps the same number
 * between two full recounts:
 *
 *   - the batch starts with one authoritative `countPending` (the checkpoint's
 *     opening record) and the tracker holds a copy;
 *   - after each page, the caller supplies the page's contribution *before*
 *     (from the plan it just executed) and *after* (the same planner run on the
 *     written page), and the tracker applies the difference to the totals, the
 *     per-section table and the page list;
 *   - anything that makes that difference unreliable (an error, a page that
 *     took a keep-English lock, a changed plan state) falls back to a full
 *     `countPending`, so a checkpoint is never written from a guess;
 *   - the batch ends with a full recount, which is the authoritative value.
 *
 * The tracker is pure: the expensive recount is a callback, so tests drive it
 * with a fake tree.
 */

const PAGE_LIST_LIMIT = 5000;

/** The units one planned page contributes to `countPending`. */
export function pendingEntryOf(item) {
  return {
    blocks: item?.blocks?.length ?? 0,
    title: item?.needsTitle ? 1 : 0,
    label: item?.needsLabel ? 1 : 0,
    description: item?.needsDescription ? 1 : 0,
  };
}

/** Sum the entries of a fresh plan (0 or 1 item for one page, but be exact). */
export function pendingEntryFromItems(items) {
  const sum = {blocks: 0, title: 0, label: 0, description: 0};
  for (const item of items || []) {
    const entry = pendingEntryOf(item);
    sum.blocks += entry.blocks;
    sum.title += entry.title;
    sum.label += entry.label;
    sum.description += entry.description;
  }
  return sum;
}

function hasWork(entry) {
  return entry.blocks + entry.title + entry.label + entry.description > 0;
}

function copyPending(pending) {
  return {
    ...pending,
    bySection: Object.fromEntries(
      Object.entries(pending.bySection || {}).map(([name, stat]) => [name, {...stat}]),
    ),
    pageList: (pending.pageList || []).map((row) => ({...row})),
  };
}

/** Start from one full count. */
export function createPendingTracker(full, {pageListLimit = PAGE_LIST_LIMIT} = {}) {
  return {
    current: copyPending(full),
    pageListLimit,
    truncated: Boolean(full?.pageListTruncated),
    incremental: 0,
    fallbacks: 0,
    lastFallback: null,
  };
}

/**
 * Replace the tracked value with a full recount (start, fallback, end).
 * Returns the new current value.
 */
export function recountPending(tracker, full) {
  tracker.current = copyPending(full);
  tracker.truncated = Boolean(full?.pageListTruncated);
  return tracker.current;
}

/** The tracked pending object (the shape `countPending` returns). */
export function pendingSnapshot(tracker) {
  return copyPending(tracker.current);
}

function pageIndex(tracker, section, rel) {
  return tracker.current.pageList.findIndex((row) => row.section === section && row.path === rel);
}

/**
 * Apply one page's before/after contribution.
 *
 * `after` is `null` when the caller could not plan the written page reliably;
 * then (and only then) `fullRecount()` is called. The return value names the
 * mode so the caller can log a fallback.
 */
export function applyPageDelta(tracker, {section, rel, before, after, fullRecount}) {
  if (!tracker) throw new Error('applyPageDelta needs a tracker');
  const beforeEntry = before || {blocks: 0, title: 0, label: 0, description: 0};
  if (!after) {
    tracker.fallbacks += 1;
    tracker.lastFallback = rel;
    recountPending(tracker, fullRecount());
    return {mode: 'recount', pending: pendingSnapshot(tracker)};
  }
  const pending = tracker.current;
  pending.blocks += after.blocks - beforeEntry.blocks;
  pending.titles += after.title - beforeEntry.title;
  pending.labels += after.label - beforeEntry.label;
  pending.descriptions += after.description - beforeEntry.description;
  pending.units = pending.blocks + pending.titles + pending.labels + pending.descriptions;

  const stat = pending.bySection[section] || {
    blocks: 0,
    titles: 0,
    sidebar_labels: 0,
    descriptions: 0,
  };
  stat.blocks += after.blocks - beforeEntry.blocks;
  stat.titles += after.title - beforeEntry.title;
  stat.sidebar_labels += after.label - beforeEntry.label;
  stat.descriptions += after.description - beforeEntry.description;
  if (stat.blocks || stat.titles || stat.sidebar_labels || stat.descriptions) {
    pending.bySection[section] = stat;
  } else {
    delete pending.bySection[section];
  }

  // A page with any remaining unit is listed; a finished page is removed. The
  // list is context for the CI summary, not a gate, so a truncated list stays
  // frozen until the final recount instead of pretending to be complete.
  if (!tracker.truncated) {
    const index = pageIndex(tracker, section, rel);
    if (hasWork(after)) {
      const row = {
        section,
        path: rel,
        blocks: after.blocks,
        title: Boolean(after.title),
        sidebar_label: Boolean(after.label),
        description: Boolean(after.description),
      };
      if (index === -1) {
        pending.pageList.push(row);
        if (pending.pageList.length >= tracker.pageListLimit) tracker.truncated = true;
      } else {
        pending.pageList[index] = row;
      }
    } else if (index !== -1) {
      pending.pageList.splice(index, 1);
    }
  }

  if (hasWork(beforeEntry) && !hasWork(after)) pending.pages -= 1;
  else if (!hasWork(beforeEntry) && hasWork(after)) pending.pages += 1;

  tracker.incremental += 1;
  return {mode: 'incremental', pending: pendingSnapshot(tracker)};
}
