/**
 * Per-page wall-clock cap inside one batch.
 *
 * The batch budget bounds the *whole* run, so one stubborn page can eat most of
 * it: a page that keeps failing the assessment retries block after block and
 * took 6-14 minutes in the observed batches, leaving nothing for the rest of
 * the plan. The cap is per page and independent of the budget: once a page has
 * spent `page_max_ms` (config/translation.yml, or `TRANSLATE_PAGE_MAX_MS`), the
 * translate loop opens no further request for that page, writes what it already
 * has (the existing atomic per-page write) and moves on. The page stays
 * pending, so nothing is pretended to be done.
 *
 * The clock is pure: `now` is injected, so the tests can advance time without
 * sleeping.
 */

import {translationPolicy} from './translation-policy.mjs';

/**
 * 240 s: the observed stubborn pages took 6-14 min, and an ordinary page is
 * well under a minute. The cap therefore cuts only the pathological tail, and
 * a whole 30-minute batch still fits several capped pages plus normal work.
 */
export const DEFAULT_PAGE_MAX_MS = 240000;

/**
 * The cap in milliseconds.
 *
 * Precedence: `TRANSLATE_PAGE_MAX_MS` (a non-negative number; `0` disables the
 * cap) > `config/translation.yml#page_max_ms` > `DEFAULT_PAGE_MAX_MS`.
 */
export function pageMaxMs({env = process.env, config: policy = translationPolicy()} = {}) {
  const raw = env.TRANSLATE_PAGE_MAX_MS;
  if (raw !== undefined && String(raw).trim() !== '') {
    const value = Number(raw);
    if (Number.isFinite(value) && value >= 0) return value;
  }
  const configured = Number(policy?.page_max_ms);
  if (policy?.page_max_ms !== undefined && policy?.page_max_ms !== null && Number.isFinite(configured) && configured >= 0) {
    return configured;
  }
  return DEFAULT_PAGE_MAX_MS;
}

/**
 * One page's clock.
 *
 * `expired()` is false forever when `maxMs` is 0 or not finite, which is the
 * documented way to turn the cap off for one run.
 */
export function createPageClock({maxMs = DEFAULT_PAGE_MAX_MS, now = Date.now} = {}) {
  const startedMs = now();
  const enabled = Number.isFinite(maxMs) && maxMs > 0;
  const elapsed = () => Math.max(0, now() - startedMs);
  return {
    startedMs,
    maxMs,
    enabled,
    elapsed,
    expired: () => enabled && elapsed() >= maxMs,
    remaining: () => (enabled ? Math.max(0, maxMs - elapsed()) : Infinity),
  };
}
