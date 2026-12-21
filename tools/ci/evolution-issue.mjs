#!/usr/bin/env node
/**
 * Open, update or close the single evolution-audit tracking issue.
 *
 * `tools/ci/evolution-audit.mjs` only writes a report. This script turns it
 * into the notification:
 *
 *   - triggers present, no open issue  -> create one (`evolution` label,
 *                                        `[evolution-audit] review needed`);
 *   - triggers present, issue open     -> comment the fresh evidence;
 *   - no triggers, issue open          -> comment a clean result and close it;
 *   - no triggers, no issue            -> do nothing (quiet by design).
 *
 * The API is plain REST over `fetch` with `GITHUB_TOKEN` (contents/issues are
 * the only permissions needed). Errors are reported as workflow warnings with
 * the HTTP status and response text; the token is only ever a request header
 * and never appears in output.
 *
 * Usage:
 *   node tools/ci/evolution-issue.mjs [--report=PATH] [--repo=owner/name] [--dry-run]
 *
 * Environment: GITHUB_TOKEN (or GH_TOKEN), GITHUB_REPOSITORY, GITHUB_SERVER_URL.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ISSUE_TITLE = '[evolution-audit] review needed';
export const ISSUE_LABEL = 'evolution';
const API = 'https://api.github.com';

function truncate(value, max = 400) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function cell(value) {
  return String(value ?? '--').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

function siteUrl(repo, serverUrl = 'https://github.com') {
  return `${serverUrl.replace(/\/$/, '')}/${repo}`;
}

/** The long body: written when the issue is created. */
export function buildIssueBody(report, {repo, serverUrl = 'https://github.com'} = {}) {
  const base = siteUrl(repo, serverUrl);
  const lines = [];
  lines.push('## Evolution audit: review due');
  lines.push('');
  lines.push(
    `Generated \`${report.generated_at}\` · policy \`${report.policy.total_entries}\` entries · ` +
      `${Object.keys(report.locales).length} locale(s) audited · **${report.triggers.length} trigger(s)**.`,
  );
  lines.push('');
  lines.push('| Severity | Trigger | Why |');
  lines.push('| --- | --- | --- |');
  for (const entry of report.triggers) {
    lines.push(`| ${cell(entry.severity)} | \`${cell(entry.id)}\` | ${cell(entry.message)} |`);
  }

  if (Object.keys(report.locales).length) {
    lines.push('', '### Locale state', '');
    lines.push('| Locale | Pending | Halted | Stalls | Last outcome | Quarantine | Intentional | Keep-English titles |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const [tag, locale] of Object.entries(report.locales)) {
      lines.push(
        `| ${tag} | ${cell(locale.chain?.pending)} | ${cell(locale.chain?.halted)} | ${cell(locale.chain?.consecutive_stalls)} | ` +
          `${cell(locale.chain?.last_outcome)} | ${cell(locale.quarantine?.active)} | ` +
          `${cell(locale.intentional_english?.entries)} | ${cell(locale.keep_english?.titles)} |`,
      );
    }
  }

  const policyRows = report.policy.files.filter((file) => file.exists);
  if (policyRows.length) {
    lines.push('', '### Policy data', '');
    lines.push('| File | Source | Entries |');
    lines.push('| --- | --- | --- |');
    for (const file of policyRows) lines.push(`| \`${file.name}\` | ${file.source} | ${file.entries} |`);
    lines.push('');
    lines.push(
      `Force-translate entries: **${report.policy.force_translate.count}** · ` +
        `dead-asset allowlist: **${report.policy.dead_assets.count}** ` +
        `(${report.policy.dead_assets.expired.length} expired, ${report.policy.dead_assets.expiring.length} expiring, ` +
        `${report.policy.dead_assets.invalid.length} invalid)`,
    );
  }

  if (report.growth && report.growth.available) {
    const total = report.growth.totals?.policy;
    lines.push(
      '',
      `Growth since \`${report.growth.since ?? 'the previous report'}\`: policy ` +
        `${total && total.delta !== null ? `${total.delta >= 0 ? '+' : ''}${total.delta} entries` : 'unknown'}.`,
    );
  }

  lines.push('', '### Evidence and next step', '');
  lines.push(`- Full machine-readable report: [\`state/evolution-report.json\`](${base}/blob/main/state/evolution-report.json)`);
  lines.push(`- Triage method and fix ladder: [\`guides/EVOLUTION.md\`](${base}/blob/main/guides/EVOLUTION.md)`);
  lines.push(`- Open items: [\`guides/EVOLUTION-BACKLOG.md\`](${base}/blob/main/guides/EVOLUTION-BACKLOG.md)`);
  lines.push('');
  lines.push('A new session should:');
  lines.push('1. read the report and this issue, then refresh the live state (`EVOLUTION.md` §3.1 / §6);');
  lines.push('2. match each trigger to a backlog item (or open one) and classify it with the buckets in `EVOLUTION.md` §3.5;');
  lines.push('3. fix the layer, not the number, and put the before/after evidence in the commit;');
  lines.push('4. update `EVOLUTION-BACKLOG.md` and close this issue only when the trigger is resolved or deliberately accepted.');
  return `${lines.join('\n')}\n`;
}

/** The short body posted on an existing issue. */
export function buildIssueComment(report, {repo, serverUrl = 'https://github.com'} = {}) {
  const base = siteUrl(repo, serverUrl);
  const lines = [];
  if (report.triggers.length === 0) {
    lines.push(`Audit clean at \`${report.generated_at}\`: no triggers. Closing this issue.`);
  } else {
    lines.push(`Audit update \`${report.generated_at}\`: **${report.triggers.length} trigger(s)**.`);
    lines.push('');
    lines.push('| Severity | Trigger | Why |');
    lines.push('| --- | --- | --- |');
    for (const entry of report.triggers) {
      lines.push(`| ${cell(entry.severity)} | \`${cell(entry.id)}\` | ${cell(entry.message)} |`);
    }
    const pending = Object.entries(report.locales)
      .map(([tag, locale]) => `${tag}: pending ${cell(locale.chain?.pending)}, stalls ${cell(locale.chain?.consecutive_stalls)}, quarantine ${cell(locale.quarantine?.active)}`)
      .join(' · ');
    if (pending) lines.push('', pending);
    lines.push('', `Report: [\`state/evolution-report.json\`](${base}/blob/main/state/evolution-report.json) · Triage: [\`EVOLUTION.md\`](${base}/blob/main/guides/EVOLUTION.md)`);
  }
  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// REST
// ---------------------------------------------------------------------------

async function request(method, route, {token, body, fetchImpl = fetch}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'evolution-issue',
  };
  // Header only. Never logged, never in the URL.
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetchImpl(`${API}${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    return {status: 0, data: null, text: `network: ${error.message}`};
  }
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return {status: response.status, data, text: truncate(text)};
}

function warn(message) {
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=evolution-audit issue::${message}`);
  else console.error(`warning: ${message}`);
}

function info(message) {
  console.log(`[evolution-issue] ${message}`);
}

async function ensureLabel(repo, token, fetchImpl) {
  const current = await request('GET', `/repos/${repo}/labels/${encodeURIComponent(ISSUE_LABEL)}`, {token, fetchImpl});
  if (current.status === 200) return true;
  if (current.status !== 404) {
    warn(`cannot read label ${ISSUE_LABEL}: HTTP ${current.status} ${current.text}`);
    return false;
  }
  const created = await request('POST', `/repos/${repo}/labels`, {
    token,
    fetchImpl,
    body: {name: ISSUE_LABEL, color: 'd93f0b', description: 'Evolution audit: chain / policy review due'},
  });
  if (created.status === 201 || created.status === 422) return true; // 422: raced another creator
  warn(`cannot create label ${ISSUE_LABEL}: HTTP ${created.status} ${created.text}`);
  return false;
}

async function findOpenIssue(repo, token, fetchImpl) {
  const response = await request(
    'GET',
    `/repos/${repo}/issues?state=open&labels=${encodeURIComponent(ISSUE_LABEL)}&per_page=100`,
    {token, fetchImpl},
  );
  if (response.status !== 200 || !Array.isArray(response.data)) {
    throw new Error(`cannot list issues: HTTP ${response.status} ${response.text}`);
  }
  return response.data.find((issue) => !issue.pull_request && issue.title === ISSUE_TITLE) || null;
}

/**
 * Perform the notification. Returns `{action, issue}` where action is
 * `none`, `created`, `commented` or `closed`.
 */
export async function publishIssue({
  report,
  repo,
  token,
  fetchImpl = fetch,
  dryRun = false,
  serverUrl = 'https://github.com',
}) {
  const hasTriggers = report.triggers.length > 0;
  let issue = null;
  try {
    issue = await findOpenIssue(repo, token, fetchImpl);
  } catch (error) {
    warn(error.message);
    if (!dryRun) return {action: 'none', issue: null};
  }

  if (!hasTriggers && !issue) return {action: 'none', issue: null};

  if (dryRun) {
    if (hasTriggers && !issue) return {action: 'would-create', issue: null};
    if (hasTriggers && issue) return {action: 'would-comment', issue};
    return {action: 'would-close', issue};
  }

  if (hasTriggers) {
    await ensureLabel(repo, token, fetchImpl);
    if (!issue) {
      const created = await request('POST', `/repos/${repo}/issues`, {
        token,
        fetchImpl,
        body: {
          title: ISSUE_TITLE,
          labels: [ISSUE_LABEL],
          body: buildIssueBody(report, {repo, serverUrl}),
        },
      });
      if (created.status !== 201) {
        warn(`cannot create the tracking issue: HTTP ${created.status} ${created.text}`);
        return {action: 'none', issue: null};
      }
      info(`created issue #${created.data.number}: ${created.data.html_url}`);
      return {action: 'created', issue: created.data};
    }
    const commented = await request('POST', `/repos/${repo}/issues/${issue.number}/comments`, {
      token,
      fetchImpl,
      body: {body: buildIssueComment(report, {repo, serverUrl})},
    });
    if (commented.status !== 201) {
      warn(`cannot comment on issue #${issue.number}: HTTP ${commented.status} ${commented.text}`);
      return {action: 'none', issue};
    }
    info(`commented on issue #${issue.number}: ${issue.html_url}`);
    return {action: 'commented', issue};
  }

  // Clean audit and an open issue: say so and close it without extra noise.
  const commented = await request('POST', `/repos/${repo}/issues/${issue.number}/comments`, {
    token,
    fetchImpl,
    body: {body: buildIssueComment(report, {repo, serverUrl})},
  });
  if (commented.status !== 201) {
    warn(`cannot comment on issue #${issue.number}: HTTP ${commented.status} ${commented.text}`);
    return {action: 'none', issue};
  }
  const closed = await request('PATCH', `/repos/${repo}/issues/${issue.number}`, {
    token,
    fetchImpl,
    body: {state: 'closed'},
  });
  if (closed.status !== 200) {
    warn(`cannot close issue #${issue.number}: HTTP ${closed.status} ${closed.text}`);
    return {action: 'commented', issue};
  }
  info(`closed issue #${issue.number}: ${issue.html_url}`);
  return {action: 'closed', issue};
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const options = {reportPath: 'state/evolution-report.json', repo: null, dryRun: false};
  for (const arg of argv) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--report=')) options.reportPath = arg.slice('--report='.length);
    else if (arg.startsWith('--repo=')) options.repo = arg.slice('--repo='.length);
    else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log('usage: node tools/ci/evolution-issue.mjs [--report=PATH] [--repo=owner/name] [--dry-run]');
    return;
  }
  const reportFile = path.isAbsolute(options.reportPath)
    ? options.reportPath
    : path.join(REPO_ROOT, options.reportPath);
  if (!fs.existsSync(reportFile)) {
    warn(`report not found at ${reportFile}; nothing to publish`);
    return;
  }
  const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  const repo = options.repo || process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com';

  if (!repo) {
    console.error('GITHUB_REPOSITORY (or --repo=owner/name) is required');
    process.exitCode = 1;
    return;
  }
  if (!token && !options.dryRun) {
    console.error('GITHUB_TOKEN (or GH_TOKEN) is required');
    process.exitCode = 1;
    return;
  }

  if (options.dryRun) {
    const issue = token
      ? await findOpenIssue(repo, token).catch((error) => {
          warn(error.message);
          return null;
        })
      : null;
    const hasTriggers = report.triggers.length > 0;
    const action = hasTriggers ? (issue ? 'would-comment' : 'would-create') : issue ? 'would-close' : 'none';
    console.log(`[evolution-issue] dry-run: action=${action}${issue ? ` issue=#${issue.number}` : ''} triggers=${report.triggers.length}`);
    if (action === 'would-create') console.log(buildIssueBody(report, {repo, serverUrl}));
    else if (action === 'would-comment' || action === 'would-close') console.log(buildIssueComment(report, {repo, serverUrl}));
    return;
  }

  const result = await publishIssue({report, repo, token, serverUrl});
  console.log(`[evolution-issue] action=${result.action}${result.issue ? ` issue=#${result.issue.number}` : ''}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    // An API failure is a warning, not a red audit: the report is still useful.
    warn(error && error.message ? error.message : String(error));
  });
}
