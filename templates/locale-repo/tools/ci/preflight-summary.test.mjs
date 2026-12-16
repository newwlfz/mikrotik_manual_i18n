/**
 * Integration test for the "Preflight LLM check" step of pages.yml.
 *
 * The step is an inline shell program that shells out to
 * `npm run verify:llm -- --quick`, so the test extracts the shipped `run` block
 * from the workflow, substitutes the one input expression GitHub would render
 * (`inputs.publish_on_llm_error`), and runs it with a fake `npm` on PATH that
 * prints the machine-readable lines `verify:llm` would print.
 *
 * Covered:
 *   - a chain that was skipped (halted / not_due) but whose LLM preflight
 *     failed must surface a warning and a job-summary line, not a clean
 *     success: the run stays green by design, but the failure is visible;
 *   - a non-skipped run keeps the hard `::error` and does not claim the chain
 *     was skipped;
 *   - a successful preflight reports ok=true.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/ci/preflight-summary.test.mjs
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
const STEP_NAME = 'Preflight LLM check (fail fast on 401/402/403/429)';

function preflightScript() {
  const workflow = YAML.parse(fs.readFileSync(WORKFLOW, 'utf8'));
  const steps = workflow.jobs?.translate?.steps || [];
  const step = steps.find((entry) => entry.name === STEP_NAME);
  assert.ok(step, 'Preflight LLM check step not found');
  assert.equal(typeof step.run, 'string');
  // GitHub renders expressions before the shell sees them; pin the input.
  const script = step.run.replace(/\$\{\{\s*inputs\.publish_on_llm_error\s*\}\}/g, 'false');
  assert.doesNotMatch(script, /\$\{\{/, 'unexpected unrendered expression in the preflight step');
  return script;
}

const SCRIPT = preflightScript();

/** Put a fake `npm` first on PATH that prints `stdout` and exits with `status`. */
function fakeNpm(dir, {stdout = '', status = 1} = {}) {
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin);
  const out = path.join(dir, 'npm-out.txt');
  fs.writeFileSync(out, `${stdout}\n`);
  fs.writeFileSync(
    path.join(bin, 'npm'),
    `#!/bin/bash\ncat ${JSON.stringify(out)}\nexit ${status}\n`,
  );
  fs.chmodSync(path.join(bin, 'npm'), 0o755);
}

/** Run the shipped preflight once and return its outputs, log and summary. */
function runPreflight(dir, {skip = 'true', reason = 'halted'} = {}) {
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
      PATH: `${path.join(dir, 'bin')}:${process.env.PATH}`,
      RUNNER_TEMP: dir,
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: summary,
      SKIP: skip,
      SKIP_REASON: reason,
    },
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  const values = {};
  for (const line of fs.readFileSync(output, 'utf8').split('\n')) {
    const index = line.indexOf('=');
    if (index > 0) values[line.slice(0, index)] = line.slice(index + 1);
  }
  return {
    values,
    log: `${result.stdout}${result.stderr}`,
    summary: fs.readFileSync(summary, 'utf8'),
  };
}

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-summary-'));
}

test('a skipped chain with a failed preflight is visible in the summary, not a clean success', () => {
  const dir = tempDir();
  fakeNpm(dir, {stdout: 'llm_failure=config_error\nllm_retryable=true', status: 1});
  const {values, log, summary} = runPreflight(dir, {skip: 'true', reason: 'halted'});

  assert.equal(values.ok, 'false');
  assert.equal(values.failure, 'config_error');
  assert.equal(values.retryable, 'true');
  assert.match(log, /::warning title=链已跳过但 LLM 预检失败::/);
  assert.doesNotMatch(log, /::error title=LLM 预检失败/, 'a skipped run does not add a hard error');
  assert.match(summary, /链已跳过（halted）/);
  assert.match(summary, /LLM 预检失败/);
  assert.match(summary, /config_error/);
});

test('a non-skipped preflight failure keeps the hard error', () => {
  const dir = tempDir();
  fakeNpm(dir, {stdout: 'llm_error=401\nllm_failure=unauthorized\nllm_retryable=false', status: 1});
  const {values, log, summary} = runPreflight(dir, {skip: 'false', reason: ''});

  assert.equal(values.ok, 'false');
  assert.equal(values.llm_error, '401');
  assert.match(log, /::error title=LLM 预检失败/);
  assert.doesNotMatch(log, /::warning title=链已跳过/);
  assert.doesNotMatch(summary, /链已跳过/);
});

test('a successful preflight reports ok=true', () => {
  const dir = tempDir();
  fakeNpm(dir, {stdout: 'OK: LLM preflight passed', status: 0});
  const {values, log} = runPreflight(dir, {skip: 'true', reason: 'halted'});

  assert.equal(values.ok, 'true');
  assert.equal(values.retryable, 'false');
  assert.doesNotMatch(log, /::warning title=链已跳过/);
});
