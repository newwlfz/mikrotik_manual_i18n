#!/usr/bin/env node
/**
 * Commit and push one or more state files with configurable retry/backoff.
 *
 * Shared by hub workflows that persist state JSON to main (evolution-audit,
 * fidelity, sync-llm-config, sync-locale-code). Heartbeat uses a different
 * model (Contents API lease CAS) and must NOT use this helper.
 *
 * The helper is intentionally parameterized so workflows keep their existing
 * semantics (message, paths, retry count/backoff, autostash, quietness,
 * rebase-failure handling, post-commit path check). It does not "normalize"
 * those differences.
 */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

function usage() {
  return [
    'usage: node tools/ci/commit-state-file.mjs --file <path> --message <msg> [options]',
    '  --file <path>                 repo-relative file to stage (repeatable, required)',
    '  --message <msg>               commit message (required)',
    '  --branch <name>               target branch (default: main)',
    '  --max-attempts <n>            push attempts (default: 3)',
    '  --backoffs <sec,sec,...>      backoff seconds per retry (default: 5,15,45)',
    '  --autostash                   pass --autostash to git rebase',
    '  --quiet                       pass -q to commit/fetch/rebase/push',
    '  --fetch-fallback              ignore fetch failure (`git fetch || true`)',
    '  --rebase-failure <mode>       abort-skip-push | abort-continue | abort-exit-soft (default: abort-skip-push)',
    '  --allow-only <path>           allowed committed path (repeatable; defaults to --file values)',
    '  --check-commit-paths          verify HEAD commit contains only allowed paths',
    '  --allow-only-mode <mode>      error | warn (default: error)',
    '  --label <name>                log prefix label (default: state-commit)',
    '  --no-change-message <msg>     message when there is nothing to commit',
    '  --rebase-conflict-message <msg>  warning when rebase conflicts',
    '  --push-rejected-title <title> warning title for rejected push (default: push 被拒)',
    '  --push-rejected-message <msg> warning body for rejected push ({attempt},{backoff})',
    '  --final-warning-title <title> final warning title after retries exhausted/break',
    '  --final-warning-message <msg> final warning body',
    '  --push-failure-warning <msg>  warning for single-attempt push failure',
    '  --allow-only-error-message <msg>  custom error message for disallowed commit paths',
    '  --allow-only-warn-message <msg>   custom warning message for disallowed commit paths',
    '  --git-user-name <name>        git user.name (default: github-actions[bot])',
    '  --git-user-email <email>      git user.email (default: 41898282+github-actions[bot]@users.noreply.github.com)',
    '  --no-set-git-user             do not configure git user',
    '  --soft-push-failure           warn and exit 0 when push is not confirmed (keeps job green)',
    '  --dry-run                     print planned actions; do not run mutating git commands',
    '  --help                        show this text',
  ].join('\n');
}

function splitCsv(value) {
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseArgs(argv) {
  const out = {
    files: [],
    message: '',
    branch: 'main',
    maxAttempts: 3,
    backoffs: [5, 15, 45],
    autostash: false,
    quiet: false,
    fetchFallback: false,
    rebaseFailure: 'abort-skip-push',
    allowOnly: [],
    checkCommitPaths: false,
    allowOnlyMode: 'error',
    label: 'state-commit',
    noChangeMessage: '',
    rebaseConflictMessage: '',
    pushRejectedTitle: 'push 被拒',
    pushRejectedMessage: '',
    finalWarningTitle: '',
    finalWarningMessage: '',
    pushFailureWarning: '',
    allowOnlyErrorMessage: '',
    allowOnlyWarnMessage: '',
    gitUserName: 'github-actions[bot]',
    gitUserEmail: '41898282+github-actions[bot]@users.noreply.github.com',
    setGitUser: true,
    softPushFailure: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') { out.help = true; continue; }
    if (arg === '--autostash') { out.autostash = true; continue; }
    if (arg === '--quiet') { out.quiet = true; continue; }
    if (arg === '--fetch-fallback') { out.fetchFallback = true; continue; }
    if (arg === '--check-commit-paths') { out.checkCommitPaths = true; continue; }
    if (arg === '--no-set-git-user') { out.setGitUser = false; continue; }
    if (arg === '--soft-push-failure') { out.softPushFailure = true; continue; }
    if (arg === '--dry-run') { out.dryRun = true; continue; }

    const eq = arg.indexOf('=');
    const key = eq >= 0 ? arg.slice(0, eq) : arg;
    const inline = eq >= 0 ? arg.slice(eq + 1) : null;
    const takeValue = () => {
      if (inline !== null) return inline;
      i++;
      if (i >= argv.length) throw new Error(`missing value for ${arg}`);
      return argv[i];
    };

    switch (key) {
      case '--file': out.files.push(takeValue()); break;
      case '--message': out.message = takeValue(); break;
      case '--branch': out.branch = takeValue(); break;
      case '--max-attempts': out.maxAttempts = Number.parseInt(takeValue(), 10); break;
      case '--backoffs': out.backoffs = splitCsv(takeValue()).map((v) => Number.parseInt(v, 10)); break;
      case '--rebase-failure': out.rebaseFailure = takeValue(); break;
      case '--allow-only': out.allowOnly.push(takeValue()); break;
      case '--allow-only-mode': out.allowOnlyMode = takeValue(); break;
      case '--label': out.label = takeValue(); break;
      case '--no-change-message': out.noChangeMessage = takeValue(); break;
      case '--rebase-conflict-message': out.rebaseConflictMessage = takeValue(); break;
      case '--push-rejected-title': out.pushRejectedTitle = takeValue(); break;
      case '--push-rejected-message': out.pushRejectedMessage = takeValue(); break;
      case '--final-warning-title': out.finalWarningTitle = takeValue(); break;
      case '--final-warning-message': out.finalWarningMessage = takeValue(); break;
      case '--push-failure-warning': out.pushFailureWarning = takeValue(); break;
      case '--allow-only-error-message': out.allowOnlyErrorMessage = takeValue(); break;
      case '--allow-only-warn-message': out.allowOnlyWarnMessage = takeValue(); break;
      case '--git-user-name': out.gitUserName = takeValue(); break;
      case '--git-user-email': out.gitUserEmail = takeValue(); break;
      default:
        throw new Error(`unknown argument: ${arg}`);
    }
  }

  if (!out.help) validateConfig(out);
  if (out.allowOnly.length === 0) out.allowOnly = [...out.files];
  return out;
}

export function validateConfig(out) {
  if (!Array.isArray(out.files) || out.files.length === 0) throw new Error('at least one --file is required');
  if (out.files.some((f) => !f || typeof f !== 'string')) throw new Error('--file must be a non-empty string');
  if (!out.message || typeof out.message !== 'string') throw new Error('--message is required');
  if (!out.branch || typeof out.branch !== 'string') throw new Error('--branch must not be empty');
  if (!Number.isInteger(out.maxAttempts) || out.maxAttempts < 1) throw new Error('--max-attempts must be a positive integer');
  if (!Array.isArray(out.backoffs) || out.backoffs.some((n) => !Number.isInteger(n) || n < 0)) {
    throw new Error('--backoffs must be a CSV of non-negative integers');
  }
  if (!['abort-skip-push', 'abort-continue', 'abort-exit-soft'].includes(out.rebaseFailure)) {
    throw new Error('--rebase-failure must be abort-skip-push, abort-continue, or abort-exit-soft');
  }
  if (!['error', 'warn'].includes(out.allowOnlyMode)) {
    throw new Error('--allow-only-mode must be error or warn');
  }
  if (out.allowOnly.some((f) => !f || typeof f !== 'string')) throw new Error('--allow-only must be a non-empty string');
}

function gitArgs(base, quiet) {
  // Insert -q in a position that is valid for the subcommand.
  if (!quiet) return base;
  const [cmd, sub, ...rest] = base;
  if (cmd !== 'git') return base;
  if (sub === 'commit' || sub === 'fetch' || sub === 'rebase' || sub === 'push') {
    return [cmd, sub, '-q', ...rest];
  }
  return base;
}

function formatMsg(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

export function defaultMessages(config) {
  const label = config.label || 'state-commit';
  const files = config.files.join(', ');
  return {
    noChange: config.noChangeMessage || `[${label}] no change in ${files}`,
    nothingStaged: `[${label}] nothing staged`,
    rebaseConflict:
      config.rebaseConflictMessage ||
      `::warning title=${label} rebase 失败::第 {attempt} 次 rebase 冲突，中止并保留远端状态。`,
    pushRejected:
      config.pushRejectedMessage ||
      `::warning title=${config.pushRejectedTitle}::第 {attempt} 次被拒（远端又有新提交），{backoff}s 后重试。`,
    finalWarning:
      config.finalWarningMessage ||
      `::warning title=${config.finalWarningTitle || `${label} 报告未提交`}::连续 ${config.maxAttempts} 次 push 被拒；${files} 未更新，下一轮会重试。`,
    pushFailureWarning:
      config.pushFailureWarning || `::warning::state push failed`,
    pushed: `[${label}] pushed to ${config.branch} (attempt {attempt})`,
    committedPathsMismatch:
      `commit contains unexpected paths: {paths}`,
  };
}

function runOk(io, args, opts = {}) {
  const res = io.run(args[0], args.slice(1), opts);
  return {res, ok: res.status === 0};
}

function capture(io, args, opts = {}) {
  const res = io.run(args[0], args.slice(1), { ...opts, encoding: 'utf8' });
  return {res, ok: res.status === 0, stdout: String(res.stdout || ''), stderr: String(res.stderr || '')};
}

export function computeBackoff(config, attempt) {
  // attempt is 1-based (the attempt that just failed before retry).
  if (Array.isArray(config.backoffs) && config.backoffs.length > 0) {
    const idx = Math.min(attempt - 1, config.backoffs.length - 1);
    return config.backoffs[idx];
  }
  // Fallback matches evolution/fidelity's ladder.
  let backoff = attempt * 5;
  if (attempt >= 2) backoff = 15;
  if (attempt >= 3) backoff = 45;
  return backoff;
}

export async function execute(config, io) {
  validateConfig(config);
  if (config.allowOnly.length === 0) config.allowOnly = [...config.files];
  const messages = defaultMessages(config);
  const files = config.files;
  const qflag = config.quiet;

  const plan = {actions: [], config: { ...config }};
  const record = (action) => { plan.actions.push(action); if (config.dryRun) io.log(`[dry-run] ${action}`); };

  // 1) No-op check (porcelain, handles untracked files too).
  const statusArgs = ['git', 'status', '--porcelain', '--', ...files];
  record(`check-status: ${statusArgs.join(' ')}`);
  if (!config.dryRun) {
    const {ok, stdout} = capture(io, statusArgs);
    // If git status itself fails, treat as error (don't silently no-op).
    if (!ok) {
      io.error(`[${config.label}] git status failed`);
      return {ok: false, reason: 'status-failed', plan};
    }
    if (stdout.trim() === '') {
      io.log(messages.noChange);
      return {ok: true, noOp: true, reason: 'no-change', plan};
    }
    io.log(`[${config.label}] state diff: ${stdout.trim().split('\n').join(' | ')}`);
  }

  // 2) Configure git user.
  if (config.setGitUser) {
    record(`git-config user.name/email`);
    if (!config.dryRun) {
      const name = runOk(io, ['git', 'config', 'user.name', config.gitUserName]);
      const email = runOk(io, ['git', 'config', 'user.email', config.gitUserEmail]);
      if (!name.ok || !email.ok) {
        io.error(`[${config.label}] failed to configure git user`);
        return {ok: false, reason: 'git-config-failed', plan};
      }
    }
  }

  // 3) Stage files.
  record(`git-add: ${files.join(', ')}`);
  if (!config.dryRun) {
    const {ok} = runOk(io, ['git', 'add', '--', ...files]);
    if (!ok) {
      io.error(`[${config.label}] git add failed`);
      return {ok: false, reason: 'add-failed', plan};
    }
  }

  // 4) Nothing staged guard.
  record('check-staged');
  if (!config.dryRun) {
    const {res} = runOk(io, ['git', 'diff', '--cached', '--quiet', '--', ...files]);
    if (res.status === 0) {
      // exit 0 from --quiet means no diff (nothing staged)
      io.log(messages.nothingStaged);
      return {ok: true, noOp: true, reason: 'nothing-staged', plan};
    }
    if (res.status !== 1) {
      // Only exit 1 means there is a diff; anything else (e.g. 128) is an error.
      io.error(`[${config.label}] git diff --cached failed (exit ${res.status})`);
      return {ok: false, reason: 'staged-diff-check-failed', plan};
    }
    // exit 1 means there is a diff (something staged) - proceed.
  }

  // 5) Commit.
  const commitArgs = gitArgs(['git', 'commit', '-m', config.message], qflag);
  record(`commit: ${config.message}`);
  if (!config.dryRun) {
    const {ok} = runOk(io, commitArgs);
    if (!ok) {
      io.error(`[${config.label}] git commit failed`);
      return {ok: false, reason: 'commit-failed', plan};
    }
  }

  // 6) Optional post-commit path allowlist check.
  if (config.checkCommitPaths) {
    record(`check-commit-paths allowOnly=${config.allowOnly.join(',')}`);
    if (!config.dryRun) {
      const {ok, stdout} = capture(io, ['git', 'diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']);
      if (ok) {
        const paths = stdout.split('\n').map((s) => s.trim()).filter(Boolean);
        const allowed = new Set(config.allowOnly);
        const disallowed = paths.filter((p) => !allowed.has(p));
        const missingAllowed = config.allowOnly.length > 0 && paths.length === 0;
        if (disallowed.length > 0 || missingAllowed) {
          const detail = disallowed.length > 0 ? disallowed.join(', ') : '(no paths)';
          const msg = formatMsg(messages.committedPathsMismatch, {paths: detail});
          if (config.allowOnlyMode === 'error') {
            const errMsg = config.allowOnlyErrorMessage
              ? formatMsg(config.allowOnlyErrorMessage, {paths: disallowed.join('\n') || detail, detail})
              : `::error title=state commit contains unexpected paths::${disallowed.join('\n') || detail}`;
            io.error(errMsg);
            return {ok: false, reason: 'disallowed-paths', disallowed, plan};
          }
          const warnMsg = config.allowOnlyWarnMessage
            ? formatMsg(config.allowOnlyWarnMessage, {paths: detail, detail})
            : `::warning::${msg}`;
          io.warn(warnMsg);
        }
      } else {
        // If we cannot inspect, be conservative.
        if (config.allowOnlyMode === 'error') {
          io.error(`[${config.label}] failed to inspect committed paths`);
          return {ok: false, reason: 'commit-path-inspection-failed', plan};
        }
        io.warn(`[${config.label}] failed to inspect committed paths`);
      }
    }
  }

  // 7) Push with retry / rebase.
  const branch = config.branch;
  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    record(`fetch origin ${branch} (attempt ${attempt})`);
    if (!config.dryRun) {
      const fetchArgs = gitArgs(['git', 'fetch', 'origin', branch], qflag);
      const fetchRes = runOk(io, fetchArgs);
      if (!fetchRes.ok && !config.fetchFallback) {
        io.error(`[${config.label}] git fetch failed`);
        return {ok: false, reason: 'fetch-failed', attempt, plan};
      }
    }

    const rebaseArgs = ['git', 'rebase'];
    if (qflag) rebaseArgs.push('-q');
    if (config.autostash) rebaseArgs.push('--autostash');
    rebaseArgs.push(`origin/${branch}`);
    record(`rebase origin/${branch} (attempt ${attempt})`);
    if (!config.dryRun) {
      const rebaseRes = runOk(io, rebaseArgs);
      if (!rebaseRes.ok) {
        if (config.rebaseFailure === 'abort-skip-push' || config.rebaseFailure === 'abort-exit-soft') {
          io.warn(formatMsg(messages.rebaseConflict, {attempt, branch}));
          runOk(io, ['git', 'rebase', '--abort']);
          if (config.rebaseFailure === 'abort-exit-soft') {
            return {ok: config.softPushFailure ? true : false, pushed: false, reason: 'rebase-conflict', plan};
          }
          break;
        }
        // abort-continue: silently abort and continue to push (matches sync-locale-code/llm-config).
        runOk(io, ['git', 'rebase', '--abort']);
      }
    }

    const pushArgs = gitArgs(['git', 'push', 'origin', `HEAD:${branch}`], qflag);
    record(`push HEAD:${branch} (attempt ${attempt})`);
    if (!config.dryRun) {
      const pushRes = runOk(io, pushArgs);
      if (pushRes.ok) {
        io.log(formatMsg(messages.pushed, {attempt, branch}));
        return {ok: true, pushed: true, attempts: attempt, plan};
      }
    } else {
      // In dry-run we can't know; show the plan only.
      continue;
    }

    if (attempt >= config.maxAttempts) break;
    const backoff = computeBackoff(config, attempt);
    record(`sleep ${backoff}s before retry`);
    io.warn(formatMsg(messages.pushRejected, {attempt, backoff, branch}));
    if (!config.dryRun) await io.sleep(backoff);
  }

  if (config.dryRun) {
    io.log(`[${config.label}] dry-run complete`);
    return {ok: true, dryRun: true, plan};
  }

  // Final failure/warning.
  if (config.maxAttempts <= 1) {
    io.warn(messages.pushFailureWarning);
  } else {
    io.warn(messages.finalWarning);
  }
  return {ok: config.softPushFailure ? true : false, pushed: false, reason: 'push-not-confirmed', plan};
}

function realRun(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd || process.cwd(),
    env: opts.env || process.env,
    encoding: opts.encoding || 'utf8',
    stdio: opts.stdio || ['ignore', 'pipe', 'pipe'],
  });
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    error: res.error,
  };
}

function realSleep(seconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, seconds) * 1000);
  });
}

export function createIO(overrides = {}) {
  return {
    run: overrides.run || realRun,
    sleep: overrides.sleep || realSleep,
    log: overrides.log || ((msg) => console.log(msg)),
    warn: overrides.warn || ((msg) => console.warn(msg)),
    error: overrides.error || ((msg) => console.error(msg)),
  };
}

export async function main(argv = process.argv.slice(2), ioOverrides = {}) {
  let config;
  try {
    config = parseArgs(argv);
  } catch (err) {
    console.error(`[state-commit] ${err.message}`);
    console.error(usage());
    process.exit(2);
  }
  if (config.help) {
    console.log(usage());
    return;
  }
  const io = createIO(ioOverrides);
  try {
    const result = await execute(config, io);
    if (!result.ok) process.exit(1);
  } catch (err) {
    console.error(`[${config.label || 'state-commit'}] ${err.message}`);
    process.exit(1);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`[state-commit] ${err.message}`);
    process.exit(1);
  });
}
