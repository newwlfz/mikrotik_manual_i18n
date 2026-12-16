/**
 * Classification test for `tools/translate/verify-llm.mjs --quick`.
 *
 * The preflight is the only thing standing between a provider answer and the
 * translation chain's `halted` flag, so the machine-readable lines it prints are
 * a contract: `pages.yml` reads `llm_failure=` / `llm_retryable=` and only
 * retries the classes it allow-lists. A local HTTP server plays the provider so
 * the assertion is about the shipped CLI, not about a copy of its logic:
 *
 *   - HTTP 410 (ModelDeprecated), 404 and 400 -> config_error, retryable
 *     (configuration-transient: change LLM_MODEL; never halt the chain);
 *   - HTTP 401 -> unauthorized, not retryable (fatal for the chain);
 *   - HTTP 500 -> server_error, retryable;
 *   - a 2xx body that is not usable JSON -> content, not retryable.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/verify-llm.test.mjs
 */

import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import test, {after} from 'node:test';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(HERE, 'verify-llm.mjs');

let status = 200;
let body = '{}';
const server = http.createServer((request, response) => {
  request.resume();
  request.on('end', () => {
    response.writeHead(status, {'content-type': 'application/json'});
    response.end(body);
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
after(() => server.close());
const {port} = server.address();

/**
 * Run the shipped CLI once against the local provider stub.
 *
 * Asynchronous on purpose: `spawnSync` would block this process's event loop,
 * and the provider stub lives in it, so the child's request would time out.
 */
function runPreflight(nextStatus, nextBody) {
  status = nextStatus;
  body = nextBody;
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, '--quick'], {
      env: {
        ...process.env,
        LLM_BASE_URL: `http://127.0.0.1:${port}/v1`,
        LLM_MODEL: 'test-model',
        LLM_API_KEY: 'test-key',
        LLM_TIMEOUT_MS: '5000',
      },
    });
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
    });
    child.stderr.on('data', (chunk) => {
      output += chunk;
    });
    child.on('close', (code) => resolve({status: code, output}));
  });
}

const failure = (output, name) => new RegExp(`^${name}=(.*)$`, 'm').exec(output)?.[1];

test('a retired model (410 ModelDeprecated) is a retryable config_error', async () => {
  const {status: exit, output} = await runPreflight(410, '{"error":{"message":"ModelDeprecated"}}');
  assert.notEqual(exit, 0);
  assert.equal(failure(output, 'llm_failure'), 'config_error');
  assert.equal(failure(output, 'llm_retryable'), 'true');
  assert.equal(failure(output, 'llm_error'), undefined, '410 is not a publish-gate llm_error');
});

test('an unknown model (404) is a retryable config_error', async () => {
  const {output} = await runPreflight(404, '{"error":{"message":"model not found"}}');
  assert.equal(failure(output, 'llm_failure'), 'config_error');
  assert.equal(failure(output, 'llm_retryable'), 'true');
});

test('an invalid request (400) is a retryable config_error', async () => {
  const {output} = await runPreflight(400, '{"error":{"message":"invalid model"}}');
  assert.equal(failure(output, 'llm_failure'), 'config_error');
  assert.equal(failure(output, 'llm_retryable'), 'true');
});

test('a bad key (401) stays fatal', async () => {
  const {output} = await runPreflight(401, '{"error":{"message":"unauthorized"}}');
  assert.equal(failure(output, 'llm_failure'), 'unauthorized');
  assert.equal(failure(output, 'llm_retryable'), 'false');
  assert.equal(failure(output, 'llm_error'), '401');
});

test('a provider error (500) stays retryable', async () => {
  const {output} = await runPreflight(500, '{"error":{"message":"overloaded"}}');
  assert.equal(failure(output, 'llm_failure'), 'server_error');
  assert.equal(failure(output, 'llm_retryable'), 'true');
});

test('an unusable 2xx body is a non-retryable content failure', async () => {
  const {output} = await runPreflight(200, 'not json');
  assert.equal(failure(output, 'llm_failure'), 'content');
  assert.equal(failure(output, 'llm_retryable'), 'false');
});
