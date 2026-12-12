/**
 * Integration simulation of the hub heartbeat's locale-target derivation.
 *
 * The heartbeat script is an inline `actions/github-script` body, so this test
 * extracts that exact script from `.github/workflows/heartbeat.yml` and runs it
 * with mocked GitHub APIs. The assertion is about the shipped workflow, not
 * about a copy of its logic:
 *
 *   - a registry that starts en-only and gains zh-Hans mid-run must dispatch
 *     zh-Hans in the *next* round (the old code derived targets once before the
 *     round loop and never dispatched it);
 *   - an unchanged registry is not logged again (no per-round noise);
 *   - `available: false`, the default locale and an invalid `repo` are skipped,
 *     and duplicate repositories are deduped;
 *   - an unreadable registry still degrades to no targets with a warning, and
 *     never to a hard-coded locale list.
 *
 * Run from the hub root:
 *   node --test tools/ci/heartbeat-targets.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKFLOW = path.join(HERE, '../../.github/workflows/heartbeat.yml');
const SELF = 'newwlfz/mikrotik_manual_i18n';
const ZH = 'newwlfz/mikrotik_manual_zh_hans';

/** The inline heartbeat program, exactly as shipped in the workflow. */
function heartbeatScript() {
  const workflow = YAML.parse(fs.readFileSync(WORKFLOW, 'utf8'));
  const step = (workflow.jobs?.heartbeat?.steps || []).find(
    (entry) => entry.uses === 'actions/github-script@v7',
  );
  assert.ok(step, 'heartbeat github-script step not found');
  assert.equal(typeof step.with?.script, 'string', 'heartbeat step has no inline script');
  return step.with.script;
}

const SCRIPT = heartbeatScript();

const EN_ONLY = {
  default: 'en',
  locales: {
    en: {available: true, repo: SELF},
  },
};

const EN_AND_ZH = {
  default: 'en',
  locales: {
    en: {available: true, repo: SELF},
    'zh-Hans': {available: true, repo: ZH},
  },
};

const encode = (value) =>
  Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64');

function reply(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    async text() {
      if (body === undefined) return '';
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
    async json() {
      return body;
    },
  };
}

/**
 * Run the shipped heartbeat script with mocked APIs.
 *
 * `registries` is consumed one entry per `getContent` call (the last entry
 * repeats), which models `locales.json` changing while the heartbeat runs.
 * Returns the ordered event log, the captured core output and the final state.
 */
async function runHeartbeat({registries = [EN_ONLY], rounds = 1, chains = {}}) {
  const events = [];
  const logs = [];
  let registryCalls = 0;
  let stateSha = 'sha-0';
  let writes = 0;
  let state = {schema: 1, owner: null, lease_until: 0, dispatches: {}};

  const github = {
    rest: {
      repos: {
        async getContent() {
          const index = Math.min(registryCalls, registries.length - 1);
          registryCalls++;
          return {data: {content: encode(registries[index])}};
        },
      },
    },
  };

  const core = {
    info: (message) => logs.push(String(message)),
    warning: (message) => logs.push('WARN ' + message),
    notice: (message) => logs.push('NOTICE ' + message),
    error: (message) => logs.push('ERROR ' + message),
    summary: {
      addHeading() {
        return this;
      },
      addRaw() {
        return this;
      },
      async write() {},
    },
  };

  const fetch = async (url, options = {}) => {
    const method = options.method || 'GET';
    if (url.startsWith('https://raw.githubusercontent.com/')) {
      const match = url.match(/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/main\/([^?]+)/);
      if (!match) return reply(404);
      const [, repoFull, file] = match;
      if (file === 'state/chain.json' && chains[repoFull]) return reply(200, chains[repoFull]);
      // No chain state and no public state files: every round is "due".
      return reply(404);
    }
    assert.ok(url.startsWith('https://api.github.com'), `unexpected fetch ${url}`);
    const route = url.slice('https://api.github.com'.length);

    if (route === `/repos/${SELF}/contents/state/heartbeat.json`) {
      if (method === 'GET') return reply(200, {content: encode(state), sha: stateSha});
      if (method === 'PUT') {
        const body = JSON.parse(options.body);
        state = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
        stateSha = `sha-${++writes}`;
        events.push({type: 'state-write', message: body.message});
        const renew = /renew lease \(round (\d+)\/\d+\)/.exec(body.message);
        if (renew) events.push({type: 'renew', round: Number(renew[1])});
        return reply(200, {content: {sha: stateSha}});
      }
    }

    const dispatch = /^\/repos\/([^/]+\/[^/]+)\/actions\/workflows\/([^/]+)\/dispatches$/.exec(route);
    if (dispatch && method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      events.push({
        type: 'dispatch',
        repo: dispatch[1],
        workflow: dispatch[2],
        inputs: body.inputs || {},
      });
      return reply(204);
    }

    if (/^\/repos\/[^/]+\/[^/]+\/actions\/workflows\/[^/]+\/runs\?per_page=\d+$/.test(route)) {
      return reply(200, {workflow_runs: []});
    }

    return reply(404);
  };

  const env = {
    ROUNDS: String(rounds),
    ROUND_MS: '0',
    GENERATION: '0',
    TARGET_WORKFLOW: 'pages.yml',
    CROSS_REPO_TOKEN: 'test-token',
    HEARTBEAT_NO_HANDOFF: '1',
    HEARTBEAT_FAKE_NOW: '',
    LLM_BASE_URL: '',
    LLM_MODEL: '',
    LLM_TIMEOUT_MS: '',
    LLM_API_KEY: '',
  };

  const run = new Function(
    'context',
    'github',
    'core',
    'fetch',
    'process',
    'Buffer',
    'setTimeout',
    `return (async () => {\n${SCRIPT}\n})();`,
  );
  await run(
    {repo: {owner: 'newwlfz', repo: 'mikrotik_manual_i18n'}, runId: 424242},
    github,
    core,
    fetch,
    {env},
    Buffer,
    setTimeout,
  );

  return {events, logs, state};
}

const localeDispatches = (events) =>
  events.filter((event) => event.type === 'dispatch' && event.repo !== SELF);

const targetLogs = (logs) => logs.filter((line) => line.includes('[heartbeat] targets: '));

test('a locale registered mid-run is dispatched in the next round', async () => {
  const {events, logs} = await runHeartbeat({registries: [EN_ONLY, EN_AND_ZH], rounds: 2});

  const zh = localeDispatches(events).filter((event) => event.repo === ZH);
  assert.equal(zh.length, 1, 'zh-Hans is dispatched exactly once');
  assert.equal(zh[0].workflow, 'pages.yml');

  // It happened in round 2, after round 1 renewed its lease.
  const renew1 = events.findIndex((event) => event.type === 'renew' && event.round === 1);
  const dispatchZh = events.findIndex((event) => event.type === 'dispatch' && event.repo === ZH);
  const renew2 = events.findIndex((event) => event.type === 'renew' && event.round === 2);
  assert.ok(renew1 >= 0 && renew2 > renew1, 'both rounds renewed the lease');
  assert.ok(dispatchZh > renew1 && dispatchZh < renew2, 'zh-Hans dispatched during round 2');

  assert.deepEqual(targetLogs(logs), [
    '[heartbeat] targets: none',
    '[heartbeat] targets: +zh-Hans',
  ]);
});

test('an unchanged registry is not logged again', async () => {
  const {events, logs} = await runHeartbeat({
    registries: [EN_ONLY, EN_AND_ZH, EN_AND_ZH],
    rounds: 3,
    // A healthy, due chain: the first dispatch is recorded, then deduped.
    chains: {[ZH]: {next_attempt: 0, halted: false}},
  });

  assert.equal(targetLogs(logs).length, 2, 'only the two changes are logged');
  assert.equal(
    localeDispatches(events).filter((event) => event.repo === ZH).length,
    1,
    'the third round dedupes instead of dispatching again',
  );
});

test('available:false, the default locale and invalid repos are skipped; duplicates dedupe', async () => {
  const registry = {
    default: 'en',
    locales: {
      en: {available: true, repo: SELF},
      'zh-Hans': {available: false, repo: ZH},
      fr: {available: true, repo: 'newwlfz/mikrotik_manual_fr'},
      'fr-CA': {available: true, repo: 'NEWWLFZ/MIKROTIK_MANUAL_FR'},
      de: {available: true, repo: 'not-a-repo'},
      es: {available: true, repo: '  newwlfz/mikrotik_manual_es  '},
    },
  };
  const {events, logs} = await runHeartbeat({registries: [registry], rounds: 1});

  assert.deepEqual(
    localeDispatches(events).map((event) => event.repo),
    ['newwlfz/mikrotik_manual_fr', 'newwlfz/mikrotik_manual_es'],
  );
  assert.deepEqual(targetLogs(logs), ['[heartbeat] targets: fr, es']);
});

test('an unreadable registry degrades to no targets with a warning, never a fallback', async () => {
  // The checked-in locales.json does list zh-Hans; a broken read must not use it.
  const {events, logs} = await runHeartbeat({registries: ['{not json'], rounds: 1});

  assert.deepEqual(localeDispatches(events), []);
  assert.ok(
    logs.some((line) => line.startsWith('WARN [heartbeat] cannot derive targets from locales.json:')),
    'the parse failure is reported as a warning',
  );
  assert.deepEqual(targetLogs(logs), ['[heartbeat] targets: none']);
});
