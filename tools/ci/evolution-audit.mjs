#!/usr/bin/env node
/**
 * Evolution audit: is a new human/agent session needed?
 *
 * This is the automation behind `guides/EVOLUTION.md` §4.4 ("Review triggers")
 * and the backlog. It gathers three families of facts, compares them with the
 * previous committed report, and turns the difference into a short list of
 * triggers:
 *
 *   1. policy data   - entry counts of the case-specific YAML under
 *                      `templates/locale-repo/config/` (the authoritative copy)
 *                      and the hub subset in `config/`; the temporary
 *                      force-translate list; dead-asset allowlist expiry;
 *   2. locale health - per locale repository (from `locales.json`, excluding
 *                      the default and `available: false`): chain state,
 *                      the last batch journal, the intentional-English ledger,
 *                      quarantine and keep-English locks, read through the
 *                      GitHub contents API;
 *   3. growth        - policy entries and pending compared with the previous
 *                      `state/evolution-report.json`.
 *
 * A trigger does **not** fail the process: the workflow opens one tracking
 * issue instead, so a scheduled run that finds work stays green and the
 * notification is the issue, not a red run. Exit 1 is reserved for a script
 * error (a broken registry, an unwritable report, ...).
 *
 * Usage:
 *   node tools/ci/evolution-audit.mjs                 # audit, write the report
 *   node tools/ci/evolution-audit.mjs --dry-run       # audit, print JSON, no write
 *   node tools/ci/evolution-audit.mjs --json          # write, also print JSON
 *   node tools/ci/evolution-audit.mjs --summary       # Markdown for the job summary
 *   node tools/ci/evolution-audit.mjs --root=DIR --report=PATH
 *
 * Token: `CROSS_REPO_TOKEN` (preferred, the fine-grained PAT that can read the
 * locale repositories) or `GITHUB_TOKEN`. It is only ever put in a request
 * header; no error message contains it.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';

export const SCHEMA = 1;
export const REPORT_PATH = 'state/evolution-report.json';
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Trigger thresholds. These are deliberately conservative: the audit is a
 * reminder to review, not a second release gate, and a noisy reminder is
 * ignored. Tune them here (and in the report's `thresholds` field) rather than
 * in the workflow.
 */
export const THRESHOLDS = Object.freeze({
  /** `consecutive_stalls` at which the chain is clearly not converging (the
   *  chain itself turns a 429 into a halt at 3). */
  consecutiveStalls: 3,
  /** A quarantined block that already failed this often is a review case even
   *  before the ledger's own `after_failures: 3` cooldown. */
  quarantineFailures: 2,
  /** Total active quarantine entries that justify a look at the reasons. */
  quarantineActive: 5,
  /** Dead-asset `until` dates this close are reported before they fail a gate. */
  deadAssetWarnDays: 14,
  /** Policy-data growth: percent ... */
  growthPercent: 0.2,
  /** ... but never on a tiny count (a 0 -> 3 file is not a trend) ... */
  growthMinDelta: 5,
  /** ... and always at this absolute delta, whatever the percentage. */
  growthAbsoluteDelta: 25,
});

/** The shared policy files. The template copy is authoritative. */
const POLICY_FILES = [
  'english-only-blocks.yml',
  'technical-headings.yml',
  'force-translate.yml',
  'policy-blocks.yml',
  'dead-asset-refs.yml',
  'known-translations.yml',
  'translation-exclusions.yml',
  'translation-rules.yml',
  'compliance-headings.yml',
];

/** Where a policy file can live. `template` wins when both copies exist. */
const POLICY_SOURCES = [
  {source: 'template', dir: 'templates/locale-repo/config'},
  {source: 'hub', dir: 'config'},
];

/** Committed state files read from each locale repository. */
export const LOCALE_FILES = Object.freeze({
  chain: 'state/chain.json',
  run: 'work/translate/run.json',
  intentional_english: 'work/translate/intentional-english.json',
  quarantine: 'work/translate/quarantine.json',
  keep_english: 'work/translate/keep-english.json',
});

const SEVERITY_ORDER = {critical: 0, high: 1, medium: 2, low: 3};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** UTC day (`YYYY-MM-DD`), the unit the dead-asset allowlist uses. */
export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both `YYYY-MM-DD`), or null. */
function daysBetween(from, to) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.round((b - a) / 86_400_000);
}

/** Epoch milliseconds -> ISO, for state fields stored as numbers. */
function epochToIso(value) {
  return typeof value === 'number' && value > 0 ? new Date(value).toISOString() : null;
}

function truncate(value, max = 200) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// ---------------------------------------------------------------------------
// Policy data
// ---------------------------------------------------------------------------

/**
 * Count the entries of a policy document: every array under any key, at any
 * depth, is one collection of entries (locale lists in known-translations,
 * `blocks`, `rules`, the top-level dead-asset list, ...). Scalars (`schema`,
 * `structure`) are not entries.
 */
export function countCollections(document) {
  const counts = {};
  const walk = (node, prefix) => {
    if (Array.isArray(node)) {
      counts[prefix || 'entries'] = node.length;
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      const name = prefix ? `${prefix}.${key}` : key;
      if (Array.isArray(value)) counts[name] = value.length;
      else if (value && typeof value === 'object') walk(value, name);
    }
  };
  walk(document, '');
  return counts;
}

/**
 * For a YAML list item, was there a comment directly above it? This is the
 * only practical way to check "every force-translate entry says why it is
 * temporary": the entries are bare strings, so the reason lives in the
 * comment, not in a field.
 */
export function listItemsWithoutComment(raw) {
  const lines = raw.split(/\r?\n/);
  const undocumented = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^\s*-\s+(.+)$/.exec(lines[index]);
    if (!match) continue;
    let documented = false;
    for (let back = index - 1; back >= 0; back -= 1) {
      const line = lines[back].trimEnd();
      if (!line.trim()) continue;
      if (line.trimStart().startsWith('#')) documented = true;
      break;
    }
    if (!documented) undocumented.push({line: index + 1, value: truncate(match[1], 120)});
  }
  return undocumented;
}

/** Fields that must carry a reason, per policy file. */
const REASON_FIELDS = {
  'policy-blocks.yml': 'reason',
  'translation-exclusions.yml': 'reason',
};

/** Entries of a policy document that a reviewer can identify. */
function policyEntries(document, file) {
  if (Array.isArray(document)) return document;
  if (document && Array.isArray(document.blocks)) return document.blocks;
  if (document && Array.isArray(document.rules)) return document.rules;
  if (document && Array.isArray(document.exclusions)) return document.exclusions;
  if (document && Array.isArray(document.headings)) return document.headings;
  if (file === 'known-translations.yml' && document && typeof document === 'object') {
    return Object.entries(document)
      .filter(([, value]) => Array.isArray(value))
      .flatMap(([locale, rules]) => rules.map((rule, index) => ({locale, index, ...rule})));
  }
  return [];
}

function auditPolicyFile(root, {source, dir}, name, now) {
  const file = path.join(root, dir, name);
  const record = {
    name,
    source,
    path: path.join(dir, name).split(path.sep).join('/'),
    exists: fs.existsSync(file),
    entries: 0,
    counts: {},
    entries_without_documented_reason: [],
    parse_error: null,
  };
  if (!record.exists) return record;

  const raw = fs.readFileSync(file, 'utf8');
  let document;
  try {
    document = YAML.parse(raw);
  } catch (error) {
    record.parse_error = truncate(error.message);
    return record;
  }
  record.counts = countCollections(document);
  record.entries = Object.values(record.counts).reduce((sum, count) => sum + count, 0);

  const reasonField = REASON_FIELDS[name];
  if (reasonField) {
    record.entries_without_documented_reason = policyEntries(document, name)
      .map((entry, index) => ({entry, index}))
      .filter(({entry}) => !entry || !String(entry[reasonField] ?? '').trim())
      .map(({entry, index}) => ({
        index,
        id: entry && typeof entry === 'object' ? entry.id ?? entry.ref ?? null : null,
        missing: reasonField,
      }));
  } else if (name === 'dead-asset-refs.yml') {
    record.entries_without_documented_reason = policyEntries(document, name)
      .map((entry, index) => ({entry, index}))
      .filter(({entry}) => !entry || !String(entry.reason ?? '').trim() || !String(entry.until ?? '').trim())
      .map(({entry, index}) => ({
        index,
        ref: entry && typeof entry === 'object' ? entry.ref ?? null : null,
        missing: [
          !entry || !String(entry.reason ?? '').trim() ? 'reason' : null,
          !entry || !String(entry.until ?? '').trim() ? 'until' : null,
        ].filter(Boolean),
      }));
  } else if (name === 'force-translate.yml') {
    record.entries_without_documented_reason = listItemsWithoutComment(raw);
  } else if (name === 'translation-rules.yml') {
    record.entries_without_documented_reason = policyEntries(document, name)
      .map((entry, index) => ({entry, index}))
      .filter(({entry}) => !entry || !String(entry.statement ?? '').trim() || !String(entry.enforced_by ?? '').trim())
      .map(({entry, index}) => ({
        index,
        id: entry && typeof entry === 'object' ? entry.id ?? null : null,
        missing: [
          !entry || !String(entry.statement ?? '').trim() ? 'statement' : null,
          !entry || !String(entry.enforced_by ?? '').trim() ? 'enforced_by' : null,
        ].filter(Boolean),
      }));
  }

  return record;
}

/**
 * Audit one dead-asset allowlist: `until` is inclusive, so an entry is
 * `expired` the day after it, and `expiring` inside the warning window.
 */
export function auditDeadAssets(entries, today = todayIso(), thresholds = THRESHOLDS) {
  const rows = (Array.isArray(entries) ? entries : []).map((entry, index) => {
    const until = entry && typeof entry === 'object' ? String(entry.until ?? '').trim() : '';
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(until);
    const daysLeft = valid ? daysBetween(today, until) : null;
    let state = 'ok';
    if (!valid) state = 'invalid';
    else if (today > until) state = 'expired';
    else if (daysLeft !== null && daysLeft <= thresholds.deadAssetWarnDays) state = 'expiring';
    return {
      index,
      ref: entry && typeof entry === 'object' ? entry.ref ?? null : null,
      reason: entry && typeof entry === 'object' ? entry.reason ?? null : null,
      until: valid ? until : until || null,
      days_left: daysLeft,
      state,
    };
  });
  return {
    count: rows.length,
    expired: rows.filter((row) => row.state === 'expired'),
    expiring: rows.filter((row) => row.state === 'expiring'),
    invalid: rows.filter((row) => row.state === 'invalid'),
    entries: rows,
  };
}

export function auditPolicy(root = REPO, now = new Date(), thresholds = THRESHOLDS) {
  const files = [];
  for (const source of POLICY_SOURCES) {
    for (const name of POLICY_FILES) {
      files.push(auditPolicyFile(root, source, name, now));
    }
  }
  const templateFiles = files.filter((file) => file.source === 'template');
  const hubFiles = files.filter((file) => file.source === 'hub');
  const templateTotal = templateFiles.reduce((sum, file) => sum + file.entries, 0);
  const hubTotal = hubFiles.reduce((sum, file) => sum + file.entries, 0);

  const forceFile = templateFiles.find((file) => file.name === 'force-translate.yml')
    || hubFiles.find((file) => file.name === 'force-translate.yml');
  const forceEntries = forceFile && forceFile.exists && !forceFile.parse_error
    ? policyEntries(YAML.parse(fs.readFileSync(path.join(root, forceFile.path), 'utf8')), 'force-translate.yml')
    : [];

  const deadFile = templateFiles.find((file) => file.name === 'dead-asset-refs.yml')
    || hubFiles.find((file) => file.name === 'dead-asset-refs.yml');
  const deadDocument = deadFile && deadFile.exists && !deadFile.parse_error
    ? YAML.parse(fs.readFileSync(path.join(root, deadFile.path), 'utf8'))
    : [];
  const deadAssets = auditDeadAssets(deadDocument, todayIso(now), thresholds);

  return {
    authoritative: 'templates/locale-repo/config',
    today: todayIso(now),
    files,
    template_total_entries: templateTotal,
    hub_total_entries: hubTotal,
    /** The authoritative total; growth is measured on it. */
    total_entries: templateTotal,
    force_translate: {
      count: forceEntries.length,
      file: forceFile ? forceFile.path : null,
      entries: forceEntries.map((entry) => truncate(entry, 300)),
    },
    dead_assets: deadAssets,
    parse_errors: files
      .filter((file) => file.parse_error)
      .map((file) => ({path: file.path, error: file.parse_error})),
  };
}

// ---------------------------------------------------------------------------
// Locale repositories
// ---------------------------------------------------------------------------

/** Locale repositories to audit: not the default, not `available: false`. */
export function localeTargets(registry) {
  const targets = [];
  const defaultTag = registry && registry.default;
  for (const [tag, entry] of Object.entries(registry && registry.locales ? registry.locales : {})) {
    if (tag === defaultTag) continue;
    if (entry && entry.available === false) continue;
    targets.push({tag, repo: entry && entry.repo ? entry.repo : null});
  }
  return targets;
}

function failureOf(file, status, httpStatus, message) {
  return {
    file,
    status,
    http_status: httpStatus ?? null,
    message: truncate(message || 'unknown error', 300),
  };
}

/**
 * Read one file through the GitHub contents API.
 *
 * A 404 is `missing`, not an error: most ledgers are optional and a fresh locale
 * repository has none yet. Everything else (401/403/5xx/network) is an error
 * and becomes a visible trigger: the audit must never look healthy because it
 * could not see.
 */
export async function fetchLocaleFile({
  repo,
  file,
  token = '',
  ref = 'main',
  fetchImpl = fetch,
}) {
  const encoded = file.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${repo}/contents/${encoded}?ref=${encodeURIComponent(ref)}`;
  const headers = {
    Accept: 'application/vnd.github.raw+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'evolution-audit',
  };
  // The token is a header value only. It is never logged, never put in the URL
  // and never included in an error message.
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetchImpl(url, {headers});
  } catch (error) {
    return failureOf(file, 'error', null, `network: ${error.message}`);
  }

  if (response.status === 404) return {file, status: 'missing'};
  if (!response.ok) {
    let message = '';
    try {
      message = await response.text();
    } catch {
      message = '';
    }
    return failureOf(file, 'error', response.status, message);
  }
  const text = await response.text();
  try {
    return {file, status: 'ok', data: text ? JSON.parse(text) : null};
  } catch (error) {
    return failureOf(file, 'error', response.status, `invalid JSON: ${error.message}`);
  }
}

async function readLocaleFiles({repo, token, fetchImpl}) {
  const files = {};
  for (const [key, file] of Object.entries(LOCALE_FILES)) {
    files[key] = await fetchLocaleFile({repo, file, token, fetchImpl});
  }
  return files;
}

function summarizeChain(file) {
  const data = file && file.status === 'ok' && file.data && typeof file.data === 'object' ? file.data : null;
  if (!data) return null;
  return {
    pending: Number.isFinite(data.pending) ? data.pending : null,
    halted: data.halted === true,
    consecutive_stalls: Number.isFinite(data.consecutive_stalls) ? data.consecutive_stalls : 0,
    consecutive_429: Number.isFinite(data.consecutive_429) ? data.consecutive_429 : 0,
    last_outcome: data.last_outcome ?? null,
    next_attempt: epochToIso(data.next_attempt),
    llm_error: data.llm_error ?? null,
    preflight_failure: data.preflight_failure ?? null,
    updated_at: data.updated_at ?? null,
    history: Array.isArray(data.history)
      ? data.history.slice(-5).map((entry) => ({
          at: entry.at ?? null,
          pending: entry.pending ?? null,
          outcome: entry.outcome ?? null,
        }))
      : [],
  };
}

function summarizeRun(file) {
  const data = file && file.status === 'ok' && file.data && typeof file.data === 'object' ? file.data : null;
  if (!data) return null;
  const blockErrors = Array.isArray(data.block_errors) ? data.block_errors : [];
  const byReason = {};
  for (const item of blockErrors) {
    const reason = typeof item === 'string' ? item : String(item && item.reason ? item.reason : 'unknown');
    byReason[reason] = (byReason[reason] || 0) + 1;
  }
  return {
    started_at: data.started_at ?? null,
    finished_at: data.finished_at ?? null,
    stopped: data.stopped ?? null,
    limit: data.limit ?? null,
    budget_minutes: data.budget_minutes ?? null,
    translated: data.translated ?? null,
    llm_translated: data.llm_translated ?? null,
    tm_reused: data.tm_reused ?? null,
    pending_units:
      data.pending && typeof data.pending === 'object' && Number.isFinite(data.pending.units)
        ? data.pending.units
        : null,
    block_errors: blockErrors.length,
    block_error_reasons: byReason,
    heading_untranslated: Array.isArray(data.heading_untranslated) ? data.heading_untranslated.length : 0,
    script_warnings: Array.isArray(data.script_warnings) ? data.script_warnings.length : 0,
    intentional_english: data.intentional_english
      ? {
          blocks: data.intentional_english.blocks ?? null,
          rules: data.intentional_english.rules ?? {},
          unidentified: data.intentional_english.unidentified ?? null,
        }
      : null,
    error: data.error
      ? {status: data.error.status ?? null, message: truncate(data.error.message ?? data.error)}
      : null,
  };
}

function summarizeIntentional(file) {
  const document = file && file.status === 'ok' ? file.data : null;
  const entries = Array.isArray(document)
    ? document
    : document && Array.isArray(document.entries)
      ? document.entries
      : null;
  if (!entries) return {available: false, entries: null, by_rule: {}, unidentified: null, ledger_errors: null};
  const byRule = {};
  let unidentified = 0;
  let ledgerErrors = 0;
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') {
      ledgerErrors += 1;
      continue;
    }
    const rule = typeof entry.rule === 'string' ? entry.rule.trim() : '';
    if (!rule || rule === 'unidentified') unidentified += 1;
    else byRule[rule] = (byRule[rule] || 0) + 1;
    if (!entry.file || !entry.hash) ledgerErrors += 1;
  }
  return {
    available: true,
    entries: entries.length,
    by_rule: byRule,
    unidentified,
    ledger_errors: ledgerErrors,
    updated_at: document && document.updated_at ? document.updated_at : null,
  };
}

function summarizeQuarantine(file) {
  const document = file && file.status === 'ok' ? file.data : null;
  if (!document || typeof document !== 'object') {
    return {available: false, active: null, failures_ge_2: null, max_failures: null, by_reason: {}, fingerprint: null};
  }
  const entries = Array.isArray(document.entries)
    ? document.entries
    : document.entries && typeof document.entries === 'object'
      ? Object.values(document.entries)
      : [];
  const byReason = {};
  let failuresGe2 = 0;
  let maxFailures = 0;
  for (const entry of entries) {
    const failures = Number(entry && entry.failures ? entry.failures : 0);
    if (failures >= 2) failuresGe2 += 1;
    if (failures > maxFailures) maxFailures = failures;
    const reason = String(entry && entry.reason ? entry.reason : 'unknown');
    byReason[reason] = (byReason[reason] || 0) + 1;
  }
  return {
    available: true,
    active: entries.length,
    failures_ge_2: failuresGe2,
    max_failures: maxFailures,
    by_reason: byReason,
    fingerprint: document.fingerprint ?? null,
    updated_at: document.updated_at ?? null,
  };
}

function summarizeKeepEnglish(file) {
  const document = file && file.status === 'ok' ? file.data : null;
  const list = (value) => (Array.isArray(value) ? value.length : 0);
  if (!document || typeof document !== 'object') {
    return {available: false, blocks: null, titles: null, labels: null};
  }
  return {
    available: true,
    blocks: list(document.blocks),
    titles: list(document.titles),
    labels: list(document.labels),
  };
}

/** Turn the five fetched files into the locale record stored in the report. */
export function summarizeLocale({tag, repo, files}) {
  const errors = [];
  for (const [key, file] of Object.entries(files)) {
    if (file.status === 'error') errors.push(failureOf(LOCALE_FILES[key], file.status, file.http_status, file.message));
  }
  // The chain state is seeded by the template and is the one file whose
  // absence means the audit is blind rather than "nothing happened yet".
  if (files.chain && files.chain.status === 'missing') {
    errors.push(failureOf(LOCALE_FILES.chain, 'missing', 404, 'state/chain.json is missing'));
  }

  return {
    tag,
    repo,
    files: Object.fromEntries(
      Object.entries(files).map(([key, file]) => [
        key,
        {path: LOCALE_FILES[key], status: file.status, http_status: file.http_status ?? null},
      ]),
    ),
    errors,
    chain: summarizeChain(files.chain),
    run: summarizeRun(files.run),
    intentional_english: summarizeIntentional(files.intentional_english),
    quarantine: summarizeQuarantine(files.quarantine),
    keep_english: summarizeKeepEnglish(files.keep_english),
  };
}

// ---------------------------------------------------------------------------
// Growth since the previous report
// ---------------------------------------------------------------------------

function growthRow(previous, current, fromZeroIsGrowth = true) {
  if (previous === null || previous === undefined) {
    return {previous: null, current: current ?? null, delta: null, percent: null, from_zero: false};
  }
  if (current === null || current === undefined) {
    return {previous, current: null, delta: null, percent: null, from_zero: false};
  }
  const delta = current - previous;
  const fromZero = previous === 0 && delta > 0;
  return {
    previous,
    current,
    delta,
    percent: previous > 0 ? delta / previous : fromZero && fromZeroIsGrowth ? 1 : 0,
    from_zero: fromZero,
  };
}

/**
 * Compare the current facts with the previous committed report. Everything is
 * `null` when there is no usable previous report: an absent baseline is
 * unknown, never zero growth.
 */
export function computeGrowth(previous, current) {
  if (!previous || typeof previous !== 'object') {
    return {available: false, reason: 'no previous report', files: [], locales: {}, totals: {}};
  }
  const previousFiles = Array.isArray(previous.policy?.files) ? previous.policy.files : [];
  const files = current.policy.files.map((file) => {
    const before = previousFiles.find((entry) => entry.path === file.path);
    return {
      path: file.path,
      source: file.source,
      ...growthRow(before ? before.entries : null, file.entries),
    };
  });
  const locales = {};
  for (const [tag, locale] of Object.entries(current.locales)) {
    const before = previous.locales && previous.locales[tag] ? previous.locales[tag] : null;
    locales[tag] = {
      pending: growthRow(before?.chain?.pending ?? null, locale.chain?.pending ?? null, false),
      intentional_english: growthRow(
        before?.intentional_english?.entries ?? null,
        locale.intentional_english.entries,
      ),
      quarantine: growthRow(before?.quarantine?.active ?? null, locale.quarantine.active),
      keep_english: growthRow(before?.keep_english?.titles ?? null, locale.keep_english.titles),
    };
  }
  return {
    available: true,
    since: previous.generated_at ?? null,
    files,
    totals: {
      policy: growthRow(previous.policy?.total_entries ?? null, current.policy.total_entries),
    },
    locales,
  };
}

/** Does one growth row cross the review threshold? */
export function growthQualifies(row, thresholds = THRESHOLDS) {
  if (!row || row.delta === null || row.delta <= 0) return false;
  if (row.delta >= thresholds.growthAbsoluteDelta) return true;
  if (row.delta < thresholds.growthMinDelta) return false;
  return row.from_zero === true || (typeof row.percent === 'number' && row.percent > thresholds.growthPercent);
}

// ---------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------

function trigger(id, severity, message, evidence) {
  return {id, severity, message, why: message, evidence};
}

/**
 * The decision function: every trigger names its evidence and why it fired.
 * Pure on purpose - the tests drive it with fixtures, the CLI with live data.
 */
export function computeTriggers({
  locales = {},
  policy,
  growth,
  previous = null,
  previousError = null,
  thresholds = THRESHOLDS,
}) {
  const triggers = [];

  for (const [tag, locale] of Object.entries(locales)) {
    const chain = locale.chain;
    if (chain && chain.halted === true) {
      triggers.push(trigger(
        'chain-halted',
        'critical',
        `${tag}: the chain is halted (last_outcome=${chain.last_outcome ?? 'unknown'}, llm_error=${chain.llm_error ?? 'none'}). ` +
          'The heartbeat will not dispatch it until the LLM configuration changes or a forced run.',
        {locale: tag, halted: true, last_outcome: chain.last_outcome, llm_error: chain.llm_error, next_attempt: chain.next_attempt},
      ));
    }
    if (chain && chain.consecutive_stalls >= thresholds.consecutiveStalls) {
      triggers.push(trigger(
        'chain-stalls',
        'high',
        `${tag}: consecutive_stalls=${chain.consecutive_stalls} (>= ${thresholds.consecutiveStalls}); pending has not dropped across batches ` +
          `and three stalls turn a 429 into a halt. pending=${chain.pending ?? 'unknown'}.`,
        {locale: tag, consecutive_stalls: chain.consecutive_stalls, pending: chain.pending, last_outcome: chain.last_outcome},
      ));
    }

    const previousPending = previous?.locales?.[tag]?.chain?.pending ?? null;
    if (
      chain
      && chain.last_outcome === 'no_progress'
      && chain.pending !== null
      && previousPending !== null
      && chain.pending === previousPending
    ) {
      triggers.push(trigger(
        'no-progress-stuck',
        'high',
        `${tag}: last_outcome=no_progress and pending stayed at ${chain.pending} since the previous audit (${previous?.generated_at ?? 'unknown date'}); ` +
          'the batch ran but reduced nothing.',
        {locale: tag, pending: chain.pending, previous_pending: previousPending, last_outcome: chain.last_outcome},
      ));
    }

    const quarantine = locale.quarantine || {};
    if (
      (quarantine.active !== null && quarantine.active >= thresholds.quarantineActive)
      || (quarantine.failures_ge_2 !== null && quarantine.failures_ge_2 > 0)
    ) {
      triggers.push(trigger(
        'quarantine-review',
        'high',
        `${tag}: quarantine has ${quarantine.active ?? 'unknown'} entries (>= ${thresholds.quarantineActive} threshold) and ` +
          `${quarantine.failures_ge_2 ?? 'unknown'} with failures >= ${thresholds.quarantineFailures}; these blocks stay English and pending.`,
        {
          locale: tag,
          active: quarantine.active,
          failures_ge_2: quarantine.failures_ge_2,
          max_failures: quarantine.max_failures,
          by_reason: quarantine.by_reason,
          fingerprint: quarantine.fingerprint,
        },
      ));
    }

    const intentional = locale.intentional_english || {};
    if ((intentional.unidentified ?? 0) > 0 || (intentional.ledger_errors ?? 0) > 0) {
      triggers.push(trigger(
        'intentional-ledger',
        'high',
        `${tag}: intentional-English ledger has ${intentional.unidentified ?? 0} unidentified entries and ` +
          `${intentional.ledger_errors ?? 0} ledger errors (missing file/hash). translate:verify already fails on this; ` +
          'the audit reports it so the reason is visible before a session opens the locale.',
        {
          locale: tag,
          entries: intentional.entries,
          unidentified: intentional.unidentified,
          ledger_errors: intentional.ledger_errors,
          by_rule: intentional.by_rule,
        },
      ));
    }
  }

  // One aggregate trigger: a per-locale read failure is a visibility hole, not
  // a locale health verdict.
  const failures = Object.entries(locales).flatMap(([tag, locale]) =>
    (locale.errors || []).map((error) => ({locale: tag, repo: locale.repo, ...error})),
  );
  if (failures.length > 0) {
    const repos = [...new Set(failures.map((failure) => failure.repo || failure.locale))];
    triggers.push(trigger(
      'locale-read-failure',
      'high',
      `${failures.length} locale file read(s) failed in ${repos.join(', ')}; the audit is blind for those signals. ` +
        'Check the token/permission or the repository state - a missing optional ledger is not counted here.',
      {failures},
    ));
  }

  if (policy) {
    if (policy.force_translate && policy.force_translate.count > 0) {
      triggers.push(trigger(
        'force-translate-review',
        'medium',
        `force-translate.yml has ${policy.force_translate.count} temporary entries; each one is a notation-heuristic miss ` +
          'and must be re-justified (or removed) every review.',
        {file: policy.force_translate.file, entries: policy.force_translate.entries},
      ));
    }
    const dead = policy.dead_assets || {expired: [], expiring: [], invalid: []};
    if (dead.expired.length > 0 || dead.expiring.length > 0 || dead.invalid.length > 0) {
      triggers.push(trigger(
        'dead-asset-expiry',
        dead.expired.length > 0 || dead.invalid.length > 0 ? 'high' : 'medium',
        `dead-asset allowlist: ${dead.expired.length} expired, ${dead.expiring.length} expiring within ` +
          `${thresholds.deadAssetWarnDays} days, ${dead.invalid.length} without a valid until date. ` +
          'An expired entry fails verify:dead-asset-refs; recover the file, rewrite the reference or renew with a reason.',
        {
          expired: dead.expired.map((entry) => ({ref: entry.ref, until: entry.until})),
          expiring: dead.expiring.map((entry) => ({ref: entry.ref, until: entry.until, days_left: entry.days_left})),
          invalid: dead.invalid.map((entry) => ({ref: entry.ref, until: entry.until})),
        },
      ));
    }
    if (policy.parse_errors && policy.parse_errors.length > 0) {
      triggers.push(trigger(
        'policy-parse-error',
        'high',
        `${policy.parse_errors.length} policy file(s) do not parse; the toolchain that reads them is broken.`,
        {errors: policy.parse_errors},
      ));
    }
  }

  if (growth && growth.available) {
    const files = (growth.files || []).filter((row) => growthQualifies(row, thresholds));
    const total = growth.totals?.policy;
    if (files.length > 0 || growthQualifies(total, thresholds)) {
      const largest = [...files].sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))[0];
      triggers.push(trigger(
        'policy-growth',
        'medium',
        `Policy data grew ${total && total.delta !== null ? `${total.delta} entries` : ''} since ${growth.since ?? 'the previous report'} ` +
          `(${files.length} file(s) over ${Math.round(thresholds.growthPercent * 100)}% with at least ${thresholds.growthMinDelta} new entries, ` +
          `or >= ${thresholds.growthAbsoluteDelta} in one file${largest ? `; largest ${largest.path} +${largest.delta}` : ''}). ` +
          'Repeated case-specific entries are candidates for a generic matcher (EVOLUTION.md §3.6 / §4.4).',
        {
          files: files.map((row) => ({path: row.path, previous: row.previous, current: row.current, delta: row.delta, percent: row.percent})),
          total,
        },
      ));
    }
  }

  if (previousError) {
    triggers.push(trigger(
      'previous-report-invalid',
      'medium',
      `The previous evolution report could not be read (${previousError}); growth and pending-trend triggers are blind until it is regenerated.`,
      {error: previousError},
    ));
  }

  return triggers.sort((a, b) =>
    (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9) || a.id.localeCompare(b.id),
  );
}

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

/** Read the previous report; a corrupt file is reported, not thrown. */
export function readPreviousReport(file) {
  if (!fs.existsSync(file)) return {report: null, error: null};
  try {
    const report = readJson(file);
    if (!report || typeof report !== 'object' || !report.locales || !report.policy) {
      return {report: null, error: `${file}: not an evolution report (missing locales/policy)`};
    }
    return {report, error: null};
  } catch (error) {
    return {report: null, error: `${file}: ${error.message}`};
  }
}

function summarizePrevious(previous) {
  if (!previous) return {found: false};
  return {
    found: true,
    generated_at: previous.generated_at ?? null,
    policy_total_entries: previous.policy?.total_entries ?? null,
    locales: Object.fromEntries(
      Object.entries(previous.locales || {}).map(([tag, locale]) => [
        tag,
        {
          pending: locale?.chain?.pending ?? null,
          intentional_english: locale?.intentional_english?.entries ?? null,
          quarantine: locale?.quarantine?.active ?? null,
        },
      ]),
    ),
  };
}

export function summarizeReport(report) {
  const localeCount = Object.keys(report.locales).length;
  const triggerCount = report.triggers.length;
  if (triggerCount === 0) {
    return `evolution-audit: no triggers (${localeCount} locale(s), policy ${report.policy.total_entries} entries)`;
  }
  const names = report.triggers.map((entry) => entry.id).join(', ');
  return `evolution-audit: ${triggerCount} trigger(s) (${names}) across ${localeCount} locale(s), policy ${report.policy.total_entries} entries`;
}

export function renderMarkdownSummary(report) {
  const cell = (value) => String(value ?? '--').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
  const lines = [];
  lines.push(`### Evolution audit: ${report.triggers.length ? `${report.triggers.length} trigger(s)` : 'no triggers'}`);
  lines.push('');
  lines.push(
    `Generated \`${report.generated_at}\` · policy \`${report.policy.total_entries}\` entries · ` +
      `locales audited: ${Object.keys(report.locales).length}`,
  );
  if (report.triggers.length) {
    lines.push('', '| Severity | Trigger | Why |', '| --- | --- | --- |');
    for (const entry of report.triggers) {
      lines.push(`| ${cell(entry.severity)} | \`${cell(entry.id)}\` | ${cell(entry.message)} |`);
    }
  }
  if (Object.keys(report.locales).length) {
    lines.push('', '| Locale | Pending | Halted | Stalls | Last outcome | Quarantine | Intentional | Keep-English titles |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const [tag, locale] of Object.entries(report.locales)) {
      lines.push(
        `| ${tag} | ${cell(locale.chain?.pending)} | ${cell(locale.chain?.halted)} | ${cell(locale.chain?.consecutive_stalls)} | ` +
          `${cell(locale.chain?.last_outcome)} | ${cell(locale.quarantine?.active)} | ` +
          `${cell(locale.intentional_english?.entries)} | ${cell(locale.keep_english?.titles)} |`,
      );
    }
  }
  const policyRows = report.policy.files.filter((file) => file.exists && file.source === 'template');
  if (policyRows.length) {
    lines.push('', '| Policy file (template) | Entries |', '| --- | --- |');
    for (const file of policyRows) lines.push(`| \`${file.name}\` | ${file.entries} |`);
  }
  if (report.growth && report.growth.available) {
    const total = report.growth.totals?.policy;
    const pending = Object.entries(report.growth.locales || {})
      .map(([tag, row]) => `${tag} ${row.pending?.delta ?? '--'}`)
      .join(', ');
    lines.push(
      '',
      `Growth since \`${report.growth.since ?? 'previous report'}\`: policy ` +
        `${total && total.delta !== null ? `${total.delta >= 0 ? '+' : ''}${total.delta}` : '--'}` +
        `${pending ? `; pending ${pending}` : ''}.`,
    );
  }
  lines.push(
    '',
    'Triage: `guides/EVOLUTION.md` · Backlog: `guides/EVOLUTION-BACKLOG.md` · Report: `state/evolution-report.json`',
  );
  return `${lines.join('\n')}\n`;
}

/**
 * Run the whole audit.
 *
 * `readLocaleFiles` is injectable so the tests can use fixtures; the default
 * reads through the GitHub contents API with the token from the environment.
 */
export async function runAudit({
  root = REPO,
  now = new Date(),
  previous,
  readLocaleFiles: readLocaleFilesImpl = readLocaleFiles,
  token = process.env.CROSS_REPO_TOKEN || process.env.GITHUB_TOKEN || '',
  fetchImpl = fetch,
  reportPath = REPORT_PATH,
  thresholds = THRESHOLDS,
} = {}) {
  const registry = readJson(path.join(root, 'locales.json'));
  const policy = auditPolicy(root, now, thresholds);

  const locales = {};
  for (const {tag, repo} of localeTargets(registry)) {
    if (!repo) {
      locales[tag] = summarizeLocale({
        tag,
        repo: null,
        files: {
          chain: failureOf(LOCALE_FILES.chain, 'error', null, 'locales.json has no repo for this locale'),
        },
      });
      continue;
    }
    const files = await readLocaleFilesImpl({repo, token, fetchImpl});
    locales[tag] = summarizeLocale({tag, repo, files});
  }

  let previousReport = previous;
  let previousError = null;
  if (previousReport === undefined) {
    const read = readPreviousReport(path.join(root, reportPath));
    previousReport = read.report;
    previousError = read.error;
  }

  const current = {policy, locales};
  const growth = computeGrowth(previousReport, current);
  const triggers = computeTriggers({
    locales,
    policy,
    growth,
    previous: previousReport,
    previousError,
    thresholds,
  });
  const report = {
    schema: SCHEMA,
    generated_at: now.toISOString(),
    thresholds,
    policy,
    locales,
    previous: summarizePrevious(previousReport),
    growth,
    triggers,
  };
  report.summary = summarizeReport(report);
  return report;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function usage() {
  return [
    'usage: node tools/ci/evolution-audit.mjs [options]',
    '  --dry-run            audit but print JSON to stdout instead of writing the report',
    '  --json               write the report and also print JSON',
    '  --summary            print the Markdown summary of the report (for $GITHUB_STEP_SUMMARY)',
    '  --root=DIR           repository root (default: this script\'s ../..)',
    `  --report=PATH        report path relative to the root (default: ${REPORT_PATH})`,
    '  --help                this text',
  ].join('\n');
}

function parseArgs(argv) {
  const options = {root: REPO, reportPath: REPORT_PATH, dryRun: false, json: false, summary: false};
  for (const arg of argv) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--summary') options.summary = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--root=')) options.root = path.resolve(arg.slice('--root='.length));
    else if (arg.startsWith('--report=')) options.reportPath = arg.slice('--report='.length);
    else throw new Error(`unknown argument: ${arg}\n${usage()}`);
  }
  return options;
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(usage());
    return;
  }
  const reportFile = path.isAbsolute(options.reportPath)
    ? options.reportPath
    : path.join(options.root, options.reportPath);
  if (options.summary) {
    const report = readJson(reportFile);
    process.stdout.write(renderMarkdownSummary(report));
    return;
  }

  const report = await runAudit({root: options.root, reportPath: options.reportPath});
  if (!options.dryRun) {
    fs.mkdirSync(path.dirname(reportFile), {recursive: true});
    fs.writeFileSync(reportFile, `${JSON.stringify(report, null, 2)}\n`);
  }
  if (options.dryRun || options.json) console.log(JSON.stringify(report, null, 2));
  console.error(report.summary);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(error && error.stack ? error.stack : String(error));
    process.exitCode = 1;
  });
}
