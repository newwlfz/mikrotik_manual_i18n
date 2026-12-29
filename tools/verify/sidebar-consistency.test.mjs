#!/usr/bin/env node
/**
 * node --test tools/verify/sidebar-consistency.test.mjs
 *
 * The sidebar generator legitimately merges pages the official crawl could not
 * reach and appends a local compare link; it records those additions in a
 * declarative build ledger. These tests prove the verifier consumes that ledger
 * without weakening the underlying parity guarantee:
 *   (a) declared additions pass,
 *   (b) an undeclared extra sidebar document still fails,
 *   (c) a stale declared addition fails,
 *   (d) a dropped official sidebar document still fails.
 *
 * All fixtures are inline and run in a temporary copy of the tool tree.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Works both in the hub checkout and in a rendered locale repository / template
// tree: walk up to the nearest root that has both package.json and node_modules.
let REPO = path.resolve(HERE, '../..');
while (
  (!fs.existsSync(path.join(REPO, 'package.json')) || !fs.existsSync(path.join(REPO, 'node_modules'))) &&
  path.dirname(REPO) !== REPO
) {
  REPO = path.dirname(REPO);
}

function fixture({treeIds, manifestIds, declaredDocs = [], withLedger = true}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-consistency-'));
  const mkdir = (rel) => fs.mkdirSync(path.join(root, rel), {recursive: true});
  const writeJson = (rel, value) => {
    mkdir(path.dirname(rel));
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(value, null, 2)}\n`);
  };
  fs.mkdirSync(path.join(root, 'tools/verify'), {recursive: true});
  fs.mkdirSync(path.join(root, 'tools/sync/lib'), {recursive: true});
  if (fs.existsSync(path.join(REPO, 'node_modules'))) {
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(root, 'node_modules'));
  }
  fs.copyFileSync(path.join(HERE, 'sidebar-consistency.mjs'), path.join(root, 'tools/verify/sidebar-consistency.mjs'));
  fs.copyFileSync(
    path.join(REPO, 'tools/sync/lib/versions.mjs'),
    path.join(root, 'tools/sync/lib/versions.mjs'),
  );
  mkdir('config');
  fs.writeFileSync(path.join(root, 'config/upstream.yml'), 'sections:\n  docs: {}\n');
  writeJson('data/manifests/current-version.json', {version: '7.26'});
  writeJson('versions.json', []);
  const compareId = 'cli-reference/compare-versions';
  writeJson('data/manifests/docs-7.26-sidebar.json', {
    docs: [
      ...manifestIds.map((id) => ({type: 'doc', id, label: id})),
      {type: 'category', label: 'CLI Reference', items: [{type: 'doc', id: compareId, label: 'Version comparison'}]},
    ],
  });
  if (withLedger) {
    writeJson('data/manifests/sidebar-build-7.26.json', {
      version: '7.26',
      sidebar: 'data/manifests/docs-7.26-sidebar.json',
      declared_docs: declaredDocs,
      declared_links: [],
    });
  }
  // Docusaurus's `compare-versions` link shape must be present in the tree for
  // comparePositionMismatch; the manifest has no CLI Reference otherwise.
  const items = treeIds.map((id) => ({type: 'doc', id, label: id}));
  items.push({type: 'category', label: 'CLI Reference', items: [{type: 'doc', id: 'cli-reference/compare-versions'}]});
  fs.writeFileSync(
    path.join(root, 'sidebars.ts'),
    "import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';\n" +
      `const sidebars: SidebarsConfig = ${JSON.stringify({docs: items})};\nexport default sidebars;\n`,
  );
  for (const id of [...treeIds, 'cli-reference/compare-versions']) {
    const file = path.join(root, 'docs', `${id}.md`);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, '---\ntitle: x\n---\n\nbody\n');
  }
  const result = spawnSync(process.execPath, [
    path.join(root, 'tools/verify/sidebar-consistency.mjs'), '--version=7.26',
  ], {cwd: root, encoding: 'utf8'});
  fs.rmSync(root, {recursive: true, force: true});
  return {status: result.status, output: `${result.stdout}${result.stderr}`};
}

test('declared sidebar additions from the build ledger pass offline parity', () => {
  const result = fixture({
    manifestIds: ['a', 'b'],
    treeIds: ['a', 'b', 'diagnostics-monitoring-and-troubleshooting/internet-slow-or-down'],
    declaredDocs: ['diagnostics-monitoring-and-troubleshooting/internet-slow-or-down'],
  });
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /sidebar documents absent from the manifest: 0/);
  assert.match(result.output, /stale declared sidebar additions: 0/);
});

test('an undeclared extra sidebar document still fails', () => {
  const result = fixture({
    manifestIds: ['a', 'b'],
    treeIds: ['a', 'b', 'diagnostics-monitoring-and-troubleshooting/internet-slow-or-down'],
    declaredDocs: [],
  });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /sidebar documents absent from the manifest: 1/);
});

test('a stale declared addition fails instead of being ignored', () => {
  const result = fixture({
    manifestIds: ['a', 'b'],
    treeIds: ['a', 'b'],
    declaredDocs: ['ghost-page'],
  });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /stale declared sidebar additions: 1/);
});

test('a missing build ledger does not silently allow extra documents', () => {
  const result = fixture({
    manifestIds: ['a', 'b'],
    treeIds: ['a', 'b', 'undeclared'],
    withLedger: false,
  });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /sidebar documents absent from the manifest: 1/);
});

test('a dropped official sidebar document still fails', () => {
  const result = fixture({
    manifestIds: ['a', 'b'],
    treeIds: ['a'],
    declaredDocs: [],
  });
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /documents missing from the sidebar: 1/);
});

test('build-sidebars emits the ledger that verify-sidebar consumes', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-build-ledger-'));
  const mkdir = (rel) => fs.mkdirSync(path.join(root, rel), {recursive: true});
  const writeJson = (rel, value) => {
    mkdir(path.dirname(rel));
    fs.writeFileSync(path.join(root, rel), `${JSON.stringify(value, null, 2)}\n`);
  };
  mkdir('tools/verify');
  mkdir('tools/sync/lib');
  mkdir('tools/translate/lib');
  mkdir('config');
  if (fs.existsSync(path.join(REPO, 'node_modules'))) {
    fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(root, 'node_modules'));
  }
  for (const [src, dest] of [
    [path.join(HERE, 'sidebar-consistency.mjs'), 'tools/verify/sidebar-consistency.mjs'],
    [path.join(REPO, 'tools/sync/build-sidebars.mjs'), 'tools/sync/build-sidebars.mjs'],
    [path.join(REPO, 'tools/sync/lib/versions.mjs'), 'tools/sync/lib/versions.mjs'],
    [path.join(REPO, 'tools/translate/lib/frontmatter.mjs'), 'tools/translate/lib/frontmatter.mjs'],
  ]) fs.copyFileSync(src, path.join(root, dest));
  fs.writeFileSync(path.join(root, 'config/upstream.yml'), 'sections:\n  docs: {}\n');
  writeJson('data/manifests/current-version.json', {version: '7.26'});
  writeJson('versions.json', []);
  const unreachable = 'diagnostics-monitoring-and-troubleshooting/internet-slow-or-down';
  writeJson('data/manifests/docs-7.26-sidebar.json', {
    docs: [
      {type: 'doc', id: 'a', label: 'A'},
      {
        type: 'category', label: 'Diagnostics', key: 'diagnostics-monitoring-and-troubleshooting',
        items: [{type: 'doc', id: 'diagnostics-monitoring-and-troubleshooting/overview'}],
      },
      {type: 'category', label: 'CLI Reference', items: [{type: 'doc', id: 'cli-reference/compare-versions', label: 'Version comparison'}]},
    ],
  });
  for (const id of ['a', 'cli-reference/compare-versions', 'diagnostics-monitoring-and-troubleshooting/overview', unreachable]) {
    const file = path.join(root, 'docs', `${id}.md`);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(
      file,
      id === unreachable
        ? `---\ntitle: Internet slow or down\nsidebar_key: ${unreachable}\nsidebar_position: 5\n---\n\nbody\n`
        : '---\ntitle: x\n---\n\nbody\n',
    );
  }
  try {
    const built = spawnSync(process.execPath, [
      path.join(root, 'tools/sync/build-sidebars.mjs'),
      '--version', '7.26',
      '--sidebar', 'data/manifests/docs-7.26-sidebar.json',
      '--docs', 'docs',
      '--compare',
    ], {cwd: root, encoding: 'utf8'});
    assert.equal(built.status, 0, `${built.stdout}${built.stderr}`);
    assert.match(built.stdout, /merged 1 page\(s\)/);
    const ledger = JSON.parse(fs.readFileSync(path.join(root, 'data/manifests/sidebar-build-7.26.json'), 'utf8'));
    assert.deepEqual(ledger.declared_docs, [unreachable]);
    const verified = spawnSync(process.execPath, [
      path.join(root, 'tools/verify/sidebar-consistency.mjs'), '--version=7.26',
    ], {cwd: root, encoding: 'utf8'});
    assert.equal(verified.status, 0, `${verified.stdout}${verified.stderr}`);
    assert.match(verified.stdout, /sidebar documents absent from the manifest: 0/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
