import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';

import {
  parseArgs,
  parseFilter,
  resolveLocaleTargets,
  targetsToTsv,
  formatTargetsLine,
  run,
} from './resolve-locale-targets.mjs';

function makeRegistry() {
  return {
    default: 'en',
    locales: {
      en: {label: 'English', available: true, repo: 'org/en-repo'},
      'zh-Hans': {label: '简体中文', available: true, repo: 'org/zh-hans-repo'},
      'zh-Hant': {label: '繁體中文', available: false, repo: 'org/zh-hant-repo'},
      ja: {label: 'Japanese', available: true, repo: ''},
      ko: {label: 'Korean', available: true, repo: 'org/ko-repo'},
    },
  };
}

test('parseFilter splits comma/space and ignores empties', () => {
  assert.deepEqual(parseFilter(' zh-Hans, ko  ja '), ['zh-Hans', 'ko', 'ja']);
  assert.deepEqual(parseFilter(''), []);
  assert.deepEqual(parseFilter(undefined), []);
  assert.deepEqual(parseFilter('a,, ,b'), ['a', 'b']);
});

test('resolveLocaleTargets excludes default, unavailable, and missing repo', () => {
  const {targets, missing} = resolveLocaleTargets(makeRegistry());
  assert.deepEqual(targets, [
    {locale: 'zh-Hans', repo: 'org/zh-hans-repo'},
    {locale: 'ko', repo: 'org/ko-repo'},
  ]);
  assert.deepEqual(missing, []);
});

test('resolveLocaleTargets applies filter subset', () => {
  const {targets, missing} = resolveLocaleTargets(makeRegistry(), {filter: ['ko']});
  assert.deepEqual(targets, [{locale: 'ko', repo: 'org/ko-repo'}]);
  assert.deepEqual(missing, []);
});

test('resolveLocaleTargets reports unknown / non-target filter slugs as missing', () => {
  const {targets, missing} = resolveLocaleTargets(makeRegistry(), {filter: ['ko', 'xx', 'en', 'zh-Hant']});
  assert.deepEqual(targets, [{locale: 'ko', repo: 'org/ko-repo'}]);
  assert.deepEqual(missing, ['xx', 'en', 'zh-Hant']);
});

test('formatTargetsLine matches workflow log format', () => {
  assert.equal(
    formatTargetsLine([{locale: 'zh-Hans', repo: 'org/r'}], 'llm-sync'),
    '[llm-sync] targets: zh-Hans=org/r',
  );
  assert.equal(formatTargetsLine([], 'code-sync'), '[code-sync] targets: (none)');
});

test('targetsToTsv always ends with newline (non-empty and empty)', () => {
  assert.equal(targetsToTsv([{locale: 'a', repo: 'r/a'}, {locale: 'b', repo: 'r/b'}]), 'a r/a\nb r/b\n');
  assert.equal(targetsToTsv([]), '\n');
});

test('run github-output writes targets file and logs summary', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locale-targets-'));
  const registryPath = path.join(dir, 'locales.json');
  const outPath = path.join(dir, 'output.txt');
  fs.writeFileSync(registryPath, JSON.stringify(makeRegistry()), 'utf8');
  fs.writeFileSync(outPath, 'previous=1\n', 'utf8');

  const logs = [];
  const errors = [];
  const result = run(
    {registry: registryPath, filter: '', format: 'github-output', label: 'code-sync', githubOutput: outPath},
    {log: (...a) => logs.push(a.join(' ')), error: (...a) => errors.push(a.join(' '))},
  );

  assert.deepEqual(result.missing, []);
  assert.equal(
    fs.readFileSync(outPath, 'utf8'),
    'previous=1\ntargets=[{"locale":"zh-Hans","repo":"org/zh-hans-repo"},{"locale":"ko","repo":"org/ko-repo"}]\n',
  );
  assert.deepEqual(logs, ['[code-sync] targets: zh-Hans=org/zh-hans-repo, ko=org/ko-repo']);
  assert.deepEqual(errors, []);
});

test('run github-output warns for unknown filter slugs but keeps valid targets', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locale-targets-'));
  const registryPath = path.join(dir, 'locales.json');
  const outPath = path.join(dir, 'output.txt');
  fs.writeFileSync(registryPath, JSON.stringify(makeRegistry()), 'utf8');

  const logs = [];
  const errors = [];
  const result = run(
    {registry: registryPath, filter: 'zh-Hans,nope', format: 'github-output', label: 'code-sync', githubOutput: outPath},
    {log: (...a) => logs.push(a.join(' ')), error: (...a) => errors.push(a.join(' '))},
  );

  assert.deepEqual(result.targets, [{locale: 'zh-Hans', repo: 'org/zh-hans-repo'}]);
  assert.deepEqual(result.missing, ['nope']);
  assert.deepEqual(errors, ['::warning title=未知或未上线语种::nope']);
  assert.match(fs.readFileSync(outPath, 'utf8'), /targets=\[{"locale":"zh-Hans","repo":"org\/zh-hans-repo"}\]\n/);
});

test('run tsv formats pre-resolved targets-json (non-empty)', () => {
  const stdout = [];
  const orig = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk) => { stdout.push(String(chunk)); return true; };
  try {
    const result = run(
      {format: 'tsv', targetsJson: '[{"locale":"zh-Hans","repo":"org/zh-hans-repo"},{"locale":"ko","repo":"org/ko-repo"}]'},
      {log: () => {}, error: () => {}},
    );
    assert.deepEqual(result.targets, [
      {locale: 'zh-Hans', repo: 'org/zh-hans-repo'},
      {locale: 'ko', repo: 'org/ko-repo'},
    ]);
  } finally {
    process.stdout.write = orig;
  }
  assert.equal(stdout.join(''), 'zh-Hans org/zh-hans-repo\nko org/ko-repo\n');
});

test('run tsv emits trailing newline for empty targets-json', () => {
  const stdout = [];
  const orig = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk) => { stdout.push(String(chunk)); return true; };
  try {
    run({format: 'tsv', targetsJson: '[]'}, {log: () => {}, error: () => {}});
  } finally {
    process.stdout.write = orig;
  }
  assert.equal(stdout.join(''), '\n');
});

test('run json prints JSON array', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locale-targets-'));
  const registryPath = path.join(dir, 'locales.json');
  fs.writeFileSync(registryPath, JSON.stringify(makeRegistry()), 'utf8');
  const stdout = [];
  const orig = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk) => { stdout.push(String(chunk)); return true; };
  try {
    run({registry: registryPath, format: 'json'}, {log: () => {}, error: () => {}});
  } finally {
    process.stdout.write = orig;
  }
  assert.equal(
    stdout.join(''),
    JSON.stringify([
      {locale: 'zh-Hans', repo: 'org/zh-hans-repo'},
      {locale: 'ko', repo: 'org/ko-repo'},
    ]),
  );
});

test('run rejects bad args / missing registry / bad format', () => {
  assert.throws(() => run({format: 'nope'}), /--format must be one of/);
  assert.throws(() => run({format: 'github-output', registry: '/nope/missing.json'}), /registry not found/);
  assert.throws(
    () => run({format: 'github-output', targetsJson: '[]'}, {env: {}}),
    /requires --github-output or GITHUB_OUTPUT/,
  );
});

test('parseArgs rejects unknown arg and missing value', () => {
  assert.throws(() => parseArgs(['--wat']), /unknown argument/);
  assert.throws(() => parseArgs(['--format']), /missing value/);
});

test('CLI smoke: resolves from registry and emits github-output', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locale-targets-'));
  const registryPath = path.join(dir, 'locales.json');
  const outPath = path.join(dir, 'gh.txt');
  fs.writeFileSync(registryPath, JSON.stringify(makeRegistry()), 'utf8');

  const script = path.resolve('tools/ci/resolve-locale-targets.mjs');
  const res = spawnSync(process.execPath, [
    script,
    '--format', 'github-output',
    '--registry', registryPath,
    '--github-output', outPath,
    '--label', 'llm-sync',
  ], {
    cwd: dir,
    encoding: 'utf8',
  });

  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /\[llm-sync\] targets: zh-Hans=org\/zh-hans-repo, ko=org\/ko-repo/);
  assert.match(fs.readFileSync(outPath, 'utf8'), /targets=\[/);
});

test('CLI smoke works when the script path contains spaces', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'locale targets with space '));
  const script = path.join(dir, 'resolve locale targets.mjs');
  const registryPath = path.join(dir, 'locales.json');
  const outPath = path.join(dir, 'gh output.txt');
  fs.copyFileSync(path.resolve('tools/ci/resolve-locale-targets.mjs'), script);
  fs.writeFileSync(registryPath, JSON.stringify(makeRegistry()), 'utf8');

  const res = spawnSync(process.execPath, [
    script,
    '--format', 'github-output',
    '--registry', registryPath,
    '--github-output', outPath,
    '--label', 'llm-sync',
  ], {
    cwd: dir,
    encoding: 'utf8',
  });

  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /\[llm-sync\] targets: zh-Hans=org\/zh-hans-repo, ko=org\/ko-repo/);
  assert.match(fs.readFileSync(outPath, 'utf8'), /targets=\[/);

  // Importing the module (rather than executing it directly) must not trigger main().
  const imported = spawnSync(process.execPath, [
    '-e',
    'import(process.argv[1]).then(() => console.log("IMPORT_OK"))',
    pathToFileURL(script).href,
  ], {cwd: dir, encoding: 'utf8'});
  assert.equal(imported.status, 0, imported.stderr || imported.stdout);
  assert.equal(imported.stdout.trim(), 'IMPORT_OK');
});
