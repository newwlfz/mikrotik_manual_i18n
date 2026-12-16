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
 *   - a halted chain is unhalted when the LLM configuration changed (the run
 *     starts with a different LLM_MODEL / LLM_BASE_URL than the one recorded in
 *     chain.json), and stays halted when the configuration is unchanged;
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

function tempChain({halted = false, nextAttempt = 0, llmConfig = null} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-preflight-'));
  fs.mkdirSync(path.join(dir, 'state'));
  fs.writeFileSync(
    path.join(dir, 'state/chain.json'),
    `${JSON.stringify(
      Object.assign(
        {schema: 1, halted, next_attempt: nextAttempt, pending: 100},
        llmConfig ? {llm_config: llmConfig} : {},
      ),
      null,
      2,
    )}\n`,
  );
  return dir;
}

/** Run the shipped preflight once and return its GITHUB_OUTPUT + captured logs. */
function runPreflight(dir, {force = 'false', event = 'schedule', model = '', baseUrl = ''} = {}) {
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
      LLM_MODEL: model,
      LLM_BASE_URL: baseUrl,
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

test('a halted chain unhalts when the LLM model changed', () => {
  const dir = tempChain({
    halted: true,
    nextAttempt: future(),
    llmConfig: {model: 'muse-ember-1.1-free', base_url: 'https://llm.example/v1'},
  });
  const {values, log, summary} = runPreflight(dir, {
    model: 'subq-savant-1.4-free',
    baseUrl: 'https://llm.example/v1',
  });
  assert.equal(values.skip, 'false', 'a changed model unhalts the chain');
  assert.equal(values.reason, '');
  assert.match(log, /unhalt: llm config changed muse-ember-1\.1-free -> subq-savant-1\.4-free/);
  assert.doesNotMatch(summary, /链状态跳过/, 'the run is not skipped after the unhalt');
  // The decision is in-run only; chain.json is rewritten by the record step.
  const state = JSON.parse(fs.readFileSync(path.join(dir, 'state/chain.json'), 'utf8'));
  assert.equal(state.halted, true, 'chain preflight does not rewrite state');
});

test('a halted chain with an unchanged LLM config still skips', () => {
  const dir = tempChain({
    halted: true,
    nextAttempt: future(),
    llmConfig: {model: 'subq-savant-1.4-free', base_url: 'https://llm.example/v1'},
  });
  const {values, log} = runPreflight(dir, {
    model: 'subq-savant-1.4-free',
    baseUrl: 'https://llm.example/v1',
  });
  assert.equal(values.skip, 'true');
  assert.equal(values.reason, 'halted');
  assert.doesNotMatch(log, /unhalt: llm config changed/);
});

test('an old halted chain without a recorded config unhalts once', () => {
  // State written before llm_config existed: nothing recorded means "unknown",
  // so the first run after the upgrade gets one honest attempt.
  const dir = tempChain({halted: true, nextAttempt: future()});
  const {values, log} = runPreflight(dir, {
    model: 'subq-savant-1.4-free',
    baseUrl: 'https://llm.example/v1',
  });
  assert.equal(values.skip, 'false');
  assert.match(log, /unhalt: llm config changed <unrecorded> -> subq-savant-1\.4-free/);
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
