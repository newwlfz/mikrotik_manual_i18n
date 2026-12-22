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
 *     never to a hard-coded locale list;
 *   - the LLM configuration is re-read from the repository variables every
 *     round: a model changed mid-run dispatches in the next round, an unchanged
 *     configuration does not dispatch, a failing variables API falls back to
 *     the job-start env values without crashing, and the 24 h dedupe window
 *     still suppresses a dispatch right after a successful sync.
 *
 * Run from the hub root:
 *   node --test tools/ci/heartbeat-targets.test.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKFLOW = path.join(HERE, '../../.github/workflows/heartbeat.yml');
const SELF = 'newwlfz/mikrotik_manual_i18n';
const ZH = 'newwlfz/mikrotik_manual_zh_hans';
// github-script exposes `require`; the ESM test file has to build one.
const require = createRequire(import.meta.url);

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

/** The sync workflow's fingerprint format: sha256(base\\nmodel\\ntimeout\\nkey)[:16]. */
const fingerprint = (baseUrl, model, timeout, key) =>
  crypto
    .createHash('sha256')
    .update([baseUrl, model, timeout, key].map((value) => String(value ?? '')).join('\n'))
    .digest('hex')
    .slice(0, 16);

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
async function runHeartbeat({
  registries = [EN_ONLY],
  rounds = 1,
  chains = {},
  // One entry per `listRepoVariables` call (the last entry repeats). An Error
  // entry makes that call reject, modelling an API failure.
  variables = [[]],
  // The REST fallback (`/repos/<self>/actions/variables`) used when
  // `listRepoVariables` fails: an array of variables, or null for a 403.
  restVariables = null,
  llmConfig = null,
  initialState = {},
  env: envOverrides = {},
}) {
  const events = [];
  const logs = [];
  let registryCalls = 0;
  let variableCalls = 0;
  let stateSha = 'sha-0';
  let writes = 0;
  let state = Object.assign({schema: 1, owner: null, lease_until: 0, dispatches: {}}, initialState);

  const github = {
    rest: {
      repos: {
        async getContent() {
          const index = Math.min(registryCalls, registries.length - 1);
          registryCalls++;
          return {data: {content: encode(registries[index])}};
        },
      },
      actions: {
        async listRepoVariables() {
          const index = Math.min(variableCalls, variables.length - 1);
          variableCalls++;
          const entry = variables[index];
          if (entry instanceof Error) throw entry;
          return {data: {total_count: entry.length, variables: entry}};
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
      if (file === 'state/llm-config.json' && llmConfig) return reply(200, llmConfig);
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

    // REST fallback for repository variables (used when the github-script
    // client is refused). null models the production 403.
    if (route === `/repos/${SELF}/actions/variables?per_page=100`) {
      if (Array.isArray(restVariables)) {
        return reply(200, {total_count: restVariables.length, variables: restVariables});
      }
      return reply(403, {message: 'Resource not accessible by integration'});
    }

    return reply(404);
  };

  const env = Object.assign({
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
  }, envOverrides);

  const run = new Function(
    'context',
    'github',
    'core',
    'fetch',
    'process',
    'Buffer',
    'setTimeout',
    'require',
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
    require,
  );

  return {events, logs, state};
}

const localeDispatches = (events) =>
  events.filter((event) => event.type === 'dispatch' && event.repo !== SELF);

const targetLogs = (logs) => logs.filter((line) => line.includes('[heartbeat] targets: '));

const llmDispatches = (events) =>
  events.filter((event) => event.type === 'dispatch' && event.workflow === 'sync-llm-config.yml');

const llmFingerprintLogs = (logs) => logs.filter((line) => line.includes('[heartbeat] llm-config fingerprint='));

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

test('a halted chain is reported as a wait and never dispatched', async () => {
  // A halted chain used to be dispatched anyway (decide ignored `halted`): the
  // run skipped at chain preflight but still burned an LLM preflight, and its
  // green conclusion hid the halt. It must wait, not spin.
  const {events, logs, state} = await runHeartbeat({
    registries: [EN_AND_ZH],
    rounds: 2,
    chains: {[ZH]: {next_attempt: 0, halted: true, pending: 43245}},
  });

  assert.equal(
    localeDispatches(events).filter((event) => event.repo === ZH).length,
    0,
    'no dispatch into a halted chain',
  );
  assert.ok(
    logs.some((line) => line.startsWith('WARN ') && line.includes('chain is halted')),
    'the halt is surfaced as a warning',
  );
  assert.match(String(state.last_round), /zh-Hans: wait \(halted\)/);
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

// ---------------- live LLM configuration ----------------

const LLM_BASE = 'https://llm.example/v1';
const LLM_TIMEOUT = '60000';
const LLM_KEY = 'test-key';
const llmEnv = (model) => ({
  LLM_BASE_URL: LLM_BASE,
  LLM_MODEL: model,
  LLM_TIMEOUT_MS: LLM_TIMEOUT,
  LLM_API_KEY: LLM_KEY,
});
const llmVars = (model) => [
  {name: 'LLM_BASE_URL', value: LLM_BASE},
  {name: 'LLM_MODEL', value: model},
  {name: 'LLM_TIMEOUT_MS', value: LLM_TIMEOUT},
];

test('a model changed mid-run is read live and dispatched in the next round', async () => {
  const {events, logs} = await runHeartbeat({
    rounds: 2,
    variables: [llmVars('model-a'), llmVars('model-b')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    env: llmEnv('model-a'),
  });

  const dispatches = llmDispatches(events);
  assert.equal(dispatches.length, 1, 'the changed configuration dispatches exactly once');
  const renew1 = events.findIndex((event) => event.type === 'renew' && event.round === 1);
  const dispatchIndex = events.findIndex(
    (event) => event.type === 'dispatch' && event.workflow === 'sync-llm-config.yml',
  );
  assert.ok(renew1 >= 0 && dispatchIndex > renew1, 'the dispatch happens in round 2, not round 1');

  const fpLogs = llmFingerprintLogs(logs);
  assert.deepEqual(fpLogs, [
    `[heartbeat] llm-config fingerprint=${fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY).slice(0, 8)} (live)`,
    `[heartbeat] llm-config fingerprint=${fingerprint(LLM_BASE, 'model-b', LLM_TIMEOUT, LLM_KEY).slice(0, 8)} (live)`,
  ]);
});

test('an unchanged live configuration is logged once and never dispatches', async () => {
  const {events, logs} = await runHeartbeat({
    rounds: 3,
    variables: [llmVars('model-a')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    env: llmEnv('model-a'),
  });

  assert.deepEqual(llmDispatches(events), []);
  assert.equal(llmFingerprintLogs(logs).length, 1, 'the fingerprint is logged only once');
});

test('a failing variables API falls back to the env snapshot without crashing', async () => {
  const {events, logs, state} = await runHeartbeat({
    rounds: 1,
    variables: [new Error('variables API unavailable')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    env: llmEnv('model-a'),
  });

  assert.ok(
    logs.some(
      (line) =>
        line.includes('cannot read the live LLM variables') &&
        line.includes('using the job-start env values'),
    ),
    'the fallback is reported as a warning',
  );
  assert.deepEqual(llmDispatches(events), [], 'the env fingerprint still matches the stored one');
  assert.equal(state.rounds, 1, 'the round completed and renewed the lease');
  assert.deepEqual(llmFingerprintLogs(logs), [
    `[heartbeat] llm-config fingerprint=${fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY).slice(0, 8)} (env fallback)`,
  ]);
});

test('an unchanged fingerprint within the dedupe window is not dispatched', async () => {
  const {events, logs} = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    initialState: {last_llm_sync: Date.now() - 60 * 1000},
    env: llmEnv('model-a'),
  });

  assert.deepEqual(llmDispatches(events), []);
  assert.ok(
    logs.some((line) => line.includes('llm-config: dedupe')),
    'the round reports the dedupe reason',
  );
});

test('a changed fingerprint dispatches even inside the dedupe window', async () => {
  // The old ordering checked dedupe first, so a real hub config change could be
  // suppressed for up to 24 hours.
  const {events, logs, state} = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-b')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    initialState: {last_llm_sync: Date.now() - 60 * 1000},
    env: llmEnv('model-b'),
  });

  const dispatches = llmDispatches(events);
  assert.equal(dispatches.length, 1, 'the changed fingerprint is dispatched');
  assert.ok(
    logs.some((line) => line.includes('llm-config: dispatched (fingerprint-changed)')),
    'the reason is fingerprint-changed, not dedupe',
  );
  assert.equal(typeof state.last_llm_dispatch, 'number', 'the attempt time is recorded');
});

test('a successful sync advances last_llm_sync from the state file, not from dispatch', async () => {
  const updatedAt = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const {events, state} = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: updatedAt,
    },
    initialState: {last_llm_sync: 1},
    env: llmEnv('model-a'),
  });

  assert.deepEqual(llmDispatches(events), [], 'a matching state is fresh, no dispatch');
  assert.equal(state.last_llm_sync, Date.parse(updatedAt), 'last_llm_sync comes from state.updated_at');
});

test('a stale state older than 24 h is dispatched again', async () => {
  const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
  const {events, logs} = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: old,
    },
    env: llmEnv('model-a'),
  });

  assert.equal(llmDispatches(events).length, 1);
  assert.ok(logs.some((line) => line.includes('llm-config: dispatched (stale-24h)')));
});

test('a missing state file is dispatched', async () => {
  const {events, logs} = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: null,
    env: llmEnv('model-a'),
  });

  assert.equal(llmDispatches(events).length, 1);
  assert.ok(logs.some((line) => line.includes('llm-config: dispatched (no-state)')));
});

test('a failed sync retries after the attempt throttle', async () => {
  const failureAt = Date.now() - 11 * 60 * 1000;
  const failedState = {
    fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
    updated_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    last_failure: {at: new Date(failureAt).toISOString(), repos: {}, errors: {}},
  };
  const env = llmEnv('model-a');

  const throttled = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: failedState,
    initialState: {last_llm_dispatch: Date.now() - 5 * 60 * 1000},
    env,
  });
  assert.deepEqual(llmDispatches(throttled.events), [], 'a recent attempt is throttled');
  assert.ok(throttled.logs.some((line) => line.includes('llm-config: attempt-throttle')));

  const retried = await runHeartbeat({
    rounds: 1,
    variables: [llmVars('model-a')],
    llmConfig: failedState,
    initialState: {last_llm_dispatch: Date.now() - 11 * 60 * 1000},
    env,
  });
  assert.equal(llmDispatches(retried.events).length, 1, 'after the throttle the retry happens');
  assert.ok(retried.logs.some((line) => line.includes('llm-config: dispatched (retry-after-failure)')));
});

test('a refused github-script variables read falls back to the CROSS_REPO_TOKEN REST call', async () => {
  const {events, logs} = await runHeartbeat({
    rounds: 1,
    variables: [new Error('Resource not accessible by integration')],
    restVariables: llmVars('model-b'),
    llmConfig: {
      fingerprint: fingerprint(LLM_BASE, 'model-a', LLM_TIMEOUT, LLM_KEY),
      updated_at: new Date().toISOString(),
    },
    env: llmEnv('model-a'),
  });

  assert.equal(llmDispatches(events).length, 1, 'the live model-b fingerprint is used');
  assert.ok(
    logs.some((line) => line.includes('fell back to CROSS_REPO_TOKEN REST')),
    'the fallback is reported without the token',
  );
  assert.ok(
    logs.some((line) => line.includes(`fingerprint=${fingerprint(LLM_BASE, 'model-b', LLM_TIMEOUT, LLM_KEY).slice(0, 8)} (live)`)),
    'the fingerprint is the live one, not the env snapshot',
  );
  assert.ok(!logs.some((line) => line.includes('test-token')), 'the token is never logged');
});
