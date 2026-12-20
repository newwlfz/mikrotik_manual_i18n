// Dead root-absolute static references.
//
// A page that links `/hardware/img/x.pdf` when `static/hardware/img/x.pdf` is
// gone is a deployed 404. The incident this pins: hardware pages linked 8 PDFs
// the upstream site no longer serves. The allowlist may cover a known-dead
// reference, but an expired entry must fail again.
//
// Run with: npm run test:dead-asset-refs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {checkDeadAssetRefs} from './dead-asset-refs.mjs';

const TODAY = '2026-12-12';

/** Fixture repository: versioned docs + hardware page + static subtrees. */
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-asset-refs-'));
  fs.mkdirSync(path.join(root, 'static/img'), {recursive: true});
  fs.mkdirSync(path.join(root, 'static/hardware/img'), {recursive: true});
  fs.mkdirSync(path.join(root, 'versioned_docs/version-7.25'), {recursive: true});
  fs.mkdirSync(path.join(root, 'hardware/pages'), {recursive: true});
  fs.writeFileSync(path.join(root, 'static/img/present.png'), 'png');
  fs.writeFileSync(
    path.join(root, 'versioned_docs/version-7.25/install.md'),
    [
      '# Install',
      '',
      '[Firmware example](/hardware/img/missing.pdf) and ![ok](/img/present.png)',
      '',
      'Inline `[ignored](/hardware/img/inline-code.pdf)` is not a link.',
      '',
      '```md',
      '[fenced](/hardware/img/fenced.pdf)',
      '```',
      '',
      '[external](https://example.test/cli/aws.html) is not a static reference.',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, 'hardware/pages/router.md'),
    '# Router\n\n![gone](/hardware/img/gone.png)\n\n<video src="/videos/setup.mp4" />\n',
  );
  return root;
}

function writeAllowlist(root, entries) {
  const file = path.join(root, 'config/dead-asset-refs.yml');
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(
    file,
    entries
      .map((entry) => `- ref: ${entry.ref}\n  reason: ${entry.reason || 'test'}\n  until: '${entry.until}'\n`)
      .join(''),
  );
  return file;
}

test('a missing static reference fails', () => {
  const root = fixture();
  const report = checkDeadAssetRefs({root, allowlistPath: path.join(root, 'config/dead-asset-refs.yml'), today: TODAY});
  assert.deepEqual(report.summary, {checked: 4, missing: 3, allowlisted: 0, failed: 3});
  assert.deepEqual(report.missing.map((item) => item.ref).sort(), [
    '/hardware/img/gone.png',
    '/hardware/img/missing.pdf',
    '/videos/setup.mp4',
  ]);
});

test('an allowlisted reference is reported, not failed', () => {
  const root = fixture();
  const allowlistPath = writeAllowlist(root, [
    {ref: '/hardware/img/missing.pdf', until: '2026-12-31'},
    {ref: '/hardware/img/gone.png', until: '2026-12-31'},
    {ref: '/videos/setup.mp4', until: '2026-12-31'},
  ]);
  const report = checkDeadAssetRefs({root, allowlistPath, today: TODAY});
  assert.deepEqual(report.summary, {checked: 4, missing: 3, allowlisted: 3, failed: 0});
  assert.ok(report.allowlisted.every((item) => item.allowlist.state === 'allowed'));
});

test('a new missing reference still fails beside an allowlisted one', () => {
  const root = fixture();
  const allowlistPath = writeAllowlist(root, [{ref: '/hardware/img/missing.pdf', until: '2026-12-31'}]);
  const report = checkDeadAssetRefs({root, allowlistPath, today: TODAY});
  assert.deepEqual(report.summary, {checked: 4, missing: 3, allowlisted: 1, failed: 2});
  assert.deepEqual(report.failed.map((item) => item.ref).sort(), ['/hardware/img/gone.png', '/videos/setup.mp4']);
});

test('an expired allowlist entry fails', () => {
  const root = fixture();
  const allowlistPath = writeAllowlist(root, [
    {ref: '/hardware/img/missing.pdf', until: '2026-12-11'},
    {ref: '/hardware/img/gone.png', until: '2026-12-31'},
    {ref: '/videos/setup.mp4', until: '2026-12-31'},
  ]);
  const report = checkDeadAssetRefs({root, allowlistPath, today: TODAY});
  assert.equal(report.summary.allowlisted, 2);
  assert.equal(report.summary.failed, 1);
  assert.equal(report.failed[0].ref, '/hardware/img/missing.pdf');
  assert.equal(report.failed[0].failure, 'allowlist-expired');
});

test('the expiry day itself is still allowed (until is inclusive)', () => {
  const root = fixture();
  const allowlistPath = writeAllowlist(root, [
    {ref: '/hardware/img/missing.pdf', until: TODAY},
    {ref: '/hardware/img/gone.png', until: TODAY},
    {ref: '/videos/setup.mp4', until: TODAY},
  ]);
  const report = checkDeadAssetRefs({root, allowlistPath, today: TODAY});
  assert.equal(report.summary.failed, 0);
});

test('an existing file is never missing', () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, 'static/hardware/img/missing.pdf'), 'pdf');
  fs.writeFileSync(path.join(root, 'static/hardware/img/gone.png'), 'png');
  fs.mkdirSync(path.join(root, 'static/videos'), {recursive: true});
  fs.writeFileSync(path.join(root, 'static/videos/setup.mp4'), 'mp4');
  const report = checkDeadAssetRefs({root, allowlistPath: path.join(root, 'config/dead-asset-refs.yml'), today: TODAY});
  assert.deepEqual(report.summary, {checked: 4, missing: 0, allowlisted: 0, failed: 0});
});

test('a malformed allowlist is an error, not silently ignored', () => {
  const root = fixture();
  const allowlistPath = writeAllowlist(root, [{ref: '/hardware/img/missing.pdf', until: '2026-12-31'}]);
  fs.writeFileSync(allowlistPath, '- ref: /hardware/img/missing.pdf\n  reason: no until\n');
  assert.throws(() => checkDeadAssetRefs({root, allowlistPath, today: TODAY}), /until must be YYYY-MM-DD/);
});

test('a relative link to an allowlisted dead asset is dropped like the root-absolute form', async () => {
  const {dropAllowlistedDeadLinks} = await import('../lib/dead-asset-refs.mjs');
  const entries = [{ref: '/hardware/img/x.pdf', reason: 'gone', until: '2026-12-31'}];
  const link = (url, text) => ({type: 'link', url, children: [{type: 'text', value: text}]});
  const tree = {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [
          link('./img/x.pdf', 'PDF'),
          {type: 'text', value: ' '},
          link('/mikrotik_manual_zh_hans/hardware/img/x.pdf', 'PDF2'),
          {type: 'text', value: ' '},
          link('./img/present.pdf', 'OK'),
        ],
      },
    ],
  };
  const dropped = dropAllowlistedDeadLinks(tree, {entries, file: 'hardware/x.md', staticDir: null, today: TODAY, log: () => {}});
  assert.deepEqual(dropped.map((item) => item.ref), ['./img/x.pdf', '/mikrotik_manual_zh_hans/hardware/img/x.pdf']);
  const children = tree.children[0].children;
  assert.equal(children[0].type, 'text');
  assert.equal(children[0].value, 'PDF');
  assert.equal(children[2].type, 'text');
  assert.equal(children[2].value, 'PDF2');
  // A relative link that is not allowlisted stays a link.
  assert.equal(children[4].type, 'link');
});
