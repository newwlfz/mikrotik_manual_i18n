/**
 * Per-page wall-clock cap tests.
 *
 * The cap must only ever *stop work on one page*: it is not the batch budget,
 * and a disabled cap (0) must never expire. The clock is deterministic through
 * an injected `now`.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/page-cap.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {DEFAULT_PAGE_MAX_MS, createPageClock, pageMaxMs} from './page-cap.mjs';

test('the clock expires exactly at the cap, not one millisecond earlier', () => {
  let now = 1000;
  const clock = createPageClock({maxMs: 240000, now: () => now});
  now = 1000 + 239999;
  assert.equal(clock.expired(), false);
  assert.equal(clock.remaining(), 1);
  now = 1000 + 240000;
  assert.equal(clock.expired(), true);
  assert.equal(clock.remaining(), 0);
  assert.equal(clock.elapsed(), 240000);
});

test('a cap of 0 (or no finite cap) never expires', () => {
  let now = 0;
  for (const maxMs of [0, Infinity, NaN]) {
    const clock = createPageClock({maxMs, now: () => now});
    now += 10 * 60 * 1000;
    assert.equal(clock.expired(), false);
    assert.equal(clock.enabled, false);
    now = 0;
  }
});

test('pageMaxMs: env wins, then config, then the default', () => {
  assert.equal(pageMaxMs({env: {TRANSLATE_PAGE_MAX_MS: '90000'}, config: {page_max_ms: 1}}), 90000);
  assert.equal(pageMaxMs({env: {}, config: {page_max_ms: 120000}}), 120000);
  assert.equal(pageMaxMs({env: {}, config: {}}), DEFAULT_PAGE_MAX_MS);
  // 0 is a legitimate value: it disables the cap.
  assert.equal(pageMaxMs({env: {TRANSLATE_PAGE_MAX_MS: '0'}, config: {page_max_ms: 1}}), 0);
  // A malformed env value falls back to config instead of crashing the batch.
  assert.equal(pageMaxMs({env: {TRANSLATE_PAGE_MAX_MS: 'soon'}, config: {page_max_ms: 1000}}), 1000);
});
