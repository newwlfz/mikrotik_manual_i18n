import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const repoRoot = path.resolve(import.meta.dirname, '../..');

function copySyncFixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'materialize-local-pages-'));
  fs.cpSync(path.join(repoRoot, 'tools'), path.join(tmp, 'tools'), {recursive: true});
  fs.mkdirSync(path.join(tmp, 'config'), {recursive: true});
  fs.copyFileSync(path.join(repoRoot, 'config', 'upstream.yml'), path.join(tmp, 'config', 'upstream.yml'));
  if (fs.existsSync(path.join(repoRoot, 'config', 'mirror.yml'))) {
    fs.copyFileSync(path.join(repoRoot, 'config', 'mirror.yml'), path.join(tmp, 'config', 'mirror.yml'));
  }
  for (const name of ['node_modules', 'package.json', 'package-lock.json']) {
    const src = path.join(repoRoot, name);
    if (fs.existsSync(src)) fs.symlinkSync(src, path.join(tmp, name));
  }
  fs.mkdirSync(path.join(tmp, 'data', 'manifests'), {recursive: true});
  fs.writeFileSync(
    path.join(tmp, 'data', 'manifests', 'current-version.json'),
    JSON.stringify({schema: 1, version: '7.25'}) + '\n',
  );
  fs.writeFileSync(path.join(tmp, 'versions.json'), JSON.stringify(['7.25', '7.24']) + '\n');
  return tmp;
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function writeText(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, value);
}

function runMaterialize(tmp, args = ['--version=7.24', '--write']) {
  return spawnSync(process.execPath, [path.join(tmp, 'tools', 'sync', 'materialize.mjs'), ...args], {
    cwd: tmp,
    encoding: 'utf8',
  });
}

function baseManifest() {
  return {
    schema: 2,
    generated_at: '2026-01-02T03:04:05Z',
    pages: [
      {
        local_path: 'cli-reference/interface/bridge/msrp.md',
        route: '/cli-reference/interface/bridge/msrp',
        origin: 'official',
        source_url: 'https://manual.mikrotik.com/docs/7.24/cli-reference/interface/bridge/msrp.md',
        official_title: 'MSRP',
        frontmatter: {
          official: {title: 'MSRP', sidebar_label: 'MSRP'},
          mirror: {sidebar_position: 1},
        },
      },
    ],
  };
}

test('local-pages index correction overlays flat manifest page and preserves provenance', () => {
  const tmp = copySyncFixture();
  writeJson(path.join(tmp, 'upstream', '7.24', 'manifest.json'), baseManifest());
  writeText(
    path.join(tmp, 'upstream', '7.24', 'docs', 'cli-reference', 'interface', 'bridge', 'msrp.md'),
    '# MSRP\n\nOfficial body\n',
  );
  writeText(
    path.join(
      tmp,
      'corrections',
      'local-pages',
      'versioned_docs',
      'version-7.24',
      'cli-reference',
      'interface',
      'bridge',
      'msrp',
      'index.md',
    ),
    [
      '---',
      'title: "interface/bridge/msrp"',
      'sidebar_label: "msrp"',
      'sidebar_position: 999',
      '---',
      '',
      '## interface/bridge/msrp',
      '',
      'Correction body',
      '',
    ].join('\n'),
  );

  const res = runMaterialize(tmp);
  assert.equal(res.status, 0, res.stderr + res.stdout);

  const out = path.join(tmp, 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge', 'msrp.md');
  const indexOut = path.join(tmp, 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge', 'msrp', 'index.md');
  assert.ok(fs.existsSync(out), 'flat canonical file should be written');
  assert.ok(!fs.existsSync(indexOut), 'index-form alternate must not be created');
  const doc = fs.readFileSync(out, 'utf8');
  assert.match(doc, /## interface\/bridge\/msrp/);
  assert.match(doc, /Correction body/);
  assert.match(doc, /sidebar_label: ["']?msrp["']?/);
  assert.match(doc, /sidebar_position: 999/);
  assert.match(doc, /source: https:\/\/manual\.mikrotik\.com\/docs\/7\.24\/cli-reference\/interface\/bridge\/msrp(?:\.md)?/);
  assert.match(doc, /captured_at: '?2026-01-02T03:04:05Z'?/);
  assert.match(doc, /title: ["']?interface\/bridge\/msrp["']?/);
});

test('local-pages flat+index correction for same route fails closed', () => {
  const tmp = copySyncFixture();
  writeJson(path.join(tmp, 'upstream', '7.24', 'manifest.json'), baseManifest());
  writeText(
    path.join(tmp, 'upstream', '7.24', 'docs', 'cli-reference', 'interface', 'bridge', 'msrp.md'),
    '# MSRP\n\nOfficial body\n',
  );
  const base = path.join(tmp, 'corrections', 'local-pages', 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge');
  writeText(path.join(base, 'msrp.md'), '---\ntitle: x\n---\n\nA\n');
  writeText(path.join(base, 'msrp', 'index.md'), '---\ntitle: x\n---\n\nB\n');

  const res = runMaterialize(tmp);
  assert.notEqual(res.status, 0);
  assert.match(res.stderr + res.stdout, /local-pages correction route conflict/);
  assert.match(res.stderr + res.stdout, /7\.24/);
  assert.match(res.stderr + res.stdout, /cli-reference\/interface\/bridge\/msrp/);

  const out = path.join(tmp, 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge', 'msrp.md');
  const indexOut = path.join(tmp, 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge', 'msrp', 'index.md');
  assert.ok(!fs.existsSync(out), 'must not half-materialize flat output');
  assert.ok(!fs.existsSync(indexOut), 'must not half-materialize index output');
});

test('local-pages correction for missing manifest route fails closed with actionable message', () => {
  const tmp = copySyncFixture();
  writeJson(path.join(tmp, 'upstream', '7.24', 'manifest.json'), baseManifest());
  writeText(
    path.join(tmp, 'upstream', '7.24', 'docs', 'cli-reference', 'interface', 'bridge', 'msrp.md'),
    '# MSRP\n\nOfficial body\n',
  );
  writeText(
    path.join(tmp, 'corrections', 'local-pages', 'versioned_docs', 'version-7.24', 'cli-reference', 'missing.md'),
    '---\ntitle: missing\n---\n\nBody\n',
  );

  const res = runMaterialize(tmp);
  assert.notEqual(res.status, 0);
  const out = res.stderr + res.stdout;
  assert.match(out, /missing manifest route/);
  assert.match(out, /register the page in upstream\/7\.24\/manifest\.json or remove the correction/);
  assert.match(out, /cli-reference\/missing/);
});

test('version without local-pages correction still materializes unchanged', () => {
  const tmp = copySyncFixture();
  writeJson(path.join(tmp, 'upstream', '7.24', 'manifest.json'), baseManifest());
  writeText(
    path.join(tmp, 'upstream', '7.24', 'docs', 'cli-reference', 'interface', 'bridge', 'msrp.md'),
    '---\ntitle: "MSRP"\nsidebar_label: "MSRP"\n---\n\n## Official\n\nBody\n',
  );

  const res = runMaterialize(tmp);
  assert.equal(res.status, 0, res.stderr + res.stdout);
  const out = path.join(tmp, 'versioned_docs', 'version-7.24', 'cli-reference', 'interface', 'bridge', 'msrp.md');
  const doc = fs.readFileSync(out, 'utf8');
  assert.match(doc, /## Official/);
  assert.match(doc, /source: https:\/\/manual\.mikrotik\.com\/docs\/7\.24\/cli-reference\/interface\/bridge\/msrp(?:\.md)?/);
  assert.match(doc, /captured_at: '?2026-01-02T03:04:05Z'?/);
  assert.doesNotMatch(doc, /Correction body/);
});
