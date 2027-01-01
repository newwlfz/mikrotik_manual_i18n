/**
 * Offline consistency guard for the constants shared conceptually between
 * `.github/workflows/heartbeat.yml` (inline `actions/github-script` loop) and
 * `tools/ci/heartbeat-decisions.mjs` (pure helpers imported by that loop).
 *
 * The workflow owns I/O and still declares a few literals inline; the helpers
 * mirror those literals so they can be unit-tested. This test only asserts the
 * values that are deliberately duplicated stay aligned — it does not couple
 * workflow-only constants (e.g. SLICE_MS, ROUNDS) to the module. No behavior
 * change, no network, no secrets.
 *
 * Run from the hub root:
 *   node --test tools/ci/heartbeat-constants.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';

import {
  ACTIVE_RUN_STATUSES,
  DEFAULT_LEASE_MS,
  DEFAULT_ROUND_MS,
  LLM_SYNC_ATTEMPT_THROTTLE_MS,
  LLM_SYNC_DEDUPE_MS,
  LLM_SYNC_FAILURE_RETRY_MS,
  LLM_SYNC_MAX_AGE_MS,
  normalizeHeartbeatState,
} from './heartbeat-decisions.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKFLOW = path.join(HERE, '../../.github/workflows/heartbeat.yml');
const MODULE = path.join(HERE, 'heartbeat-decisions.mjs');

function heartbeatScript() {
  const workflow = YAML.parse(fs.readFileSync(WORKFLOW, 'utf8'));
  const step = (workflow.jobs?.heartbeat?.steps || []).find(
    (entry) => entry.uses === 'actions/github-script@v7',
  );
  assert.ok(step, 'heartbeat github-script step not found');
  return String(step.with?.script || '');
}

const SCRIPT = heartbeatScript();
const SOURCE = fs.readFileSync(MODULE, 'utf8');

/** Extract one `const NAME = <expression>;` declaration from source text. */
function literal(source, name) {
  const match = source.match(new RegExp('\\bconst\\s+' + name + '\\s*=\\s*([^;]+);'));
  assert.ok(match, 'const ' + name + ' not found');
  return match[1].trim();
}

/**
 * Evaluate a simple arithmetic minute/hour expression such as
 * `45 * 60 * 1000` or `24 * 60 * 60 * 1000` without eval().
 */
function msFromExpression(expression) {
  const match = expression.match(/^(\d+(?:\s*\*\s*\d+)*)$/);
  assert.ok(match, 'unexpected time expression: ' + expression);
  return match[1].split(/\s*\*\s*/).reduce((acc, factor) => acc * Number(factor), 1);
}

test('workflow and heartbeat-decisions agree on duplicated time constants', () => {
  const pairs = [
    ['LEASE_MS', 'DEFAULT_LEASE_MS', DEFAULT_LEASE_MS],
    ['LLM_SYNC_MAX_AGE_MS', 'LLM_SYNC_MAX_AGE_MS', LLM_SYNC_MAX_AGE_MS],
    ['LLM_SYNC_DEDUPE_MS', 'LLM_SYNC_DEDUPE_MS', LLM_SYNC_DEDUPE_MS],
    ['LLM_SYNC_FAILURE_RETRY_MS', 'LLM_SYNC_FAILURE_RETRY_MS', LLM_SYNC_FAILURE_RETRY_MS],
    ['LLM_SYNC_ATTEMPT_THROTTLE_MS', 'LLM_SYNC_ATTEMPT_THROTTLE_MS', LLM_SYNC_ATTEMPT_THROTTLE_MS],
  ];
  for (const [workflowName, moduleName, exported] of pairs) {
    const workflowExpr = literal(SCRIPT, workflowName);
    const moduleExpr = literal(SOURCE, moduleName);
    assert.equal(workflowExpr, moduleExpr, workflowName + ' / ' + moduleName + ' drifted');
    assert.equal(msFromExpression(workflowExpr), exported, workflowName + ' vs exported value');
  }

  // ROUND_MS: workflow env default (1800000) and inline fallback must agree with
  // the documented 30-minute round used by the pure helpers.
  const roundFallback = literal(SCRIPT, 'ROUND_MS').match(/\|\|\s*(\d+)\s*\)/);
  assert.ok(roundFallback, 'ROUND_MS inline fallback not found in workflow');
  assert.equal(Number(roundFallback[1]), DEFAULT_ROUND_MS);
  const roundEnv = fs.readFileSync(WORKFLOW, 'utf8').match(/ROUND_MS:\s*'(\d+)'/);
  assert.ok(roundEnv, 'ROUND_MS env default not found in workflow');
  assert.equal(Number(roundEnv[1]), DEFAULT_ROUND_MS);
});

test('workflow ACTIVE set matches exported ACTIVE_RUN_STATUSES', () => {
  const activeExpr = literal(SCRIPT, 'ACTIVE');
  const match = activeExpr.match(/^new Set\(\[(.+)\]\)$/);
  assert.ok(match, 'unexpected ACTIVE declaration: ' + activeExpr);
  const statuses = match[1]
    .split(',')
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
  assert.deepEqual(new Set(statuses), ACTIVE_RUN_STATUSES);
});

test('normalizeHeartbeatState matches the workflow corrupt-state fallback', () => {
  // The workflow reads state/heartbeat.json as
  // `current.value && current.value !== 'corrupt' ? current.value : {}`.
  assert.match(SCRIPT, /current\.value && current\.value !== 'corrupt' \? current\.value : \{\}/);
  assert.deepEqual(normalizeHeartbeatState('corrupt'), {});
  assert.deepEqual(normalizeHeartbeatState(null), {});
  assert.deepEqual(normalizeHeartbeatState({owner: '1'}), {owner: '1'});
});
