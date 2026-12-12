/**
 * Integration test for the "Chain preflight (halted / next_attempt)" step of
 * pages.yml.
 *
 * The step is an inline shell program, so the test extracts that exact `run`
 * block from the shipped workflow (YAML-parsed, not copied) and executes it in
 * a temporary repository with a prepared state/chain.json. Covered:
 *
 *   - a future next_attempt still skips a scheduled/backoff run;
 *   - a content push (push / repository_dispatch) ignores that backoff and
 *     treats the run as due;
 *   - halted keeps winning over a content push (only force bypasses it);
 *   - force still bypasses everything;
 *   - the override is a no-op on state: running twice changes nothing.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/ci/chain-preflight.test.mjs
 */

import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKFLOW = path.join(HERE, '../../.github/workflows/pages.yml');

function preflightScript() {
  const workflow = YAML.parse(fs.readFileSync(WORKFLOW, 'utf8'));
  const steps = workflow.jobs?.translate?.steps || [];
  const step = steps.find((entry) => entry.name === 'Chain preflight (halted / next_attempt)');
  assert.ok(step, 'Chain preflight step not found');
  assert.equal(typeof step.run, 'string');
  return step.run;
}

const SCRIPT = preflightScript();

function tempChain({halted = false, nextAttempt = 0} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-preflight-'));
  fs.mkdirSync(path.join(dir, 'state'));
  fs.writeFileSync(
    path.join(dir, 'state/chain.json'),
    `${JSON.stringify({schema: 1, halted, next_attempt: nextAttempt, pending: 100}, null, 2)}\n`,
  );
  return dir;
}

/** Run the shipped preflight once and return its GITHUB_OUTPUT + captured logs. */
function runPreflight(dir, {force = 'false', event = 'schedule'} = {}) {
  const output = path.join(dir, 'github-output.txt');
  const summary = path.join(dir, 'summary.md');
  fs.writeFileSync(output, '');
  fs.writeFileSync(summary, '');
  const result = spawnSync('bash', [], {
    cwd: dir,
    input: SCRIPT,
    encoding: 'utf8',
    env: {
      ...process.env,
      FORCE: force,
      EVENT_NAME: event,
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: summary,
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const values = {};
  for (const line of fs.readFileSync(output, 'utf8').split('\n')) {
    const index = line.indexOf('=');
    if (index > 0) values[line.slice(0, index)] = line.slice(index + 1);
  }
  return {values, log: `${result.stdout}${result.stderr}`, summary: fs.readFileSync(summary, 'utf8')};
}

const future = () => Date.now() + 30 * 60 * 1000;

test('a future next_attempt still skips a scheduled run', () => {
  const dir = tempChain({nextAttempt: future()});
  const {values} = runPreflight(dir, {event: 'schedule'});
  assert.equal(values.skip, 'true');
  assert.equal(values.reason, 'not_due');
});

test('a content push ignores the old backoff and runs', () => {
  for (const event of ['push', 'repository_dispatch']) {
    const dir = tempChain({nextAttempt: future()});
    const {values, log} = runPreflight(dir, {event});
    assert.equal(values.skip, 'false', `${event} should run`);
    assert.equal(values.reason, '', `${event} has no skip reason`);
    assert.match(log, /内容已推送/);
  }
});

test('halted wins over a content push, force still bypasses halted', () => {
  const dir = tempChain({halted: true, nextAttempt: future()});
  const pushed = runPreflight(dir, {event: 'push'});
  assert.equal(pushed.values.skip, 'true');
  assert.equal(pushed.values.reason, 'halted');

  const forced = runPreflight(dir, {event: 'push', force: 'true'});
  assert.equal(forced.values.skip, 'false');
});

test('force bypasses a future next_attempt', () => {
  const dir = tempChain({nextAttempt: future()});
  const {values} = runPreflight(dir, {event: 'schedule', force: 'true'});
  assert.equal(values.skip, 'false');
});

test('the content-push override is idempotent and does not rewrite chain state', () => {
  const dir = tempChain({nextAttempt: future()});
  const before = fs.readFileSync(path.join(dir, 'state/chain.json'), 'utf8');
  const first = runPreflight(dir, {event: 'push'});
  const second = runPreflight(dir, {event: 'push'});
  assert.deepEqual(first.values, second.values);
  assert.equal(fs.readFileSync(path.join(dir, 'state/chain.json'), 'utf8'), before);
});
