#!/usr/bin/env node
/**
 * Close stale "sync failed: ..." issues after a successful Sync upstream
 * documentation run.
 *
 * `sync.yml` opens one issue per failed run (title = `sync failed: <run url>`)
 * but never closes it when a later run succeeds. This script is the success
 * side: it finds open stale failure issues for the same repository/workflow and
 * closes them with a comment pointing at the successful run.
 *
 * Safety rules:
 *   - only issues whose title strictly matches this repo's sync-failure format;
 *   - only issues created before the successful run;
 *   - only when the latest sync workflow run is confirmed successful (the
 *     current run is assumed successful when invoked from its own success step);
 *   - never touches unrelated issues (evolution-audit, PRs, other titles);
 *   - API errors are warnings, not a failed sync.
 *
 * Usage:
 *   node tools/ci/sync-issues.mjs --run-id=ID --run-url=URL [--repo=owner/name]
 *                                 [--sha=SHA] [--workflow=sync.yml] [--dry-run]
 *
 * Environment: GITHUB_TOKEN (or GH_TOKEN), GITHUB_REPOSITORY,
 * GITHUB_SERVER_URL, GITHUB_RUN_ID, GITHUB_SHA, GITHUB_REF_NAME.
 */

import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const SYNC_WORKFLOW = 'sync.yml';
export const SYNC_FAILURE_TITLE_PREFIX = 'sync failed: ';

const API = 'https://api.github.com';

function truncate(value, max = 400) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function parseSyncFailureIssue(title, {repo, serverUrl = 'https://github.com'} = {}) {
  if (typeof title !== 'string') return null;
  const expectedPrefix = `${SYNC_FAILURE_TITLE_PREFIX}${serverUrl}/${repo}/actions/runs/`;
  if (!title.startsWith(expectedPrefix)) return null;
  const runIdText = title.slice(expectedPrefix.length);
  if (!/^[1-9][0-9]*$/.test(runIdText)) return null;
  const runId = Number(runIdText);
  if (!Number.isSafeInteger(runId)) return null;
  return {
    runId,
    runUrl: title.slice(SYNC_FAILURE_TITLE_PREFIX.length),
  };
}

export function buildCloseComment({runId, runUrl, sha}) {
  const lines = [
    'Closing as resolved by a successful `Sync upstream documentation` run.',
    '',
    `- successful run: ${runUrl} (run ${runId})`,
  ];
  if (sha) lines.push(`- commit: \`${sha}\``);
  lines.push('');
  lines.push('This issue was opened for an earlier sync failure. The sync workflow is now succeeding, so this failure record is stale.');
  return lines.join('\n');
}

async function request(method, apiPath, {token, fetchImpl = fetch, body} = {}) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'mikrotik-manual-sync-issues',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetchImpl(`${API}${apiPath}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return {status: response.status, ok: response.ok, data, text: truncate(text, 500)};
}

function warn(message) {
  console.error(`[sync-issues] WARNING: ${message}`);
}

function info(message) {
  console.log(`[sync-issues] ${message}`);
}

async function listOpenIssues(repo, token, fetchImpl) {
  const issues = [];
  for (let page = 1; page <= 10; page++) {
    const response = await request(
      'GET',
      `/repos/${repo}/issues?state=open&per_page=100&page=${page}`,
      {token, fetchImpl},
    );
    if (response.status !== 200 || !Array.isArray(response.data)) {
      throw new Error(`cannot list issues: HTTP ${response.status} ${response.text}`);
    }
    issues.push(...response.data);
    if (response.data.length < 100) break;
  }
  return issues;
}

export async function confirmLatestSyncRunSuccessful({
  repo,
  token,
  fetchImpl = fetch,
  workflow = SYNC_WORKFLOW,
  branch,
  currentRunId,
  assumeCurrentRunSuccess = false,
}) {
  let currentRun = null;
  if (currentRunId) {
    const current = await request('GET', `/repos/${repo}/actions/runs/${Number(currentRunId)}`, {token, fetchImpl});
    if (current.status === 200 && current.data) {
      currentRun = current.data;
      if (current.data.status === 'completed') {
        if (current.data.conclusion !== 'success') {
          return {ok: false, reason: `current run ${currentRunId} concluded ${current.data.conclusion}`, currentRun};
        }
      } else if (!assumeCurrentRunSuccess) {
        return {ok: false, reason: `current run ${currentRunId} is not completed (${current.data.status})`, currentRun};
      }
      // current run is successful or assumed-successful in-progress.
    } else if (!assumeCurrentRunSuccess) {
      return {ok: false, reason: `cannot read current run ${currentRunId}: HTTP ${current.status} ${current.text}`};
    }
  }

  const qs = new URLSearchParams({per_page: '10', status: 'completed'});
  if (branch) qs.set('branch', branch);
  const response = await request(
    'GET',
    `/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/runs?${qs.toString()}`,
    {token, fetchImpl},
  );
  if (response.status !== 200) {
    return {ok: false, reason: `cannot list workflow runs: HTTP ${response.status} ${response.text}`};
  }
  const runs = Array.isArray(response.data?.workflow_runs) ? response.data.workflow_runs : [];
  const latestCompleted = runs[0] || null;
  if (!latestCompleted) {
    // No completed runs visible yet (e.g. current run is in_progress). If we are
    // running inside an assumed-successful current run, that's fine.
    if (currentRunId && assumeCurrentRunSuccess) {
      return {ok: true, reason: `current run ${currentRunId} assumed successful; no completed runs listed`, currentRun};
    }
    return {ok: false, reason: 'no completed sync workflow runs found', currentRun};
  }
  if (latestCompleted.conclusion === 'success') {
    return {ok: true, reason: `latest completed sync run ${latestCompleted.id} is successful`, currentRun, latestCompleted};
  }
  // Latest completed is not success. Allow only when current run is assumed
  // successful and is newer than the latest completed failure (it hasn't been
  // marked completed by the API yet).
  if (currentRunId && assumeCurrentRunSuccess && Number(currentRunId) !== Number(latestCompleted.id)) {
    return {ok: true, reason: `current run ${currentRunId} assumed successful; latest completed run ${latestCompleted.id} is ${latestCompleted.conclusion}`, currentRun, latestCompleted};
  }
  return {ok: false, reason: `latest completed sync run ${latestCompleted.id} concluded ${latestCompleted.conclusion}`, currentRun, latestCompleted};
}

export async function closeStaleSyncFailureIssues({
  repo,
  token,
  runId,
  runUrl,
  sha,
  serverUrl = 'https://github.com',
  workflow = SYNC_WORKFLOW,
  branch,
  dryRun = false,
  assumeCurrentRunSuccess = false,
  fetchImpl = fetch,
}) {
  const result = {
    action: 'none',
    checked: 0,
    matched: 0,
    closed: [],
    skipped: [],
    errors: [],
  };

  let latest;
  try {
    latest = await confirmLatestSyncRunSuccessful({
      repo, token, fetchImpl, workflow, branch, currentRunId: runId, assumeCurrentRunSuccess,
    });
  } catch (error) {
    const message = `cannot confirm latest sync run: ${truncate(error?.message || error)}`;
    warn(message);
    result.errors.push(message);
    return result;
  }
  if (!latest.ok) {
    warn(`refusing to close stale sync issues: ${latest.reason}`);
    result.errors.push(latest.reason);
    return result;
  }
  info(`sync-run guard ok: ${latest.reason}`);

  let issues;
  try {
    issues = await listOpenIssues(repo, token, fetchImpl);
  } catch (error) {
    const message = `cannot list issues: ${truncate(error?.message || error)}`;
    warn(message);
    result.errors.push(message);
    return result;
  }

  const currentRunCreatedAt = Date.parse(latest.currentRun?.created_at || '');
  for (const issue of issues) {
    result.checked += 1;
    if (!issue || issue.pull_request) continue;
    const parsed = parseSyncFailureIssue(issue.title, {repo, serverUrl});
    if (!parsed) continue;
    result.matched += 1;

    if (Number(parsed.runId) === Number(runId)) {
      result.skipped.push({number: issue.number, reason: 'current-run'});
      continue;
    }

    // The issue must predate the successful run. If either timestamp is
    // unavailable, fall back to run-id inequality (already checked) which is
    // safe because issue titles embed the failed run id.
    if (issue.created_at && Number.isFinite(currentRunCreatedAt)) {
      const created = Date.parse(issue.created_at);
      if (Number.isFinite(created) && created >= currentRunCreatedAt) {
        result.skipped.push({number: issue.number, reason: 'not-before-successful-run'});
        continue;
      }
    }

    const comment = buildCloseComment({runId, runUrl, sha});
    if (dryRun) {
      info(`dry-run: would close issue #${issue.number} (${issue.title})`);
      result.closed.push({number: issue.number, dryRun: true});
      continue;
    }

    const commented = await request('POST', `/repos/${repo}/issues/${issue.number}/comments`, {
      token,
      fetchImpl,
      body: {body: comment},
    });
    if (commented.status !== 201) {
      const message = `cannot comment on issue #${issue.number}: HTTP ${commented.status} ${commented.text}`;
      warn(message);
      result.errors.push(message);
      result.skipped.push({number: issue.number, reason: 'comment-failed'});
      continue;
    }

    const closed = await request('PATCH', `/repos/${repo}/issues/${issue.number}`, {
      token,
      fetchImpl,
      body: {state: 'closed'},
    });
    if (closed.status !== 200) {
      const message = `cannot close issue #${issue.number}: HTTP ${closed.status} ${closed.text}`;
      warn(message);
      result.errors.push(message);
      result.skipped.push({number: issue.number, reason: 'close-failed'});
      continue;
    }

    info(`closed stale sync issue #${issue.number}: ${issue.title}`);
    result.closed.push({number: issue.number, url: issue.html_url || null});
  }

  if (result.matched === 0) info('no stale sync failure issues found');
  else info(`matched=${result.matched} closed=${result.closed.length} errors=${result.errors.length}`);
  result.action = result.closed.length > 0 ? 'closed' : 'none';
  return result;
}

function parseArgs(argv) {
  const options = {
    repo: null,
    runId: null,
    runUrl: null,
    sha: null,
    workflow: SYNC_WORKFLOW,
    branch: null,
    serverUrl: null,
    dryRun: false,
    assumeCurrentRunSuccess: false,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--assume-current-run-success') options.assumeCurrentRunSuccess = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--repo=')) options.repo = arg.slice('--repo='.length);
    else if (arg.startsWith('--run-id=')) options.runId = arg.slice('--run-id='.length);
    else if (arg.startsWith('--run-url=')) options.runUrl = arg.slice('--run-url='.length);
    else if (arg.startsWith('--sha=')) options.sha = arg.slice('--sha='.length);
    else if (arg.startsWith('--workflow=')) options.workflow = arg.slice('--workflow='.length);
    else if (arg.startsWith('--branch=')) options.branch = arg.slice('--branch='.length);
    else if (arg.startsWith('--server-url=')) options.serverUrl = arg.slice('--server-url='.length);
    else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log('usage: node tools/ci/sync-issues.mjs --run-id=ID --run-url=URL [--repo=owner/name] [--sha=SHA] [--workflow=sync.yml] [--branch=main] [--assume-current-run-success] [--dry-run]');
    return;
  }

  const repo = options.repo || process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const serverUrl = options.serverUrl || process.env.GITHUB_SERVER_URL || 'https://github.com';
  const runId = options.runId || process.env.GITHUB_RUN_ID || '';
  const runUrl = options.runUrl || (repo && runId ? `${serverUrl}/${repo}/actions/runs/${runId}` : '');
  const sha = options.sha || process.env.GITHUB_SHA || '';
  const branch = options.branch || process.env.GITHUB_REF_NAME || '';

  if (!repo) {
    warn('GITHUB_REPOSITORY (or --repo=owner/name) is required; skipping');
    return;
  }
  if (!runId) {
    warn('GITHUB_RUN_ID (or --run-id) is required; skipping');
    return;
  }
  if (!token && !options.dryRun) {
    warn('GITHUB_TOKEN (or GH_TOKEN) is required; skipping');
    return;
  }

  const result = await closeStaleSyncFailureIssues({
    repo,
    token,
    runId: Number(runId),
    runUrl,
    sha,
    serverUrl,
    workflow: options.workflow,
    branch,
    dryRun: options.dryRun,
    assumeCurrentRunSuccess: options.assumeCurrentRunSuccess,
  });

  console.log(`[sync-issues] action=${result.action} matched=${result.matched} closed=${result.closed.length} errors=${result.errors.length}`);
  // Never fail the sync workflow because stale-issue cleanup failed.
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    warn(error && error.message ? error.message : String(error));
    // Exit 0: stale-issue cleanup must not fail a successful sync.
  });
}
