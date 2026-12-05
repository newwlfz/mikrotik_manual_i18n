// Regression guard for sync 404/410 orphan handling (B).
// Run with: node --test tools/sync/orphan-regression.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const root0 = path.resolve(import.meta.dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root0, rel), 'utf8');

test('template fetch-upstream removes stale local file on 404/410 orphan', () => {
  const src = read('templates/locale-repo/tools/sync/fetch-upstream.mjs');
  assert.match(src, /const ORPHAN_STATUSES = new Set\(\[404, 410\]\)/);
  assert.match(src, /function isOrphan\(error\)/);
  assert.match(src, /if \(isOrphan\(error\)\)/);
  assert.match(src, /fs\.rmSync\(orphanTarget, \{force: true\}\)/);
  assert.match(src, /deleted\.push\(item\.localPath\)/);
  assert.match(src, /stats\.deleted\+\+/);
  assert.match(src, /deleted,\n\s*};\n\s*if \(!CHECK\) writeJson\(manifestFile, manifest\);/);
});

test('hub fetch-upstream also removes stale local file on 404/410 orphan', () => {
  const src = read('tools/sync/fetch-upstream.mjs');
  assert.match(src, /if \(isOrphan\(error\)\)/);
  assert.match(src, /fs\.rmSync\(orphanTarget, \{force: true\}\)/);
  assert.match(src, /deleted\.push\(item\.localPath\)/);
});

test('prune-orphans honors manifest-deleted pages (including degraded llms mode)', () => {
  for (const rel of ['tools/sync/prune-orphans.mjs', 'templates/locale-repo/tools/sync/prune-orphans.mjs']) {
    const src = read(rel);
    assert.match(src, /manifest\?\.deleted \|\| \[\]/, rel);
    assert.match(src, /deletedByFetch/, rel);
    assert.match(src, /pruning only manifest-deleted pages/, rel);
    assert.match(src, /for \(const id of deletedByFetch\) keep\.delete\(id\);/, rel);
  }
});

test('verify-upstream remains fail-closed for real extra upstream files', () => {
  const src = read('tools/sync/verify-upstream.mjs');
  assert.match(src, /extra upstream file: \$\{rel\}/);
  assert.match(src, /if \(report\.totals\.errors\) \{\n\s+console\.error\(`upstream verification failed/);
  assert.match(src, /process\.exitCode = 1;\n\s*\} else \{/);
});

test('hub fetch-upstream deletes the upstream copy of a dropped page', () => {
  const src = read('tools/sync/fetch-upstream.mjs');
  // `prune-orphans` only cleans `docs/`; `upstream:verify` walks the upstream
  // tree, so the dropped page must leave this tree too or it stays "extra".
  assert.match(src, /dropped \$\{rel\}: the official site no longer serves/);
  assert.match(src, /if \(!CHECK\) \{\n\s+fs\.rmSync\(source, \{force: true\}\);/);
});

test('corrections/local-pages wins over a stale upstream copy (no conflict failure)', () => {
  for (const rel of ['tools/sync/fetch-upstream.mjs', 'templates/locale-repo/tools/sync/fetch-upstream.mjs']) {
    const src = read(rel);
    assert.doesNotMatch(src, /local source conflict/, rel);
    assert.match(src, /raw = fs\.readFileSync\(target\);/, rel);
    assert.match(src, /fs\.writeFileSync\(source, raw\);/, rel);
    assert.match(src, /const hash = sha256\(raw\);/, rel);
  }
});

test('verify-upstream knows about local manifest pages', () => {
  for (const rel of ['tools/sync/verify-upstream.mjs', 'templates/locale-repo/tools/sync/verify-upstream.mjs']) {
    const src = read(rel);
    assert.match(src, /const known = new Set\(\(manifest\.pages \|\| \[\]\)\.map\(\(page\) => page\.local_path\)\);/, rel);
    assert.doesNotMatch(src, /filter\(\(page\) => page\.origin === 'official'\)\.map\(\(page\) => page\.local_path\)/, rel);
  }
});

test('dropped pages leave the upstream tree too (docs/ alone is not enough)', () => {
  const src = read('tools/sync/fetch-upstream.mjs');
  assert.match(src, /fs\.rmSync\(path\.join\(REPO, plan\.upstreamDir, 'docs', rel\), \{force: true\}\);/);
});

test('a local override sharing an official route is recorded as duplicate_of', () => {
  for (const rel of ['tools/sync/fetch-upstream.mjs', 'templates/locale-repo/tools/sync/fetch-upstream.mjs']) {
    const src = read(rel);
    // The owner check collapses a directory index onto its flat twin, so the
    // canonical page is found whichever spelling (`x` / `x/index`) it uses.
    assert.match(src, /const canonicalRoute = localRoute\.endsWith\('\/index'\)/, rel);
    assert.match(src, /const routeTaken = pages\.some\(\(page\) => page\.route === localRoute \|\| page\.route === canonicalRoute\);/, rel);
    assert.match(src, /duplicate_of: routeTaken/, rel);
    assert.match(src, /\? canonicalRoute/, rel);
  }
});

test('verify-upstream accepts duplicate_of entries in either sort order', () => {
  for (const rel of ['tools/sync/verify-upstream.mjs', 'templates/locale-repo/tools/sync/verify-upstream.mjs']) {
    const src = read(rel);
    // A canonical page that sorts *after* its duplicate must not be reported:
    // the route is claimed, not contested.
    assert.match(src, /const claimedRoutes = new Set\(\);/, rel);
    assert.match(src, /if \(page\.duplicate_of\) \{\n\s+claimedRoutes\.add\(page\.route\);/, rel);
    assert.match(src, /\} else if \(seenRoutes\.has\(page\.route\) && !claimedRoutes\.has\(page\.route\)\) \{/, rel);
  }
});

// --- Behavioural fixtures -------------------------------------------------
// The assertions above only prove the source *contains* the guard. These run
// the real tool against a throw-away skeleton so the route rule is executed.

function writeFixture(root, pages) {
  fs.rmSync(root, {recursive: true, force: true});
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), {recursive: true});
    fs.writeFileSync(path.join(root, rel), text);
  };
  const crypto = require('node:crypto');
  const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
  write('config/upstream.yml', fs.readFileSync(path.join(root0, 'config/upstream.yml'), 'utf8'));
  write('data/manifests/current-version.json', JSON.stringify({version: '7.26'}));
  write('versions.json', '[]');
  write('tools/sync/verify-upstream.mjs', fs.readFileSync(path.join(root0, 'tools/sync/verify-upstream.mjs'), 'utf8'));
  for (const rel of ['tools/sync/lib/versions.mjs', 'tools/sync/lib/upstream.mjs']) {
    write(rel, fs.readFileSync(path.join(root0, rel), 'utf8'));
  }
  // `verify-upstream` uses only `walkMarkdown` from paths.mjs; the real module
  // pulls in locales.json and site-config, which this fixture does not need.
  write('tools/translate/lib/paths.mjs', [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "export const REPO = path.resolve(new URL('../../..', import.meta.url).pathname);",
    'export function walkMarkdown(dir, out = []) {',
    '  if (!fs.existsSync(dir)) return out;',
    '  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {',
    '    const full = path.join(dir, entry.name);',
    '    if (entry.isDirectory()) walkMarkdown(full, out);',
    '    else if (/\\.mdx?$/i.test(entry.name)) out.push(full);',
    '  }',
    '  return out;',
    '}',
    '',
  ].join('\n'));
  const manifestPages = [];
  for (const page of pages) {
    const body = `# ${page.route}\n`;
    const bytes = Buffer.from(body);
    const entry = {
      route: page.route,
      origin: page.origin,
      local_path: page.local_path,
      sha256: sha256(bytes),
      bytes: bytes.length,
    };
    if (page.duplicate_of) entry.duplicate_of = page.duplicate_of;
    if (page.origin === 'official') {
      entry.source_url = `https://manual.mikrotik.com/docs/${page.route}.md`;
      entry.mapping = 'source-frontmatter';
      entry.frontmatter = {mirror: {source: entry.source_url}, official: {title: page.route}};
      write(path.join('upstream/7.26/docs', page.local_path), body);
    } else {
      entry.local_source = `corrections/local-pages/docs/${page.local_path}`;
      entry.source_url = null;
      entry.mapping = 'local-source';
      entry.frontmatter = {mirror: {}, official: {}};
      write(path.join('corrections/local-pages/docs', page.local_path), body);
    }
    manifestPages.push(entry);
  }
  manifestPages.sort((a, b) => (a.local_path < b.local_path ? -1 : 1));
  write('upstream/7.26/manifest.json', JSON.stringify({
    schema: 1,
    section: 'docs',
    version: '7.26',
    generated_at: new Date(0).toISOString(),
    totals: {official: 0, local: 0, pages: manifestPages.length},
    pages: manifestPages,
    deleted: [],
    failures: [],
  }, null, 2));
  // `lib/versions.mjs` imports `yaml`; resolve it from the real install.
  fs.symlinkSync(path.join(root0, 'node_modules'), path.join(root, 'node_modules'), 'dir');
  return root;
}

function runVerify(pages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-route-'));
  const fixture = writeFixture(path.join(dir, 'repo'), pages);
  const result = spawnSync(process.execPath, [path.join(fixture, 'tools/sync/verify-upstream.mjs')], {encoding: 'utf8'});
  fs.rmSync(dir, {recursive: true, force: true});
  return {code: result.status, out: `${result.stdout || ''}${result.stderr || ''}`};
}

test('behaviour: local flat page + official index on one route passes', () => {
  // The live failure: `user-guides.md` (mirror copy, sorted first) and
  // `user-guides/index.md` (official) both serve /docs/user-guides.
  const {code, out} = runVerify([
    {local_path: 'user-guides.md', route: 'user-guides', origin: 'local', duplicate_of: 'user-guides'},
    {local_path: 'user-guides/index.md', route: 'user-guides', origin: 'official'},
  ]);
  assert.doesNotMatch(out, /duplicate route/, out);
  assert.equal(code, 0, out);
});

test('behaviour: two canonical owners of one route still fail the gate', () => {
  const {code, out} = runVerify([
    {local_path: 'shared.md', route: 'shared', origin: 'official'},
    {local_path: 'shared/index.md', route: 'shared', origin: 'official'},
  ]);
  assert.match(out, /duplicate route: shared/, out);
  assert.equal(code, 1, out);
});

test('buildSourceMap discovers correction-only local pages (no byUrl fabrication)', async () => {
  const {buildSourceMap, localPagesDocsDir} = await import('../sync/lib/upstream.mjs');
  const map = buildSourceMap('7.24');
  assert.ok(map.files.includes('cli-reference/interface/bridge/msrp/index.md'));
  assert.ok(map.files.includes('cli-reference/interface/bridge/msrp/domain/index.md'));
  // Local-only correction pages must not fabricate byUrl collisions.
  const localRoot = localPagesDocsDir('7.24');
  const localOnly = new Set();
  if (fs.existsSync(localRoot)) {
    const {walkMarkdown} = await import('../translate/lib/paths.mjs');
    for (const file of walkMarkdown(localRoot)) {
      localOnly.add(path.relative(localRoot, file).split(path.sep).join('/'));
    }
  }
  for (const [, rels] of map.byUrl.entries()) {
    for (const rel of rels) {
      assert.ok(!localOnly.has(rel) || fs.existsSync(path.join(root0, 'versioned_docs/version-7.24', rel)),
        `local-only correction rel leaked into byUrl: ${rel}`);
    }
  }
});

test('prune-orphans preserves local correction pages but still prunes dropped official pages', () => {
  const src = read('tools/sync/prune-orphans.mjs');
  assert.match(src, /Mirror-owned local pages must survive pruning/);
  assert.match(src, /page\?\.origin !== 'local'/);
  assert.match(src, /corrections\/local-pages/);
  assert.match(src, /for \(const id of localKeep\) keep\.add\(id\);/);
  assert.match(src, /for \(const id of localKeep\) expected\.add\(id\);/);
  // deletedByFetch removal must remain (official-dropped pages with no local correction still pruned).
  assert.match(src, /for \(const rel of deletedByFetch\) expected\.delete\(idOf\(rel\)\);/);
});

test('fetch-upstream localOnly restores correction-only pages and keeps upstream copy', () => {
  const src = read('tools/sync/fetch-upstream.mjs');
  assert.match(src, /Correction-only page: discovered from corrections\/local-pages/);
  assert.match(src, /!sourceExists && !targetExists/);
  assert.match(src, /frontmatterGroups\(splitFrontMatter\(upstreamRaw\.toString\('utf8'\)\)\.data\)/);
  assert.match(src, /restored correction-only page from corrections\/local-pages/);
  assert.match(src, /writeBuffer\(path\.join\(base, 'docs', rel\), raw\);/);
});
