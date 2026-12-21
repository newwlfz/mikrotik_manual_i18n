/**
 * Unit tests for the evolution audit (`tools/ci/evolution-audit.mjs`).
 *
 * The audit is the automation behind EVOLUTION.md §4.4: it must fire on real
 * review signals, stay quiet on a healthy locale, and - most importantly -
 * never look healthy when it could not read a repository. The fixtures below
 * are the smallest documents that still have the real shapes (chain state,
 * batch journal, ledgers), so a change in the shape breaks a test instead of
 * silently producing a green audit.
 *
 * Run from the hub root:
 *   node --test tools/ci/evolution-audit.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';

import {
  THRESHOLDS,
  auditDeadAssets,
  computeGrowth,
  computeTriggers,
  countCollections,
  growthQualifies,
  listItemsWithoutComment,
  localeTargets,
  readPreviousReport,
  runAudit,
  summarizeLocale,
} from './evolution-audit.mjs';
import {ISSUE_TITLE, buildIssueBody, publishIssue} from './evolution-issue.mjs';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const FILE = (name) => `work/translate/${name}`;

/** Healthy locale repository files, as the GitHub reader would return them. */
function healthyFiles() {
  return {
    chain: {
      file: 'state/chain.json',
      status: 'ok',
      data: {
        pending: 0,
        halted: false,
        consecutive_stalls: 0,
        consecutive_429: 0,
        last_outcome: 'pass',
        next_attempt: 0,
        llm_error: null,
        history: [{at: '2026-12-20T00:00:00Z', pending: 0, outcome: 'pass'}],
      },
    },
    run: {
      file: FILE('run.json'),
      status: 'ok',
      data: {
        stopped: 'done',
        limit: null,
        budget_minutes: 30,
        translated: 3,
        llm_translated: 3,
        tm_reused: 0,
        pending: {units: 0},
        block_errors: [],
        heading_untranslated: [],
        script_warnings: [],
        intentional_english: {blocks: 0, rules: {}, unidentified: 0},
        error: null,
      },
    },
    intentional_english: {
      file: FILE('intentional-english.json'),
      status: 'ok',
      data: {schema: 1, entries: [{file: 'docs/a.md', hash: 'aaa', rule: 'heading-exempt'}]},
    },
    quarantine: {file: FILE('quarantine.json'), status: 'ok', data: {schema: 1, entries: {}}},
    keep_english: {
      file: FILE('keep-english.json'),
      status: 'ok',
      data: {schema: 3, blocks: [], titles: [], labels: []},
    },
  };
}

function healthyLocale(overrides = {}) {
  return summarizeLocale({tag: 'zh-Hans', repo: 'owner/locale', files: {...healthyFiles(), ...overrides}});
}

function policyFixture(overrides = {}) {
  return {
    files: [],
    total_entries: 100,
    force_translate: {count: 0, entries: [], file: null},
    dead_assets: {count: 0, expired: [], expiring: [], invalid: [], entries: []},
    parse_errors: [],
    ...overrides,
  };
}

function noTriggers(options = {}) {
  return computeTriggers({
    locales: {'zh-Hans': healthyLocale()},
    policy: policyFixture(),
    growth: {available: false, reason: 'no previous report'},
    previous: null,
    ...options,
  });
}

const ids = (triggers) => triggers.map((trigger) => trigger.id).sort();

// ---------------------------------------------------------------------------
// Registry and policy parsing
// ---------------------------------------------------------------------------

test('localeTargets skips the default locale and available:false, keeps the rest', () => {
  const targets = localeTargets({
    default: 'en',
    locales: {
      en: {available: true, repo: 'o/en'},
      'zh-Hans': {available: true, repo: 'o/zh'},
      'ja-JP': {available: false, repo: 'o/ja'},
      'zh-Hant': {repo: 'o/zh-hant'},
    },
  });
  assert.deepEqual(targets, [
    {tag: 'zh-Hans', repo: 'o/zh'},
    {tag: 'zh-Hant', repo: 'o/zh-hant'},
  ]);
});

test('countCollections counts every array and no scalar', () => {
  const counts = countCollections({
    schema: 1,
    blocks: [{id: 'a', nested: ['not an entry of its own']}],
    prefixes: ['x', 'y'],
    nested: {rules: [1, 2, 3]},
    structure: {level: 2, require: true},
  });
  assert.deepEqual(counts, {blocks: 1, prefixes: 2, 'nested.rules': 3});
});

test('listItemsWithoutComment flags only items without a comment above them', () => {
  const raw = [
    'blocks:',
    '  # temporary: notation heuristic misses this',
    "  - 'documented'",
    "  - 'undocumented'",
    '',
    '  # another reason',
    "  - 'documented again'",
  ].join('\n');
  assert.deepEqual(
    listItemsWithoutComment(raw).map((entry) => entry.value),
    ["'undocumented'"],
  );
});

// ---------------------------------------------------------------------------
// Healthy baseline
// ---------------------------------------------------------------------------

test('a healthy locale produces no triggers', () => {
  assert.deepEqual(noTriggers(), []);
});

test('a missing optional ledger is absent, not a read failure', () => {
  const locale = healthyLocale({
    quarantine: {file: FILE('quarantine.json'), status: 'missing'},
    keep_english: {file: FILE('keep-english.json'), status: 'missing'},
  });
  assert.deepEqual(locale.errors, []);
  assert.equal(locale.quarantine.available, false);
  assert.equal(locale.keep_english.available, false);
  assert.deepEqual(ids(noTriggers({locales: {'zh-Hans': locale}})), []);
});

// ---------------------------------------------------------------------------
// Chain triggers
// ---------------------------------------------------------------------------

test('a halted chain is critical and a stall count >= 3 is high', () => {
  const locale = healthyLocale({
    chain: {
      file: 'state/chain.json',
      status: 'ok',
      data: {pending: 9, halted: true, consecutive_stalls: 5, last_outcome: 'halted', llm_error: 401},
    },
  });
  const triggers = noTriggers({locales: {'zh-Hans': locale}});
  assert.deepEqual(ids(triggers), ['chain-halted', 'chain-stalls']);
  assert.equal(triggers.find((trigger) => trigger.id === 'chain-halted').severity, 'critical');
  assert.match(triggers.find((trigger) => trigger.id === 'chain-stalls').message, /consecutive_stalls=5/);
});

test('no_progress with an unchanged pending triggers; a falling pending does not', () => {
  const locale = healthyLocale({
    chain: {
      file: 'state/chain.json',
      status: 'ok',
      data: {pending: 9, halted: false, consecutive_stalls: 1, last_outcome: 'no_progress'},
    },
  });
  const previous = {generated_at: '2026-12-14T00:00:00Z', locales: {'zh-Hans': {chain: {pending: 9}}}};
  assert.ok(ids(noTriggers({locales: {'zh-Hans': locale}, previous})).includes('no-progress-stuck'));

  const falling = {...previous, locales: {'zh-Hans': {chain: {pending: 12}}}};
  assert.ok(!ids(noTriggers({locales: {'zh-Hans': locale}, previous: falling})).includes('no-progress-stuck'));
});

// ---------------------------------------------------------------------------
// Ledger triggers
// ---------------------------------------------------------------------------

test('quarantine triggers on >= 5 active entries or any entry with failures >= 2', () => {
  const entry = (failures, reason = 'echo') => ({
    file: 'docs/a.md',
    block_hash: `h${failures}`,
    failures,
    reason,
  });
  const five = summarizeLocale({
    tag: 'zh-Hans',
    repo: 'owner/locale',
    files: {
      ...healthyFiles(),
      quarantine: {status: 'ok', data: {entries: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`k${n}`, entry(1)]))}},
    },
  });
  assert.ok(ids(noTriggers({locales: {'zh-Hans': five}})).includes('quarantine-review'));

  const oneFailure = summarizeLocale({
    tag: 'zh-Hans',
    repo: 'owner/locale',
    files: {...healthyFiles(), quarantine: {status: 'ok', data: {entries: {a: entry(1)}}}},
  });
  assert.ok(!ids(noTriggers({locales: {'zh-Hans': oneFailure}})).includes('quarantine-review'));

  const repeated = summarizeLocale({
    tag: 'zh-Hans',
    repo: 'owner/locale',
    files: {...healthyFiles(), quarantine: {status: 'ok', data: {entries: {a: entry(2)}}}},
  });
  assert.ok(ids(noTriggers({locales: {'zh-Hans': repeated}})).includes('quarantine-review'));
});

test('an unidentified entry or a malformed ledger entry triggers', () => {
  const locale = healthyLocale({
    intentional_english: {
      status: 'ok',
      data: {
        entries: [
          {file: 'docs/a.md', hash: 'h1', rule: 'heading-exempt'},
          {file: 'docs/b.md', hash: 'h2', rule: ''},
          {file: 'docs/c.md', rule: 'tm-identity'},
        ],
      },
    },
  });
  assert.equal(locale.intentional_english.unidentified, 1);
  assert.equal(locale.intentional_english.ledger_errors, 1);
  assert.ok(ids(noTriggers({locales: {'zh-Hans': locale}})).includes('intentional-ledger'));
});

// ---------------------------------------------------------------------------
// Policy triggers
// ---------------------------------------------------------------------------

test('dead-asset entries are expired, expiring or fine by inclusive date', () => {
  const today = '2026-12-21';
  const entries = [
    {ref: '/a.pdf', reason: 'gone', until: '2026-12-01'},
    {ref: '/b.pdf', reason: 'gone', until: '2026-12-31'},
    {ref: '/c.pdf', reason: 'gone', until: '2027-06-01'},
    {ref: '/d.pdf', reason: 'gone'},
  ];
  const audit = auditDeadAssets(entries, today);
  assert.deepEqual(audit.expired.map((entry) => entry.ref), ['/a.pdf']);
  assert.deepEqual(audit.expiring.map((entry) => entry.ref), ['/b.pdf']);
  assert.equal(audit.expiring[0].days_left, 10);
  assert.deepEqual(audit.invalid.map((entry) => entry.ref), ['/d.pdf']);

  const triggers = noTriggers({
    policy: policyFixture({dead_assets: audit}),
  });
  const dead = triggers.find((trigger) => trigger.id === 'dead-asset-expiry');
  assert.ok(dead, 'dead-asset-expiry should fire');
  assert.equal(dead.severity, 'high');
});

test('force-translate entries trigger a temporary-list review', () => {
  const triggers = noTriggers({
    policy: policyFixture({force_translate: {count: 2, entries: ['a', 'b'], file: 'config/force-translate.yml'}}),
  });
  assert.deepEqual(ids(triggers), ['force-translate-review']);
});

test('a policy parse error is visible', () => {
  const triggers = noTriggers({
    policy: policyFixture({parse_errors: [{path: 'config/x.yml', error: 'bad indentation'}]}),
  });
  assert.deepEqual(ids(triggers), ['policy-parse-error']);
});

// ---------------------------------------------------------------------------
// Growth
// ---------------------------------------------------------------------------

test('growth thresholds ignore tiny noise, honour percent, absolute delta and from-zero', () => {
  assert.equal(growthQualifies({delta: 3, percent: 0.03}), false);
  assert.equal(growthQualifies({delta: 6, percent: 0.6}), true);
  assert.equal(growthQualifies({delta: 25, percent: 0.025}), true);
  assert.equal(growthQualifies({delta: 4, percent: 1, from_zero: true}), false);
  assert.equal(growthQualifies({delta: 5, percent: 1, from_zero: true}), true);
  assert.equal(growthQualifies({delta: 0, percent: 0}), false);
});

test('computeGrowth compares policy files and locale pending with the previous report', () => {
  const previous = {
    generated_at: '2026-12-14T00:00:00Z',
    policy: {total_entries: 100, files: [{path: 'config/a.yml', source: 'hub', entries: 10}]},
    locales: {
      'zh-Hans': {
        chain: {pending: 10},
        intentional_english: {entries: 5},
        quarantine: {active: 2},
        keep_english: {titles: 100},
      },
    },
  };
  const current = {
    policy: {total_entries: 130, files: [{path: 'config/a.yml', source: 'hub', entries: 40}]},
    locales: {'zh-Hans': healthyLocale()},
  };
  const growth = computeGrowth(previous, current);
  assert.equal(growth.available, true);
  assert.equal(growth.files[0].delta, 30);
  assert.equal(growth.totals.policy.delta, 30);
  assert.equal(growth.locales['zh-Hans'].pending.delta, -10);
  assert.equal(growth.locales['zh-Hans'].intentional_english.delta, -4);
});

test('a qualifying policy growth produces one policy-growth trigger', () => {
  const triggers = noTriggers({
    growth: {
      available: true,
      since: '2026-12-14T00:00:00Z',
      files: [{path: 'config/a.yml', previous: 10, current: 40, delta: 30, percent: 3}],
      totals: {policy: {previous: 100, current: 130, delta: 30, percent: 0.3}},
      locales: {},
    },
  });
  assert.deepEqual(ids(triggers), ['policy-growth']);
});

// ---------------------------------------------------------------------------
// Fail-visible
// ---------------------------------------------------------------------------

test('a locale read failure is a trigger, not a silent skip', () => {
  const locale = summarizeLocale({
    tag: 'zh-Hans',
    repo: 'owner/locale',
    files: {
      ...healthyFiles(),
      chain: {file: 'state/chain.json', status: 'error', http_status: 500, message: 'server exploded'},
    },
  });
  assert.equal(locale.errors.length, 1);
  const triggers = noTriggers({locales: {'zh-Hans': locale}});
  const failure = triggers.find((trigger) => trigger.id === 'locale-read-failure');
  assert.ok(failure);
  assert.equal(failure.severity, 'high');
  assert.match(failure.message, /1 locale file read\(s\) failed/);
  // The error message carries the HTTP status, never a token.
  assert.equal(locale.errors[0].http_status, 500);
});

test('an invalid previous report is reported instead of silently disabling growth', () => {
  const triggers = noTriggers({previousError: 'state/evolution-report.json: Unexpected token'});
  assert.deepEqual(ids(triggers), ['previous-report-invalid']);
});

test('readPreviousReport distinguishes absent, valid and corrupt reports', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'evolution-previous-'));
  const file = path.join(dir, 'report.json');
  assert.deepEqual(readPreviousReport(file), {report: null, error: null});
  fs.writeFileSync(file, '{not json');
  assert.match(readPreviousReport(file).error, /Unexpected|JSON/);
  fs.writeFileSync(file, JSON.stringify({schema: 1, generated_at: 'x', policy: {}, locales: {}}));
  assert.equal(readPreviousReport(file).report.schema, 1);
});

// ---------------------------------------------------------------------------
// End-to-end with an injected reader
// ---------------------------------------------------------------------------

test('runAudit reads locales.json, skips en/available:false and writes no hidden failure', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'evolution-root-'));
  fs.writeFileSync(
    path.join(root, 'locales.json'),
    JSON.stringify({
      default: 'en',
      locales: {
        en: {available: true, repo: 'o/en'},
        'zh-Hans': {available: true, repo: 'o/zh'},
        'ja-JP': {available: false, repo: 'o/ja'},
      },
    }),
  );
  const seen = [];
  const report = await runAudit({
    root,
    now: new Date('2026-12-21T00:00:00Z'),
    previous: null,
    token: '',
    readLocaleFiles: async ({repo}) => {
      seen.push(repo);
      return healthyFiles();
    },
  });
  assert.deepEqual(seen, ['o/zh']);
  assert.deepEqual(Object.keys(report.locales), ['zh-Hans']);
  assert.deepEqual(report.triggers, []);
  assert.equal(report.policy.total_entries, 0);
  assert.equal(report.schema, 1);
  assert.match(report.summary, /no triggers/);
});

// ---------------------------------------------------------------------------
// The workflow itself
// ---------------------------------------------------------------------------

test('the evolution-audit workflow is a valid, least-privilege weekly schedule', () => {
  const workflowPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.github/workflows/evolution-audit.yml');
  const workflow = YAML.parse(fs.readFileSync(workflowPath, 'utf8'));
  assert.equal(workflow.name, 'Evolution audit');
  assert.deepEqual(workflow.on.schedule, [{cron: '17 2 * * 1'}]);
  assert.equal(workflow.on.workflow_dispatch.inputs.dry_run.type, 'boolean');
  assert.deepEqual(workflow.permissions, {contents: 'write', issues: 'write', actions: 'read'});
  assert.equal(workflow.concurrency.group, 'evolution-audit');
  const steps = workflow.jobs.audit.steps;
  assert.ok(steps.some((step) => step.run && step.run.includes('tools/ci/evolution-audit.mjs')));
  assert.ok(steps.some((step) => step.run && step.run.includes('tools/ci/evolution-issue.mjs')));
  // The workflow must not write to a locale repository.
  const text = JSON.stringify(workflow);
  assert.ok(!/mikrotik_manual_zh_hans/.test(text), 'no hard-coded locale repository');
  assert.ok(!/git push .*mikrotik_manual/.test(text));
});

// ---------------------------------------------------------------------------
// The issue publisher (REST, mocked)
// ---------------------------------------------------------------------------

const TOKEN = 'test-token-never-printed';

function jsonResponse(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function mockFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    const method = init.method || 'GET';
    calls.push({url, method, headers: init.headers || {}, body: init.body ? JSON.parse(init.body) : null});
    for (const route of routes) {
      if ((route.method || 'GET') === method && url.includes(route.match)) {
        return jsonResponse(route.status ?? 200, route.body ?? {});
      }
    }
    return jsonResponse(404, {message: 'Not Found'});
  };
  impl.calls = calls;
  return impl;
}

function reportWithTriggers(triggers) {
  return {
    generated_at: '2026-12-21T00:00:00Z',
    policy: {total_entries: 100, files: [], force_translate: {count: 0}, dead_assets: {count: 0, expired: [], expiring: [], invalid: []}},
    locales: {'zh-Hans': healthyLocale()},
    growth: {available: false},
    triggers,
  };
}

test('the issue body carries the evidence and both guide links', () => {
  const body = buildIssueBody(reportWithTriggers([{id: 'chain-stalls', severity: 'high', message: 'stalled'}]));
  assert.match(body, /chain-stalls/);
  assert.match(body, /guides\/EVOLUTION\.md/);
  assert.match(body, /guides\/EVOLUTION-BACKLOG\.md/);
  assert.match(body, /state\/evolution-report\.json/);
});

test('publishIssue creates one issue, comments on it later and closes it when clean', async () => {
  const fetchImpl = mockFetch([
    {method: 'GET', match: '/issues?state=open', body: [{number: 7, title: ISSUE_TITLE, html_url: 'https://github.com/o/r/issues/7'}]},
    {method: 'GET', match: '/labels/evolution', body: {name: 'evolution'}},
    {method: 'POST', match: '/issues/7/comments', status: 201, body: {id: 1}},
    {method: 'PATCH', match: '/issues/7', body: {number: 7}},
  ]);
  const commented = await publishIssue({
    report: reportWithTriggers([{id: 'chain-stalls', severity: 'high', message: 'stalled'}]),
    repo: 'o/r',
    token: TOKEN,
    fetchImpl,
  });
  assert.equal(commented.action, 'commented');
  assert.ok(!JSON.stringify(commented).includes(TOKEN));

  const closed = await publishIssue({
    report: reportWithTriggers([]),
    repo: 'o/r',
    token: TOKEN,
    fetchImpl,
  });
  assert.equal(closed.action, 'closed');

  const created = mockFetch([
    {method: 'GET', match: '/issues?state=open', body: []},
    {method: 'GET', match: '/labels/evolution', body: {name: 'evolution'}},
    {method: 'POST', match: '/repos/o/r/issues', status: 201, body: {number: 9, html_url: 'https://github.com/o/r/issues/9'}},
  ]);
  const result = await publishIssue({
    report: reportWithTriggers([{id: 'policy-growth', severity: 'medium', message: 'grew'}]),
    repo: 'o/r',
    token: TOKEN,
    fetchImpl: created,
  });
  assert.equal(result.action, 'created');
  assert.equal(result.issue.number, 9);
});

test('publishIssue degrades to a warning on an API error instead of throwing', async () => {
  const fetchImpl = mockFetch([{method: 'GET', match: '/issues?state=open', status: 500, body: {message: 'boom'}}]);
  const result = await publishIssue({
    report: reportWithTriggers([{id: 'chain-stalls', severity: 'high', message: 'stalled'}]),
    repo: 'o/r',
    token: TOKEN,
    fetchImpl,
  });
  assert.equal(result.action, 'none');
  assert.ok(!JSON.stringify(result).includes(TOKEN));
});
