/**
 * Unit tests for the pure heartbeat decision helpers extracted from
 * .github/workflows/heartbeat.yml.
 *
 * Run from the hub root:
 *   node --test tools/ci/heartbeat-decisions.test.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';

import {
  ACTIVE_RUN_STATUSES,
  DEFAULT_DEDUPE_MS,
  DEFAULT_FIDELITY_BACKOFF_MS,
  DEFAULT_FIDELITY_STALE_MS,
  DEFAULT_LEASE_MS,
  DEFAULT_UPSTREAM_SYNC_STALE_MS,
  LLM_SYNC_ATTEMPT_THROTTLE_MS,
  LLM_SYNC_DEDUPE_MS,
  LLM_SYNC_FAILURE_RETRY_MS,
  LLM_SYNC_MAX_AGE_MS,
  REPO_FULL_PATTERN,
  buildLeaseState,
  decide,
  decideFidelity,
  decideLease,
  decideUpstreamSync,
  describeTargetChange,
  deriveTargetsFromRegistry,
  iso,
  llmFingerprint,
  normalizeHeartbeatState,
  shouldSyncLlm,
  toMs,
} from './heartbeat-decisions.mjs';

const NOW = Date.parse('2026-06-10T12:00:00Z');

test('toMs normalizes epoch seconds/ms/ISO and rejects empty/invalid', () => {
  assert.equal(toMs(null), null);
  assert.equal(toMs(undefined), null);
  assert.equal(toMs(''), null);
  // 0 is not > 0 so it falls through to Date.parse(String(0)) (legacy behavior).
  assert.equal(toMs(0), Date.parse('0'));
  assert.equal(toMs(NOW), NOW);
  assert.equal(toMs(Math.floor(NOW / 1000)), NOW);
  assert.equal(toMs('2026-06-10T12:00:00Z'), NOW);
  assert.equal(toMs('not-a-date'), null);
});

test('iso formats milliseconds as ISO-8601', () => {
  assert.equal(iso(NOW), '2026-06-10T12:00:00.000Z');
});

test('normalizeHeartbeatState accepts objects and falls back to empty object', () => {
  assert.deepEqual(normalizeHeartbeatState({owner: '1'}), {owner: '1'});
  assert.deepEqual(normalizeHeartbeatState(null), {});
  assert.deepEqual(normalizeHeartbeatState('corrupt'), {});
  assert.deepEqual(normalizeHeartbeatState([]), {});
  assert.deepEqual(normalizeHeartbeatState(42), {});
});

test('decideLease exits when another run holds an unexpired lease', () => {
  const state = {owner: '111', lease_until: NOW + 60_000};
  const out = decideLease({state, nowMs: NOW, runId: '222'});
  assert.deepEqual(out, {
    action: 'exit',
    resumed: false,
    leaseUntilMs: NOW + 60_000,
    holder: '111',
  });
});

test('decideLease acquires when lease is expired or held by nobody/this run', () => {
  const expired = decideLease({
    state: {owner: '111', lease_until: NOW - 1},
    nowMs: NOW,
    runId: '222',
  });
  assert.equal(expired.action, 'acquire');
  assert.equal(expired.resumed, false);

  const none = decideLease({state: {}, nowMs: NOW, runId: '222'});
  assert.equal(none.action, 'acquire');
  assert.equal(none.holder, null);
  assert.equal(none.resumed, false);

  const resumed = decideLease({
    state: {owner: '222', lease_until: NOW + 60_000},
    nowMs: NOW,
    runId: '222',
  });
  assert.equal(resumed.action, 'acquire');
  assert.equal(resumed.resumed, true);
});

test('buildLeaseState preserves dispatches and stamps lease metadata', () => {
  const next = buildLeaseState({
    state: {dispatches: {repo: 1}, keep: true},
    nowMs: NOW,
    runId: '4242',
    generation: 7,
    leaseMs: DEFAULT_LEASE_MS,
    resumed: false,
    handedOffBy: 'prev',
  });
  assert.equal(next.schema, 1);
  assert.equal(next.owner, '4242');
  assert.equal(next.owner_generation, 7);
  assert.equal(next.lease_until, NOW + DEFAULT_LEASE_MS);
  assert.equal(next.acquired_at, iso(NOW));
  assert.equal(next.updated_at, iso(NOW));
  assert.equal(next.resumed, false);
  assert.equal(next.handed_off_by, 'prev');
  assert.deepEqual(next.dispatches, {repo: 1});
  assert.equal(next.rounds, 0);
  assert.equal(next.keep, true);
});

test('buildLeaseState normalizes missing/bad dispatches to empty object', () => {
  assert.deepEqual(buildLeaseState({state: {dispatches: []}, nowMs: NOW, runId: 1, generation: 0}).dispatches, {});
  assert.deepEqual(buildLeaseState({state: {}, nowMs: NOW, runId: 1, generation: 0}).dispatches, {});
});

test('deriveTargetsFromRegistry skips default/disabled/invalid/duplicate repos and preserves order', () => {
  const registry = {
    default: 'en',
    locales: {
      en: {available: true, repo: 'acme/hub'},
      'zh-Hans': {available: true, repo: 'acme/zh'},
      ja: {available: false, repo: 'acme/ja'},
      bad: {available: true, repo: 'not-a-repo'},
      dup: {available: true, repo: 'ACME/ZH'},
      fr: {available: true, repo: 'acme/fr'},
    },
  };
  assert.deepEqual(deriveTargetsFromRegistry(registry), [
    {locale: 'zh-Hans', repo: 'acme/zh'},
    {locale: 'fr', repo: 'acme/fr'},
  ]);
});

test('deriveTargetsFromRegistry degrades to empty list for unreadable shapes', () => {
  assert.deepEqual(deriveTargetsFromRegistry(null), []);
  assert.deepEqual(deriveTargetsFromRegistry({}), []);
  assert.deepEqual(deriveTargetsFromRegistry({locales: []}), []);
  assert.ok(REPO_FULL_PATTERN.test('acme/repo.name-1'));
  assert.ok(!REPO_FULL_PATTERN.test('broken'));
});

test('describeTargetChange reports first derivation and only real changes', () => {
  const en = [{locale: 'en', repo: 'a/en'}];
  const enZh = [{locale: 'en', repo: 'a/en'}, {locale: 'zh-Hans', repo: 'a/zh'}];
  assert.equal(describeTargetChange(null, []), 'none');
  assert.equal(describeTargetChange(null, enZh), 'en, zh-Hans');
  assert.equal(describeTargetChange(en, en), null);
  assert.equal(describeTargetChange(en, enZh), '+zh-Hans');
  assert.equal(describeTargetChange(enZh, en), '-zh-Hans');
});

test('llmFingerprint matches sha256(base\\nmodel\\ntimeout\\nkey) first 16 chars', () => {
  const expected = crypto
    .createHash('sha256')
    .update(['https://api', 'm1', '30', 'k'].join('\n'))
    .digest('hex')
    .slice(0, 16);
  assert.equal(llmFingerprint('https://api', 'm1', '30', 'k'), expected);
  assert.equal(llmFingerprint('', '', '', ''), '');
});

test('shouldSyncLlm enforces precedence (failure backoff/throttle, config/state, staleness)', () => {
  const base = {
    nowMs: NOW,
    lastSyncMs: NOW - 1000,
    lastDispatchMs: null,
    storedFingerprint: 'fp1',
    updatedAtMs: NOW - 1000,
    lastFailureMs: null,
    currentFingerprint: 'fp1',
  };

  assert.deepEqual(shouldSyncLlm({...base, lastFailureMs: NOW - 60_000}), {
    dispatch: false,
    reason: 'failure-backoff',
  });
  assert.deepEqual(
    shouldSyncLlm({
      ...base,
      lastDispatchMs: NOW - 60_000,
      updatedAtMs: NOW - 120_000,
      lastFailureMs: null,
    }),
    {dispatch: false, reason: 'attempt-throttle'},
  );
  assert.deepEqual(
    shouldSyncLlm({...base, lastFailureMs: NOW - LLM_SYNC_FAILURE_RETRY_MS - 1}),
    {dispatch: true, reason: 'retry-after-failure'},
  );
  assert.deepEqual(shouldSyncLlm({...base, storedFingerprint: ''}), {dispatch: true, reason: 'no-state'});
  assert.deepEqual(shouldSyncLlm({...base, currentFingerprint: ''}), {dispatch: false, reason: 'no-config'});
  assert.deepEqual(shouldSyncLlm({...base, currentFingerprint: 'fp2'}), {
    dispatch: true,
    reason: 'fingerprint-changed',
  });
  assert.deepEqual(
    shouldSyncLlm({...base, lastSyncMs: NOW - LLM_SYNC_DEDUPE_MS + 1}),
    {dispatch: false, reason: 'dedupe'},
  );
  assert.deepEqual(shouldSyncLlm({...base, lastSyncMs: null, updatedAtMs: null}), {
    dispatch: true,
    reason: 'no-updated-at',
  });
  assert.deepEqual(
    shouldSyncLlm({
      ...base,
      lastSyncMs: NOW - LLM_SYNC_MAX_AGE_MS - 1,
      updatedAtMs: NOW - LLM_SYNC_MAX_AGE_MS - 1,
    }),
    {dispatch: true, reason: 'stale-24h'},
  );
  // fresh: same fp, lastSync is old (dedupe window passed) but updatedAt is recent.
  assert.deepEqual(
    shouldSyncLlm({
      ...base,
      lastSyncMs: NOW - LLM_SYNC_DEDUPE_MS - 1,
      updatedAtMs: NOW - 1000,
    }),
    {dispatch: false, reason: 'fresh'},
  );
  // same fp and recently synced -> dedupe (the base case).
  assert.deepEqual(shouldSyncLlm(base), {dispatch: false, reason: 'dedupe'});
});

test('decide handles missing/corrupt, active run, halted, not-due, dedupe, due', () => {
  assert.deepEqual(decide('missing', null, null, null, NOW), {
    action: 'dispatch',
    reason: 'state_missing',
  });
  assert.deepEqual(decide('corrupt', {halted: true}, null, null, NOW), {
    action: 'dispatch',
    reason: 'state_corrupt',
  });
  assert.deepEqual(decide('ok', {}, null, {status: 'in_progress'}, NOW), {
    action: 'busy',
    reason: 'run_in_progress',
  });
  assert.deepEqual(decide('ok', {halted: true, next_attempt: NOW - 1}, null, null, NOW), {
    action: 'wait',
    reason: 'halted',
  });
  const future = NOW + 60_000;
  assert.deepEqual(decide('ok', {next_attempt: future}, null, null, NOW), {
    action: 'wait',
    reason: 'not_due',
    next_attempt: future,
  });
  assert.deepEqual(decide('ok', {next_attempt: NOW - 1}, NOW - 1_000, null, NOW), {
    action: 'dedupe',
    reason: 'dispatched_recently',
  });
  assert.deepEqual(decide('ok', {next_attempt: NOW - 1}, NOW - DEFAULT_DEDUPE_MS - 1, null, NOW), {
    action: 'dispatch',
    reason: 'due',
  });
});

test('decide treats active-run status set and missing status label defensively', () => {
  assert.ok(ACTIVE_RUN_STATUSES.has('queued'));
  assert.deepEqual(decide('ok', {}, null, {status: ''}, NOW), {action: 'busy', reason: 'run_active'});
});

test('decideFidelity covers failure backoff, stale dispatch, and fresh wait', () => {
  assert.deepEqual(
    decideFidelity({nowMs: NOW, lastCheckedMs: NOW - 1, lastFailureMs: NOW - 60_000}),
    {action: 'wait', reason: 'backoff'},
  );
  assert.deepEqual(
    decideFidelity({
      nowMs: NOW,
      lastCheckedMs: NOW - DEFAULT_FIDELITY_STALE_MS - 1,
      lastFailureMs: NOW - DEFAULT_FIDELITY_BACKOFF_MS - 1,
    }),
    {action: 'dispatch', reason: 'daily'},
  );
  assert.deepEqual(
    decideFidelity({nowMs: NOW, lastCheckedMs: NOW - 1, lastFailureMs: null}),
    {action: 'wait', reason: 'fresh'},
  );
  assert.deepEqual(decideFidelity({nowMs: NOW, lastCheckedMs: null, lastFailureMs: null}), {
    action: 'dispatch',
    reason: 'daily',
  });
});

test('decideUpstreamSync covers stale dispatch and fresh wait', () => {
  assert.deepEqual(decideUpstreamSync({nowMs: NOW, lastSyncMs: null}), {
    action: 'dispatch',
    reason: 'daily',
  });
  assert.deepEqual(
    decideUpstreamSync({nowMs: NOW, lastSyncMs: NOW - DEFAULT_UPSTREAM_SYNC_STALE_MS - 1}),
    {action: 'dispatch', reason: 'daily'},
  );
  assert.deepEqual(
    decideUpstreamSync({nowMs: NOW, lastSyncMs: NOW - DEFAULT_UPSTREAM_SYNC_STALE_MS + 1}),
    {action: 'wait', reason: 'fresh'},
  );
});

test('exported constants match heartbeat.yml decision semantics', () => {
  assert.equal(DEFAULT_LEASE_MS, 45 * 60 * 1000);
  assert.equal(DEFAULT_DEDUPE_MS, 10 * 60 * 1000);
  assert.equal(LLM_SYNC_MAX_AGE_MS, 24 * 60 * 60 * 1000);
  assert.equal(LLM_SYNC_DEDUPE_MS, 24 * 60 * 60 * 1000);
  assert.equal(LLM_SYNC_FAILURE_RETRY_MS, 10 * 60 * 1000);
  assert.equal(LLM_SYNC_ATTEMPT_THROTTLE_MS, 10 * 60 * 1000);
});
