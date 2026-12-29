import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SYNC_FAILURE_TITLE_PREFIX,
  buildCloseComment,
  closeStaleSyncFailureIssues,
  confirmLatestSyncRunSuccessful,
  parseSyncFailureIssue,
} from './sync-issues.mjs';

const TOKEN = 'test-token-never-printed';
const REPO = 'owner/mikrotik-docs';
const SERVER = 'https://github.com';

function jsonResponse(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function mockFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    const method = init.method || 'GET';
    calls.push({url, method, headers: init.headers || {}, body: init.body ? JSON.parse(init.body) : null});
    for (const route of routes) {
      if ((route.method || 'GET') === method && String(url).includes(route.match)) {
        return jsonResponse(route.status ?? 200, route.body ?? {});
      }
    }
    return jsonResponse(404, {message: `Not Found: ${method} ${url}`});
  };
  impl.calls = calls;
  return impl;
}

function syncFailureIssue(number, runId, {createdAt = '2026-12-28T00:00:00Z', repo = REPO} = {}) {
  return {
    number,
    title: `${SYNC_FAILURE_TITLE_PREFIX}${SERVER}/${repo}/actions/runs/${runId}`,
    html_url: `${SERVER}/${repo}/issues/${number}`,
    created_at: createdAt,
  };
}

test('parseSyncFailureIssue matches only the strict same-repo sync failure title', () => {
  assert.deepEqual(
    parseSyncFailureIssue(`${SYNC_FAILURE_TITLE_PREFIX}${SERVER}/${REPO}/actions/runs/52480282978`, {repo: REPO, serverUrl: SERVER}),
    {runId: 52480282978, runUrl: `${SERVER}/${REPO}/actions/runs/52480282978`},
  );

  assert.equal(parseSyncFailureIssue('[evolution-audit] review needed', {repo: REPO, serverUrl: SERVER}), null);
  assert.equal(parseSyncFailureIssue(`sync failed: ${SERVER}/other/repo/actions/runs/1`, {repo: REPO, serverUrl: SERVER}), null);
  assert.equal(parseSyncFailureIssue(`sync failed: ${SERVER}/${REPO}/actions/runs/not-a-number`, {repo: REPO, serverUrl: SERVER}), null);
  assert.equal(parseSyncFailureIssue(`sync failed: ${SERVER}/${REPO}/actions/runs/123 extra`, {repo: REPO, serverUrl: SERVER}), null);
  assert.equal(parseSyncFailureIssue(`prefix sync failed: ${SERVER}/${REPO}/actions/runs/123`, {repo: REPO, serverUrl: SERVER}), null);
});

test('buildCloseComment mentions the successful run and commit', () => {
  const comment = buildCloseComment({
    runId: 52481301602,
    runUrl: `${SERVER}/${REPO}/actions/runs/52481301602`,
    sha: '0571674920000000000000000000000000000000',
  });
  assert.match(comment, /successful `Sync upstream documentation` run/);
  assert.match(comment, /run 52481301602/);
  assert.match(comment, /0571674920000000000000000000000000000000/);
  assert.match(comment, /stale/);
});

test('confirmLatestSyncRunSuccessful allows an assumed-successful in-progress current run', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'in_progress', conclusion: null, created_at: '2026-12-29T00:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 100, status: 'completed', conclusion: 'failure'}]}},
  ]);
  const result = await confirmLatestSyncRunSuccessful({
    repo: REPO, token: TOKEN, fetchImpl, workflow: 'sync.yml', currentRunId: 200, assumeCurrentRunSuccess: true,
  });
  assert.equal(result.ok, true);
  assert.match(result.reason, /assumed successful/);
  assert.ok(!JSON.stringify(result).includes(TOKEN));
});

test('confirmLatestSyncRunSuccessful refuses when the latest completed run failed', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'completed', conclusion: 'success', created_at: '2026-12-29T00:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 200, status: 'completed', conclusion: 'failure'}]}},
  ]);
  const result = await confirmLatestSyncRunSuccessful({
    repo: REPO, token: TOKEN, fetchImpl, workflow: 'sync.yml', currentRunId: 200, assumeCurrentRunSuccess: false,
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /concluded failure/);
});

test('closeStaleSyncFailureIssues closes only stale matching sync-failure issues', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'in_progress', conclusion: null, created_at: '2026-12-29T10:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 100, status: 'completed', conclusion: 'failure'}]}},
    {
      method: 'GET',
      match: '/issues?state=open',
      body: [
        syncFailureIssue(7, 101, {createdAt: '2026-12-25T00:00:00Z'}),
        syncFailureIssue(8, 102, {createdAt: '2026-12-25T01:00:00Z'}),
        {number: 15, title: '[evolution-audit] review needed', html_url: `${SERVER}/${REPO}/issues/15`, created_at: '2026-12-21T00:00:00Z'},
        {number: 99, title: `sync failed: ${SERVER}/other/repo/actions/runs/101`, html_url: `${SERVER}/other/repo/issues/99`, created_at: '2026-12-25T00:00:00Z'},
        {number: 100, title: 'something else', html_url: `${SERVER}/${REPO}/issues/100`, created_at: '2026-12-25T00:00:00Z'},
        {number: 101, pull_request: {url: 'x'}, title: `sync failed: ${SERVER}/${REPO}/actions/runs/101`, html_url: `${SERVER}/${REPO}/issues/101`, created_at: '2026-12-25T00:00:00Z'},
        syncFailureIssue(2000, 200, {createdAt: '2026-12-29T10:00:00Z'}), // current run's own id, should never happen but must be safe
      ],
    },
    {method: 'POST', match: '/issues/7/comments', status: 201, body: {id: 1}},
    {method: 'PATCH', match: '/issues/7', body: {number: 7, state: 'closed'}},
    {method: 'POST', match: '/issues/8/comments', status: 201, body: {id: 2}},
    {method: 'PATCH', match: '/issues/8', body: {number: 8, state: 'closed'}},
  ]);

  const result = await closeStaleSyncFailureIssues({
    repo: REPO,
    token: TOKEN,
    runId: 200,
    runUrl: `${SERVER}/${REPO}/actions/runs/200`,
    sha: '057167492',
    serverUrl: SERVER,
    workflow: 'sync.yml',
    dryRun: false,
    assumeCurrentRunSuccess: true,
    fetchImpl,
  });

  assert.equal(result.action, 'closed');
  assert.deepEqual(result.closed.map((x) => x.number), [7, 8]);
  assert.equal(result.matched, 3); // 7,8,current-run-id match title but skipped

  const touched = fetchImpl.calls.map((c) => `${c.method} ${c.url}`);
  assert.ok(touched.some((u) => u.includes('/issues/7/comments')));
  assert.ok(touched.some((u) => u.includes('/issues/8/comments')));
  assert.ok(!touched.some((u) => u.includes('/issues/15/')));
  assert.ok(!touched.some((u) => u.includes('/issues/99/')));
  assert.ok(!touched.some((u) => u.includes('/issues/100/')));
  assert.ok(!touched.some((u) => u.includes('/issues/101/')));
  assert.ok(!touched.some((u) => u.includes('/issues/2000/')));
  assert.ok(!JSON.stringify(result).includes(TOKEN));

  const commentBody = fetchImpl.calls.find((c) => c.method === 'POST' && c.url.includes('/issues/7/comments')).body.body;
  assert.match(commentBody, /run 200/);
  assert.match(commentBody, /057167492/);
});

test('closeStaleSyncFailureIssues does nothing when latest sync run is not successful', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'completed', conclusion: 'failure', created_at: '2026-12-29T10:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 200, status: 'completed', conclusion: 'failure'}]}},
  ]);

  const result = await closeStaleSyncFailureIssues({
    repo: REPO,
    token: TOKEN,
    runId: 200,
    runUrl: `${SERVER}/${REPO}/actions/runs/200`,
    sha: 'deadbeef',
    serverUrl: SERVER,
    assumeCurrentRunSuccess: false,
    fetchImpl,
  });

  assert.equal(result.action, 'none');
  assert.deepEqual(result.closed, []);
  assert.equal(fetchImpl.calls.some((c) => String(c.url).includes('/issues?state=open')), false);
});

test('closeStaleSyncFailureIssues warns and returns cleanly on API errors', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'in_progress', conclusion: null, created_at: '2026-12-29T10:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 100, status: 'completed', conclusion: 'success'}]}},
    {method: 'GET', match: '/issues?state=open', status: 500, body: {message: 'boom'}},
  ]);

  const result = await closeStaleSyncFailureIssues({
    repo: REPO,
    token: TOKEN,
    runId: 200,
    runUrl: `${SERVER}/${REPO}/actions/runs/200`,
    sha: 'deadbeef',
    serverUrl: SERVER,
    assumeCurrentRunSuccess: true,
    fetchImpl,
  });

  assert.equal(result.action, 'none');
  assert.deepEqual(result.closed, []);
  assert.ok(result.errors.some((e) => e.includes('cannot list issues')));
  assert.ok(!JSON.stringify(result).includes(TOKEN));
});

test('closeStaleSyncFailureIssues skips an issue when comment fails but keeps going', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'in_progress', conclusion: null, created_at: '2026-12-29T10:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 100, status: 'completed', conclusion: 'success'}]}},
    {method: 'GET', match: '/issues?state=open', body: [syncFailureIssue(7, 101), syncFailureIssue(8, 102)]},
    {method: 'POST', match: '/issues/7/comments', status: 500, body: {message: 'nope'}},
    {method: 'POST', match: '/issues/8/comments', status: 201, body: {id: 2}},
    {method: 'PATCH', match: '/issues/8', body: {number: 8, state: 'closed'}},
  ]);

  const result = await closeStaleSyncFailureIssues({
    repo: REPO,
    token: TOKEN,
    runId: 200,
    runUrl: `${SERVER}/${REPO}/actions/runs/200`,
    sha: 'deadbeef',
    serverUrl: SERVER,
    assumeCurrentRunSuccess: true,
    fetchImpl,
  });

  assert.equal(result.action, 'closed');
  assert.deepEqual(result.closed.map((x) => x.number), [8]);
  assert.ok(result.errors.some((e) => e.includes('issue #7')));
  assert.ok(!fetchImpl.calls.some((c) => c.method === 'PATCH' && c.url.includes('/issues/7')));
});

test('dry-run reports but does not mutate issues', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/actions/runs/200', body: {id: 200, status: 'in_progress', conclusion: null, created_at: '2026-12-29T10:00:00Z'}},
    {method: 'GET', match: '/actions/workflows/sync.yml/runs', body: {workflow_runs: [{id: 100, status: 'completed', conclusion: 'success'}]}},
    {method: 'GET', match: '/issues?state=open', body: [syncFailureIssue(7, 101)]},
  ]);

  const result = await closeStaleSyncFailureIssues({
    repo: REPO,
    token: TOKEN,
    runId: 200,
    runUrl: `${SERVER}/${REPO}/actions/runs/200`,
    sha: 'deadbeef',
    serverUrl: SERVER,
    dryRun: true,
    assumeCurrentRunSuccess: true,
    fetchImpl,
  });

  assert.equal(result.action, 'closed');
  assert.deepEqual(result.closed, [{number: 7, dryRun: true}]);
  assert.ok(!fetchImpl.calls.some((c) => c.method === 'POST'));
  assert.ok(!fetchImpl.calls.some((c) => c.method === 'PATCH'));
});
