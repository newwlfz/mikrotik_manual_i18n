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
