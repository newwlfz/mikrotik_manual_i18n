/**
 * Unit tests for the shared Pages provisioning helper used by
 * bootstrap-locales.yml and sync-llm-config.yml.
 *
 * Run from the hub root:
 *   node --test tools/ci/ensure-pages.test.mjs
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import {ensurePages} from './lib/ensure-pages.mjs';

const REPO = 'newwlfz/mikrotik_manual_zh_hans';
const TOKEN = 'ghp_test_token_must_never_leak';

function fakeFetch(handlers) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    const method = options.method || 'GET';
    const route = url.replace('https://api.github.com', '');
    calls.push({method, route, body: options.body ? JSON.parse(options.body) : null});
    const handler = handlers[`${method} ${route}`];
    assert.ok(handler, `unexpected request ${method} ${route}`);
    const {status, body} = handler;
    return {
      status,
      async text() {
        return body === undefined ? '' : JSON.stringify(body);
      },
    };
  };
  return {fetchImpl, calls};
}

test('a missing Pages site is created with build_type=workflow', async () => {
  const {fetchImpl, calls} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 404, body: {message: 'Not Found'}},
    [`POST /repos/${REPO}/pages`]: {status: 201, body: {build_type: 'workflow'}},
  });
  assert.equal(await ensurePages({repo: REPO, token: TOKEN, fetchImpl}), 'created');
  assert.deepEqual(
    calls.map((call) => `${call.method} ${call.route}`),
    [`GET /repos/${REPO}/pages`, `POST /repos/${REPO}/pages`],
  );
  assert.deepEqual(calls[1].body, {build_type: 'workflow'});
});

test('an existing legacy Pages site is switched to workflow', async () => {
  const {fetchImpl, calls} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 200, body: {build_type: 'legacy'}},
    [`PUT /repos/${REPO}/pages`]: {status: 204},
  });
  assert.equal(await ensurePages({repo: REPO, token: TOKEN, fetchImpl}), 'fixed');
  assert.equal(calls[1].method, 'PUT');
  assert.deepEqual(calls[1].body, {build_type: 'workflow'});
});

test('an existing workflow Pages site is left untouched', async () => {
  const {fetchImpl, calls} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 200, body: {build_type: 'workflow'}},
  });
  assert.equal(await ensurePages({repo: REPO, token: TOKEN, fetchImpl}), 'exists');
  assert.equal(calls.length, 1);
});

test('a failed create is an explicit error, not a silent success', async () => {
  const {fetchImpl} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 404, body: {message: 'Not Found'}},
    [`POST /repos/${REPO}/pages`]: {status: 403, body: {message: 'Resource not accessible by integration'}},
  });
  await assert.rejects(
    () => ensurePages({repo: REPO, token: TOKEN, fetchImpl}),
    /cannot create Pages: HTTP 403 \(Resource not accessible by integration\)/,
  );
});

test('a failed legacy switch is an explicit error', async () => {
  const {fetchImpl} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 200, body: {build_type: 'legacy'}},
    [`PUT /repos/${REPO}/pages`]: {status: 403, body: {message: 'Forbidden'}},
  });
  await assert.rejects(
    () => ensurePages({repo: REPO, token: TOKEN, fetchImpl}),
    /cannot switch Pages to build_type=workflow: HTTP 403/,
  );
});

test('an unreadable Pages endpoint is an explicit error', async () => {
  const {fetchImpl} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 500, body: {message: 'boom'}},
  });
  await assert.rejects(
    () => ensurePages({repo: REPO, token: TOKEN, fetchImpl}),
    /cannot read Pages: HTTP 500/,
  );
});

test('the token never appears in logs or errors', async () => {
  const logs = [];
  const {fetchImpl} = fakeFetch({
    [`GET /repos/${REPO}/pages`]: {status: 404, body: {message: 'Not Found'}},
    [`POST /repos/${REPO}/pages`]: {status: 403, body: {message: 'forbidden'}},
  });
  await assert.rejects(() => ensurePages({repo: REPO, token: TOKEN, fetchImpl, log: (m) => logs.push(m)}));
  assert.ok(logs.every((line) => !line.includes(TOKEN)));
  let message = '';
  try {
    await ensurePages({repo: REPO, token: TOKEN, fetchImpl});
  } catch (error) {
    message = error.message;
  }
  assert.ok(!message.includes(TOKEN), 'error message must not contain the token');
});

test('an invalid repo or missing token is rejected before any request', async () => {
  let called = false;
  const fetchImpl = async () => {
    called = true;
    throw new Error('should not be called');
  };
  await assert.rejects(() => ensurePages({repo: 'not-a-repo', token: TOKEN, fetchImpl}), /invalid repository/);
  await assert.rejects(() => ensurePages({repo: REPO, token: '', fetchImpl}), /no GitHub token/);
  assert.equal(called, false);
});
