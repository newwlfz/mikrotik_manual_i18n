/**
 * Integration test for the "Record chain state" step of pages.yml.
 *
 * The step is an inline `node - <<'NODE'` program, so the test extracts that
 * exact heredoc from the workflow (dedented like the YAML run block) and runs it
 * in a temporary directory with a prepared state/chain.json. That way the
 * assertion is about the shipped workflow, not about a copy of its logic.
 *
 * Covered:
 *   - three no-progress batches -> consecutive_stalls=3, a real 30 min backoff,
 *     halted=false and last_outcome=no_progress (the old code wrote pass);
 *   - a batch whose pending decreases resets the counter and the backoff;
 *   - without the prev-pending input the previous chain.pending is used.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/ci/chain-state.test.mjs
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

/** The inline program of the "Record chain state" step, dedented. */
function chainStateScript() {
  const lines = fs.readFileSync(WORKFLOW, 'utf8').split('\n');
  const step = lines.findIndex((line) => /^\s*- name: Record chain state\s*$/.test(line));
  assert.ok(step >= 0, 'Record chain state step not found');
  const start = lines.findIndex(
    (line, index) => index > step && /^\s*node - <<'NODE'\s*$/.test(line),
  );
  assert.ok(start >= 0, 'inline node heredoc not found');
  const indent = lines[start].match(/^\s*/)[0].length;
  const script = [];
  for (let index = start + 1; index < lines.length; index++) {
    if (lines[index].trim() === 'NODE') return script.join('\n');
    const line = lines[index];
    script.push(line.slice(Math.min(indent, line.match(/^\s*/)[0].length)));
  }
  throw new Error('unterminated NODE heredoc');
}

const SCRIPT = chainStateScript();

test('the Record chain state step receives the LLM configuration env', () => {
  // The inline program reads process.env.LLM_MODEL / LLM_BASE_URL / LLM_TIMEOUT_MS.
  // A missing env entry is silent (llm_config stays null), so assert the wiring
  // in the shipped YAML, not just the program.
  const workflow = YAML.parse(fs.readFileSync(WORKFLOW, 'utf8'));
  const step = (workflow.jobs?.translate?.steps || []).find(
    (entry) => entry.name === 'Record chain state',
  );
  assert.ok(step, 'Record chain state step not found');
  for (const name of ['LLM_MODEL', 'LLM_BASE_URL', 'LLM_TIMEOUT_MS']) {
    assert.ok(step.env && name in step.env, `${name} must be passed to the record step`);
  }
});

function tempStateDir(initial) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chain-state-'));
  fs.mkdirSync(path.join(dir, 'state'));
  fs.writeFileSync(path.join(dir, 'state/chain.json'), `${JSON.stringify(initial, null, 2)}\n`);
  return dir;
}

/** Run one batch and return {state, output, before, after}. */
function runRound(dir, env) {
  const before = Date.now();
  const result = spawnSync(process.execPath, ['-'], {
    cwd: dir,
    input: SCRIPT,
    encoding: 'utf8',
    env: {
      ...process.env,
      GATE: 'pass',
      LLM_ERROR: '',
      JOB_STATUS: 'success',
      RUN_ID: '1',
      PREFLIGHT_RETRYABLE: 'false',
      PREFLIGHT_FAILURE: '',
      ...env,
    },
  });
  const after = Date.now();
  assert.equal(result.status, 0, result.stderr);
  return {
    state: JSON.parse(fs.readFileSync(path.join(dir, 'state/chain.json'), 'utf8')),
    output: `${result.stdout}${result.stderr}`,
    before,
    after,
  };
}

test('three no-progress batches record a stall and a 30 minute backoff', () => {
  const dir = tempStateDir({schema: 1, pending: 100, consecutive_stalls: 0, halted: false});

  const first = runRound(dir, {PENDING: '100', PREV_PENDING: '100'});
  assert.equal(first.state.consecutive_stalls, 1);
  assert.equal(first.state.last_outcome, 'no_progress');
  assert.equal(first.state.halted, false);
  assert.ok(first.state.next_attempt > first.before + 5 * 60 * 1000, 'a no-progress batch backs off');

  const second = runRound(dir, {PENDING: '100', PREV_PENDING: '100'});
  assert.equal(second.state.consecutive_stalls, 2);
  assert.equal(second.state.last_outcome, 'no_progress');

  const third = runRound(dir, {PENDING: '100', PREV_PENDING: '100'});
  assert.equal(third.state.consecutive_stalls, 3);
  assert.equal(third.state.last_outcome, 'no_progress');
  assert.equal(third.state.halted, false, 'a stall backs off, it never halts permanently');
  const backoff = third.state.next_attempt - third.after;
  assert.ok(
    backoff >= 29 * 60 * 1000 && backoff <= 31 * 60 * 1000,
    `expected a 30 minute backoff, got ${Math.round(backoff / 60000)} minutes`,
  );
  assert.match(third.output, /翻译无进展/);
  assert.match(third.output, /no_progress/);
});

test('a decreasing batch resets the stall counter and the backoff', () => {
  const dir = tempStateDir({schema: 1, pending: 100, consecutive_stalls: 3, halted: false});
  const round = runRound(dir, {PENDING: '90', PREV_PENDING: '100'});
  assert.equal(round.state.consecutive_stalls, 0);
  assert.equal(round.state.last_outcome, 'pass');
  assert.equal(round.state.next_attempt, 0);
});

test('without the prev-pending input the previous chain.pending is compared', () => {
  const dir = tempStateDir({schema: 1, pending: 100, consecutive_stalls: 0, halted: false});
  const round = runRound(dir, {PENDING: '100', PREV_PENDING: ''});
  assert.equal(round.state.consecutive_stalls, 1);
  assert.equal(round.state.last_outcome, 'no_progress');
});

test('a pending increase is content growth: due immediately, not a stall', () => {
  const dir = tempStateDir({schema: 1, pending: 100, consecutive_stalls: 2, halted: false});
  const round = runRound(dir, {PENDING: '120', PREV_PENDING: '100'});
  assert.equal(round.state.consecutive_stalls, 0, 'content growth resets the stall counter');
  assert.equal(round.state.next_attempt, 0, 'the next batch is due immediately');
  assert.equal(round.state.halted, false);
  assert.equal(round.state.last_outcome, 'pass');
  assert.match(round.output, /pending increased 100 -> 120/);

  // Idempotent: the same pending value on the next run is "no progress" again,
  // so content growth cannot keep the chain permanently unthrottled.
  const again = runRound(dir, {PENDING: '120', PREV_PENDING: ''});
  assert.equal(again.state.last_outcome, 'no_progress');
  assert.ok(again.state.next_attempt > again.after, 'a repeated pending value backs off');
});

test('a model-deprecated preflight failure (410 -> config_error) retries in 10 minutes, no halt', () => {
  // The provider answered HTTP 410 ModelDeprecated: verify:llm reports
  // llm_failure=config_error / llm_retryable=true. That is configuration-
  // transient (change LLM_MODEL), never a permanent halt.
  const dir = tempStateDir({schema: 1, pending: 43245, halted: false});
  const round = runRound(dir, {
    GATE: 'fail',
    LLM_ERROR: '',
    PREFLIGHT_RETRYABLE: 'true',
    PREFLIGHT_FAILURE: 'config_error',
    LLM_MODEL: 'muse-ember-1.1-free',
    LLM_BASE_URL: 'https://llm.example/v1',
  });
  assert.equal(round.state.halted, false, 'a retired model must not halt the chain');
  assert.equal(round.state.last_outcome, 'retryable');
  assert.equal(round.state.preflight_failure, 'config_error');
  assert.equal(round.state.preflight_retryable, true);
  const backoff = round.state.next_attempt - round.after;
  assert.ok(
    backoff >= 9 * 60 * 1000 && backoff <= 11 * 60 * 1000,
    `expected a 10 minute backoff, got ${Math.round(backoff / 60000)} minutes`,
  );
  // The configuration that failed is recorded so a later model change unhalts.
  assert.deepEqual(round.state.llm_config, {
    model: 'muse-ember-1.1-free',
    base_url: 'https://llm.example/v1',
    timeout_ms: null,
  });
});

test('a 401 preflight failure still halts for 6 hours', () => {
  const dir = tempStateDir({schema: 1, pending: 100, halted: false});
  const round = runRound(dir, {
    GATE: 'fail',
    LLM_ERROR: '401',
    PENDING: '100',
    PREFLIGHT_RETRYABLE: 'false',
    PREFLIGHT_FAILURE: 'unauthorized',
  });
  assert.equal(round.state.halted, true, 'auth failures are fatal for the chain');
  assert.equal(round.state.last_outcome, 'halted');
  const backoff = round.state.next_attempt - round.after;
  assert.ok(backoff >= 5.9 * 3600 * 1000, `expected a 6 hour backoff, got ${Math.round(backoff / 60000)} minutes`);
});

test('429 keeps its own backoff branch and never halts on the first hit', () => {
  const dir = tempStateDir({schema: 1, pending: 100, halted: false});
  const round = runRound(dir, {GATE: 'fail', LLM_ERROR: '429', PREFLIGHT_RETRYABLE: 'false'});
  assert.equal(round.state.last_outcome, 'rate_limited');
  assert.equal(round.state.consecutive_429, 1);
  assert.equal(round.state.halted, false);
  assert.ok(round.state.next_attempt >= round.before + 60 * 1000, 'at least one minute');
  assert.ok(round.state.next_attempt <= round.after + 6 * 3600 * 1000, 'at most six hours');
});

test('a content-shaped failure still halts', () => {
  const dir = tempStateDir({schema: 1, pending: 100, halted: false});
  const round = runRound(dir, {
    GATE: 'fail',
    LLM_ERROR: '',
    PENDING: '100',
    PREFLIGHT_RETRYABLE: 'false',
    PREFLIGHT_FAILURE: '',
  });
  assert.equal(round.state.halted, true);
  assert.equal(round.state.last_outcome, 'halted');
  assert.ok(round.state.next_attempt - round.after >= 5.9 * 3600 * 1000);
});
