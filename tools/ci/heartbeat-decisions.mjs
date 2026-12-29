#!/usr/bin/env node
/**
 * Pure decision/normalization helpers extracted from
 * `.github/workflows/heartbeat.yml` (hub heartbeat keep-alive loop).
 *
 * This module is intentionally side-effect free: no GitHub API calls, no
 * filesystem, no env reads, no timers. The workflow still owns I/O and
 * orchestration; these helpers make the decision logic unit-testable.
 *
 * Section map (heartbeat.yml):
 *   - "lease/time math" + lease acquisition block -> toMs/iso, DEFAULT_*_MS,
 *     normalizeHeartbeatState, decideLease
 *   - "locale targets (derived from the registry)" -> REPO_FULL_PATTERN,
 *     deriveTargetsFromRegistry, describeTargetChange
 *   - "llm-config sync (pure, unit-testable)"     -> LLM_SYNC_* constants,
 *     shouldSyncLlm, llmFingerprint
 *   - "decision (pure, unit-testable)"            -> ACTIVE_RUN_STATUSES,
 *     decide
 *   - daily fidelity / upstream-sync inline checks -> decideFidelity,
 *     decideUpstreamSync
 */

import crypto from 'node:crypto';

// ---- shared time helpers (heartbeat.yml: "Epoch ms..." / iso/now helpers) ----

/** Epoch ms from a number, an ISO string, or anything else. */
export function toMs(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (Number.isFinite(num) && num > 0) return num < 1e12 ? num * 1000 : num;
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? null : parsed;
}

export function iso(ms) {
  return new Date(ms).toISOString();
}

// ---- constants mirrored from heartbeat.yml top-level ----

/** 45 min > one 30-min round + API/commit jitter. */
export const DEFAULT_LEASE_MS = 45 * 60 * 1000;
export const DEFAULT_DEDUPE_MS = 10 * 60 * 1000;
export const DEFAULT_ROUND_MS = 30 * 60 * 1000;
export const ACTIVE_RUN_STATUSES = new Set([
  'queued',
  'in_progress',
  'waiting',
  'pending',
  'requested',
]);

// ---- lease/state normalization (heartbeat.yml: acquire the lease) ----

/**
 * Normalize the raw heartbeat state read from state/heartbeat.json.
 * Mirrors: `current.value && current.value !== 'corrupt' ? current.value : {}`.
 */
export function normalizeHeartbeatState(value) {
  return value && value !== 'corrupt' && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
}

/**
 * Decide whether this run may acquire/renew the heartbeat lease.
 *
 * Mirrors the inline lease gate:
 *   if (leaseUntil > nowMs && holder !== null && String(holder) !== RUN_ID) exit;
 *   resumed = holder !== null && String(holder) === RUN_ID;
 *
 * @param {{state: object, nowMs: number, runId: string|number}} input
 * @returns {{action: 'acquire'|'exit', resumed: boolean, leaseUntilMs: number, holder: string|null}}
 */
export function decideLease(input) {
  const state = input && input.state && typeof input.state === 'object' ? input.state : {};
  const nowMs = Number(input.nowMs);
  const runId = String(input.runId ?? '');
  const leaseUntilMs = toMs(state.lease_until) || 0;
  const holder = state.owner === undefined || state.owner === null ? null : String(state.owner);
  if (leaseUntilMs > nowMs && holder !== null && holder !== runId) {
    return {action: 'exit', resumed: false, leaseUntilMs, holder};
  }
  const resumed = holder !== null && holder === runId;
  return {action: 'acquire', resumed, leaseUntilMs, holder};
}

/**
 * Build the next heartbeat state object when acquiring the lease.
 * Mirrors the Object.assign in "acquire the lease" (without writing).
 */
export function buildLeaseState(input) {
  const state = input && input.state && typeof input.state === 'object' ? input.state : {};
  const nowMs = Number(input.nowMs);
  const runId = String(input.runId ?? '');
  const generation = Number(input.generation || 0) || 0;
  const leaseMs = Number(input.leaseMs ?? DEFAULT_LEASE_MS);
  const resumed = Boolean(input.resumed);
  const handedOffBy = input.handedOffBy ?? null;
  return Object.assign({}, state, {
    schema: 1,
    owner: runId,
    owner_generation: generation,
    lease_until: nowMs + leaseMs,
    acquired_at: iso(nowMs),
    updated_at: iso(nowMs),
    resumed,
    handed_off_by: handedOffBy,
    dispatches:
      state.dispatches && typeof state.dispatches === 'object' && !Array.isArray(state.dispatches)
        ? state.dispatches
        : {},
    rounds: 0,
  });
}

// ---- locale target planning (heartbeat.yml: "locale targets ...") ----

export const REPO_FULL_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** Pure function: registry object -> deduped `{locale, repo}` array (declaration order). */
export function deriveTargetsFromRegistry(registry) {
  const locales = registry && typeof registry === 'object' ? registry.locales : null;
  const table = locales && typeof locales === 'object' && !Array.isArray(locales) ? locales : {};
  const def = registry && typeof registry.default === 'string' ? registry.default : null;
  const list = [];
  const seen = new Set();
  for (const [key, entry] of Object.entries(table)) {
    if (key === def) continue;
    if (!entry || typeof entry !== 'object') continue;
    if (entry.available === false) continue;
    const repoFull = typeof entry.repo === 'string' ? entry.repo.trim() : '';
    if (!REPO_FULL_PATTERN.test(repoFull)) continue;
    const dedupeKey = repoFull.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    list.push({locale: key, repo: repoFull});
  }
  return list;
}

/**
 * Target list change -> one log line; first derivation (previous === null)
 * always returns the current list. No change returns null.
 */
export function describeTargetChange(previous, next) {
  const names = (list) => list.map((target) => target.locale).join(', ');
  if (previous === null) return next.length ? names(next) : 'none';
  const before = new Set(previous.map((target) => target.locale));
  const after = new Set(next.map((target) => target.locale));
  const added = next
    .filter((target) => !before.has(target.locale))
    .map((target) => '+' + target.locale);
  const removed = previous
    .filter((target) => !after.has(target.locale))
    .map((target) => '-' + target.locale);
  return added.concat(removed).join(' ') || null;
}

// ---- LLM config sync decision (heartbeat.yml: "llm-config sync ...") ----

export const LLM_SYNC_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const LLM_SYNC_DEDUPE_MS = 24 * 60 * 60 * 1000;
export const LLM_SYNC_FAILURE_RETRY_MS = 10 * 60 * 1000;
// Just-dispatched but state not advanced yet: avoid re-dispatching every round.
export const LLM_SYNC_ATTEMPT_THROTTLE_MS = 10 * 60 * 1000;

/**
 * Whether to dispatch sync-llm-config.yml now.
 *
 * Precedence (as in workflow):
 *   1. recent failure within backoff -> failure-backoff
 *   2. recently dispatched and state not advanced -> attempt-throttle
 *   3. failure past backoff -> retry-after-failure
 *   4. no stored fingerprint -> no-state
 *   5. no current fingerprint -> no-config
 *   6. fingerprint changed -> fingerprint-changed (bypasses 24h dedupe)
 *   7. same fingerprint synced within 24h -> dedupe
 *   8. no updated_at -> no-updated-at
 *   9. stale over 24h -> stale-24h
 *  10. else fresh
 */
export function shouldSyncLlm(input) {
  const nowMs = input.nowMs;
  const opt = (value) => (value === null || value === undefined ? null : value);
  const lastSync = opt(input.lastSyncMs);
  const lastDispatch = opt(input.lastDispatchMs);
  const lastFailure = opt(input.lastFailureMs);
  const updatedAt = opt(input.updatedAtMs);

  if (lastFailure !== null && nowMs - lastFailure < LLM_SYNC_FAILURE_RETRY_MS) {
    return {dispatch: false, reason: 'failure-backoff'};
  }
  if (
    lastDispatch !== null &&
    nowMs - lastDispatch < LLM_SYNC_ATTEMPT_THROTTLE_MS &&
    (updatedAt === null || updatedAt <= lastDispatch)
  ) {
    return {dispatch: false, reason: 'attempt-throttle'};
  }
  if (lastFailure !== null) {
    return {dispatch: true, reason: 'retry-after-failure'};
  }
  const stored = String(input.storedFingerprint || '').trim();
  const current = String(input.currentFingerprint || '').trim();
  if (!stored) return {dispatch: true, reason: 'no-state'};
  if (!current) return {dispatch: false, reason: 'no-config'};
  if (stored !== current) return {dispatch: true, reason: 'fingerprint-changed'};
  if (lastSync !== null && nowMs - lastSync < LLM_SYNC_DEDUPE_MS) {
    return {dispatch: false, reason: 'dedupe'};
  }
  if (updatedAt === null) return {dispatch: true, reason: 'no-updated-at'};
  if (nowMs - updatedAt > LLM_SYNC_MAX_AGE_MS) {
    return {dispatch: true, reason: 'stale-24h'};
  }
  return {dispatch: false, reason: 'fresh'};
}

/** `sha256(base\nmodel\ntimeout\nkey)` first 16 hex chars; empty config -> ''. */
export function llmFingerprint(baseUrl, model, timeout, key) {
  const parts = [baseUrl, model, timeout, key].map((value) => String(value || ''));
  if (!parts.some(Boolean)) return '';
  return crypto.createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 16);
}

// ---- per-target dispatch decision (heartbeat.yml: "decision (pure...)") ----

/**
 * Decide what to do for one locale target.
 * Returns {action: 'dispatch'|'wait'|'busy'|'dedupe', reason, next_attempt?}
 */
export function decide(chainStatus, chain, lastDispatchMs, activeRun, nowMs) {
  if (chainStatus === 'missing' || chainStatus === 'corrupt') {
    return {action: 'dispatch', reason: 'state_' + chainStatus};
  }
  if (activeRun) return {action: 'busy', reason: 'run_' + (activeRun.status || 'active')};
  // Halted chain is an intentional stop (content failure / fatal auth), not a due dispatch.
  // Re-dispatching would only produce a skipped=halted run and mask the halt.
  if (chain && chain.halted === true) {
    return {action: 'wait', reason: 'halted'};
  }
  const due = toMs(chain && chain.next_attempt);
  if (due !== null && due > nowMs) {
    return {action: 'wait', reason: 'not_due', next_attempt: due};
  }
  const last = toMs(lastDispatchMs);
  if (last !== null && nowMs - last < DEFAULT_DEDUPE_MS) {
    return {action: 'dedupe', reason: 'dispatched_recently'};
  }
  return {action: 'dispatch', reason: 'due'};
}

// ---- daily fidelity / upstream-sync inline decisions ----

export const DEFAULT_FIDELITY_STALE_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_FIDELITY_BACKOFF_MS = 2 * 60 * 60 * 1000;
export const DEFAULT_UPSTREAM_SYNC_STALE_MS = 24 * 60 * 60 * 1000;

/**
 * Decide whether to dispatch fidelity.yml.
 * Mirrors the inline heartbeat block (pure part).
 */
export function decideFidelity(input) {
  const nowMs = Number(input.nowMs);
  const lastCheckedMs = toMs(input.lastCheckedMs);
  const lastFailureMs = toMs(input.lastFailureMs);
  const backoffMs = Number(input.backoffMs ?? DEFAULT_FIDELITY_BACKOFF_MS);
  const staleMs = Number(input.staleMs ?? DEFAULT_FIDELITY_STALE_MS);
  if (lastFailureMs !== null && nowMs - lastFailureMs < backoffMs) {
    return {action: 'wait', reason: 'backoff'};
  }
  if (lastCheckedMs === null || nowMs - lastCheckedMs >= staleMs) {
    return {action: 'dispatch', reason: 'daily'};
  }
  return {action: 'wait', reason: 'fresh'};
}

/**
 * Decide whether to dispatch sync.yml (upstream daily sync).
 * Mirrors the inline heartbeat block (pure part).
 */
export function decideUpstreamSync(input) {
  const nowMs = Number(input.nowMs);
  const lastSyncMs = toMs(input.lastSyncMs);
  const staleMs = Number(input.staleMs ?? DEFAULT_UPSTREAM_SYNC_STALE_MS);
  if (lastSyncMs === null || nowMs - lastSyncMs >= staleMs) {
    return {action: 'dispatch', reason: 'daily'};
  }
  return {action: 'wait', reason: 'fresh'};
}
