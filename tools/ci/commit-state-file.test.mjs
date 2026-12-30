import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {parseArgs, computeBackoff, execute, createIO} from './commit-state-file.mjs';

function sh(cmd, args, cwd) {
  const res = spawnSync(cmd, args, {cwd, encoding: 'utf8'});
  if (res.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed: ${res.stderr || res.stdout}`);
  }
  return String(res.stdout || '').trim();
}

function git(cwd, ...args) {
  return sh('git', args, cwd);
}

function initRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'state-commit-'));
  const origin = path.join(root, 'origin.git');
  const work = path.join(root, 'work');
  git(root, 'init', '--bare', '--initial-branch=main', origin);
  git(root, 'clone', origin, work);
  git(work, 'config', 'user.name', 'Test');
  git(work, 'config', 'user.email', 'test@example.com');
  fs.writeFileSync(path.join(work, 'README.md'), 'seed\n');
  git(work, 'add', 'README.md');
  git(work, 'commit', '-m', 'init');
  git(work, 'push', '-u', 'origin', 'main');
  return {root, origin, work};
}

test('parseArgs: defaults and required fields', () => {
  const cfg = parseArgs(['--file', 'state/a.json', '--message', 'chore: x [skip ci]']);
  assert.deepEqual(cfg.files, ['state/a.json']);
  assert.equal(cfg.message, 'chore: x [skip ci]');
  assert.equal(cfg.branch, 'main');
  assert.equal(cfg.maxAttempts, 3);
  assert.deepEqual(cfg.backoffs, [5, 15, 45]);
  assert.equal(cfg.autostash, false);
  assert.equal(cfg.quiet, false);
  assert.equal(cfg.fetchFallback, false);
  assert.equal(cfg.rebaseFailure, 'abort-skip-push');
  assert.equal(cfg.checkCommitPaths, false);
  assert.deepEqual(cfg.allowOnly, ['state/a.json']); // defaults to files
});

test('parseArgs: retry/backoff/attempt and mode flags', () => {
  const cfg = parseArgs([
    '--file', 'state/llm-config.json',
    '--message', 'm',
    '--max-attempts', '1',
    '--backoffs', '5,15,45',
    '--autostash',
    '--quiet',
    '--fetch-fallback',
    '--rebase-failure', 'abort-continue',
    '--check-commit-paths',
    '--allow-only', 'state/llm-config.json',
    '--allow-only-mode', 'warn',
    '--label', 'llm-sync',
    '--soft-push-failure',
  ]);
  assert.equal(cfg.maxAttempts, 1);
  assert.deepEqual(cfg.backoffs, [5, 15, 45]);
  assert.equal(cfg.autostash, true);
  assert.equal(cfg.quiet, true);
  assert.equal(cfg.fetchFallback, true);
  assert.equal(cfg.rebaseFailure, 'abort-continue');
  assert.equal(cfg.checkCommitPaths, true);
  assert.equal(cfg.allowOnlyMode, 'warn');
  assert.equal(cfg.label, 'llm-sync');
  assert.equal(cfg.softPushFailure, true);
});

test('parseArgs: rejects bad values', () => {
  assert.throws(() => parseArgs(['--message', 'm']), /--file/);
  assert.throws(() => parseArgs(['--file', 'a', '--message', 'm', '--max-attempts', '0']), /positive integer/);
  assert.throws(() => parseArgs(['--file', 'a', '--message', 'm', '--rebase-failure', 'wat']), /abort-skip-push/);
  assert.throws(() => parseArgs(['--file', 'a', '--message', 'm', '--allow-only-mode', 'wat']), /error|warn/);
});

test('computeBackoff uses configured sequence', () => {
  const cfg = {backoffs: [5, 15, 45]};
  assert.equal(computeBackoff(cfg, 1), 5);
  assert.equal(computeBackoff(cfg, 2), 15);
  assert.equal(computeBackoff(cfg, 3), 45);
  assert.equal(computeBackoff(cfg, 9), 45); // clamps to last
});

test('no-op when unchanged (temp git repo)', async () => {
  const {work} = initRepo();
  fs.mkdirSync(path.join(work, 'state'), {recursive: true});
  fs.writeFileSync(path.join(work, 'state/evolution-report.json'), '{"a":1}\n');
  git(work, 'add', 'state/evolution-report.json');
  git(work, 'commit', '-m', 'add state');
  git(work, 'push');

  const logs = [];
  const io = createIO({
    run: (cmd, args, opts) => spawnSync(cmd, args, {cwd: work, encoding: 'utf8', ...opts}),
    sleep: async () => { throw new Error('should not sleep'); },
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/evolution-report.json',
    '--message', 'chore(evolution): audit report 2026-01-01 [skip ci]',
    '--label', 'evolution-audit',
  ]), io);

  assert.equal(result.ok, true);
  assert.equal(result.noOp, true);
  assert.match(logs.join('\n'), /no change in state\/evolution-report\.json/);
});

test('rejects disallowed committed path (temp git repo)', async () => {
  const {work} = initRepo();
  fs.mkdirSync(path.join(work, 'state'), {recursive: true});
  fs.writeFileSync(path.join(work, 'state/locale-code.json'), '{"hub_sha":"abc"}\n');
  // Create an extra staged file to simulate a dirty runner: we commit via helper
  // but also plant a second file that is staged into same commit by making it staged before.
  // Easier: stage an extra file ourselves and then run helper logic partially is hard.
  // Instead, create the disallowed file and stage it manually, then use helper with dry-run? No.
  // Realistic path: a workflow accidentally stages another file. We'll simulate by making
  // the helper see a commit containing an extra path: create a pre-staged extra file and
  // let the helper run but the helper will only `git add` the allowed file.
  // That would NOT create a disallowed commit. So to test detection we need the commit to
  // actually contain the bad path. That means the bad path must be staged too.
  // Simulate: manually build a commit that contains both paths, then check detection by
  // invoking execute in a "post-commit" situation is not how helper works.
  // Instead, test via injectable runner on dry-run plan? Not enough.
  // Better: put an already-staged unrelated file in the index, then run helper; since helper
  // only adds the allowed file but commits whatever is staged, the unrelated staged file will
  // be included => detection should fire.
  fs.writeFileSync(path.join(work, 'UNRELATED.txt'), 'oops\n');
  git(work, 'add', 'UNRELATED.txt'); // pre-staged dirty file

  const logs = [];
  const io = createIO({
    run: (cmd, args, opts) => spawnSync(cmd, args, {cwd: work, encoding: 'utf8', ...opts}),
    sleep: async () => {},
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/locale-code.json',
    '--message', 'chore(code): record sync state 2026-01-01T00:00:00Z [skip ci]',
    '--max-attempts', '1',
    '--quiet',
    '--fetch-fallback',
    '--rebase-failure', 'abort-continue',
    '--check-commit-paths',
    '--allow-only', 'state/locale-code.json',
    '--allow-only-mode', 'error',
    '--label', 'code-sync',
    '--soft-push-failure',
  ]), io);

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'disallowed-paths');
  assert.match(logs.join('\n'), /state commit contains unexpected paths/);
});

test('dry-run shows command plan without mutating (injectable runner)', async () => {
  const calls = [];
  const logs = [];
  const io = createIO({
    run: (cmd, args) => {
      calls.push([cmd, ...args].join(' '));
      // Simulate "has changes" for status, and "has staged diff" for diff --cached --quiet
      if (cmd === 'git' && args[0] === 'status') return {status: 0, stdout: ' M state/fidelity.json\n', stderr: ''};
      if (cmd === 'git' && args[0] === 'diff' && args[1] === '--cached') return {status: 1, stdout: '', stderr: ''}; // staged diff exists
      if (cmd === 'git' && args[0] === 'diff-tree') return {status: 0, stdout: 'state/fidelity.json\n', stderr: ''};
      return {status: 0, stdout: '', stderr: ''};
    },
    sleep: async (s) => { calls.push(`sleep ${s}`); },
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/fidelity.json',
    '--message', 'chore(fidelity): sample 2026-01-01 [skip ci]',
    '--branch', 'main',
    '--max-attempts', '3',
    '--backoffs', '5,15,45',
    '--autostash',
    '--label', 'fidelity',
    '--dry-run',
  ]), io);

  assert.equal(result.ok, true);
  assert.equal(result.dryRun, true);
  const plan = result.plan.actions.join('\n');
  assert.match(plan, /check-status: git status --porcelain -- state\/fidelity.json/);
  assert.match(plan, /git-add: state\/fidelity\.json/);
  assert.match(plan, /commit: chore\(fidelity\): sample 2026-01-01 \[skip ci\]/);
  assert.match(plan, /fetch origin main \(attempt 1\)/);
  assert.match(plan, /rebase origin\/main \(attempt 1\)/);
  assert.match(plan, /push HEAD:main \(attempt 1\)/);
  // dry-run should not actually call mutating git commands (no sleep, no real push)
  assert.deepEqual(calls, []); // status was checked? no - dry-run returns before running status
  assert.match(logs.join('\n'), /dry-run/);
});

test('command construction for single-attempt quiet B-mode (injectable runner)', async () => {
  const calls = [];
  const io = createIO({
    run: (cmd, args) => {
      calls.push([cmd, ...args]);
      if (cmd === 'git' && args[0] === 'status') return {status: 0, stdout: '?? state/llm-config.json\n', stderr: ''};
      if (cmd === 'git' && args[0] === 'diff' && args[1] === '--cached' && args.includes('--quiet')) return {status: 1, stdout: '', stderr: ''};
      if (cmd === 'git' && args[0] === 'diff-tree') return {status: 0, stdout: 'state/llm-config.json\n', stderr: ''};
      return {status: 0, stdout: '', stderr: ''};
    },
    sleep: async () => { throw new Error('no sleep expected'); },
    log: () => {},
    warn: () => {},
    error: () => {},
  });

  const result = await execute(parseArgs([
    '--file', 'state/llm-config.json',
    '--message', 'chore(llm): record config fingerprint 2026-01-01T00:00:00Z [skip ci]',
    '--max-attempts', '1',
    '--quiet',
    '--fetch-fallback',
    '--rebase-failure', 'abort-continue',
    '--check-commit-paths',
    '--allow-only', 'state/llm-config.json',
    '--allow-only-mode', 'warn',
    '--label', 'llm-sync',
    '--soft-push-failure',
  ]), io);

  assert.equal(result.ok, true);
  assert.equal(result.pushed, true);
  // commit should be quiet
  assert.ok(calls.some((c) => c.join(' ') === 'git commit -q -m chore(llm): record config fingerprint 2026-01-01T00:00:00Z [skip ci]'));
  // fetch/rebase/push should be quiet and no autostash
  assert.ok(calls.some((c) => c.join(' ') === 'git fetch -q origin main'));
  assert.ok(calls.some((c) => c.join(' ') === 'git rebase -q origin/main'));
  assert.ok(calls.some((c) => c.join(' ') === 'git push -q origin HEAD:main'));
  // no autostash
  assert.ok(!calls.some((c) => c.includes('--autostash')));
});

test('happy path commits and pushes to local bare origin', async () => {
  const {work, origin} = initRepo();
  fs.mkdirSync(path.join(work, 'state'), {recursive: true});
  fs.writeFileSync(path.join(work, 'state/fidelity.json'), '{"sampled":1}\n');

  const logs = [];
  const io = createIO({
    run: (cmd, args, opts) => spawnSync(cmd, args, {cwd: work, encoding: 'utf8', ...opts}),
    sleep: async () => { throw new Error('no sleep expected'); },
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/fidelity.json',
    '--message', 'chore(fidelity): sample 2026-01-01 [skip ci]',
    '--max-attempts', '3',
    '--backoffs', '5,15,45',
    '--autostash',
    '--label', 'fidelity',
  ]), io);

  assert.equal(result.ok, true);
  assert.equal(result.pushed, true);
  assert.equal(result.attempts, 1);
  const head = git(work, 'rev-parse', 'HEAD');
  const originHead = git(work, 'ls-remote', '--heads', origin, 'main').split(/\s+/)[0];
  assert.equal(originHead, head);
  const msg = git(work, 'log', '-1', '--pretty=%s');
  assert.equal(msg, 'chore(fidelity): sample 2026-01-01 [skip ci]');
  const names = git(work, 'diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD');
  assert.equal(names, 'state/fidelity.json');
});

test('rebase conflict in abort-exit-soft mode warns once and exits soft (fidelity pattern)', async () => {
  const calls = [];
  const logs = [];
  const io = createIO({
    run: (cmd, args) => {
      calls.push([cmd, ...args]);
      if (cmd === 'git' && args[0] === 'status') {
        return {status: 0, stdout: ' M state/fidelity.json\n', stderr: ''};
      }
      if (cmd === 'git' && args[0] === 'diff' && args[1] === '--cached') {
        return {status: 1, stdout: '', stderr: ''};
      }
      if (cmd === 'git' && args[0] === 'rebase' && args.includes('--autostash')) {
        return {status: 1, stdout: '', stderr: 'CONFLICT'};
      }
      if (cmd === 'git' && args[0] === 'rebase' && args[1] === '--abort') {
        return {status: 0, stdout: '', stderr: ''};
      }
      return {status: 0, stdout: '', stderr: ''};
    },
    sleep: async () => { throw new Error('should not sleep'); },
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/fidelity.json',
    '--message', 'chore(fidelity): sample 2026-01-01 [skip ci]',
    '--max-attempts', '3',
    '--backoffs', '5,15,45',
    '--autostash',
    '--rebase-failure', 'abort-exit-soft',
    '--soft-push-failure',
    '--label', 'fidelity',
    '--rebase-conflict-message', '::warning title=基线样本 rebase 冲突::提交被跳过',
    '--final-warning-title', '基线样本未能推送',
    '--final-warning-message', '::warning title=基线样本未能推送::请检查是否有并发写入',
  ]), io);

  assert.equal(result.ok, true);
  assert.equal(result.pushed, false);
  assert.equal(result.reason, 'rebase-conflict');
  assert.ok(!calls.some((c) => c[0] === 'git' && c[1] === 'push'));
  assert.ok(calls.some((c) => c.join(' ') === 'git rebase --abort'));
  const warnings = logs.filter((m) => m.startsWith('WARN:'));
  assert.equal(warnings.length, 1);
  assert.ok(warnings[0].includes('基线样本 rebase 冲突'));
});

test('non-diff failure from git diff --cached --quiet fails instead of proceeding to commit', async () => {
  const calls = [];
  const logs = [];
  const io = createIO({
    run: (cmd, args) => {
      calls.push([cmd, ...args].join(' '));
      if (cmd === 'git' && args[0] === 'status') {
        return {status: 0, stdout: ' M state/fidelity.json\n', stderr: ''};
      }
      if (cmd === 'git' && args[0] === 'diff' && args[1] === '--cached' && args.includes('--quiet')) {
        return {status: 128, stdout: '', stderr: 'fatal: not a git repository'};
      }
      return {status: 0, stdout: '', stderr: ''};
    },
    sleep: async () => { throw new Error('should not sleep'); },
    log: (m) => logs.push(m),
    warn: (m) => logs.push(`WARN:${m}`),
    error: (m) => logs.push(`ERR:${m}`),
  });

  const result = await execute(parseArgs([
    '--file', 'state/fidelity.json',
    '--message', 'chore(fidelity): sample 2026-01-01 [skip ci]',
    '--label', 'fidelity',
  ]), io);

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'staged-diff-check-failed');
  assert.ok(!calls.some((c) => c.startsWith('git commit')));
  assert.match(logs.join('\n'), /git diff --cached failed \(exit 128\)/);
});
