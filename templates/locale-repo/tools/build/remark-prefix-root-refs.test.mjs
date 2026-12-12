// Dead-link suppression in the root-reference remark plugin.
//
// An allowlisted dead reference (`config/dead-asset-refs.yml`) must be dropped
// from the rendered page with its label kept as plain text, so the deployed
// site has no dead links. A reference that is not allowlisted must never be
// dropped: the verifier is the gate for those, the build plugin only hides the
// known-dead ones.
//
// Run with: npm run test:remark-root-refs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import remarkPrefixRootRefs from './remark-prefix-root-refs.mjs';

const TODAY = '2026-12-12';

function allowlist(entries) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'remark-dead-links-')), 'dead-asset-refs.yml');
  fs.writeFileSync(
    file,
    entries.map((entry) => `- ref: ${entry.ref}\n  reason: test\n  until: '${entry.until}'\n`).join(''),
  );
  return file;
}

function tree() {
  return {
    type: 'root',
    children: [{
      type: 'paragraph',
      children: [
        {
          type: 'link',
          url: '/hardware/img/x.pdf',
          children: [{type: 'text', value: 'Download PDF'}],
        },
        {
          type: 'image',
          url: '/hardware/img/y.pdf',
          alt: 'Tray sticker set',
        },
        {
          type: 'link',
          url: '/hardware/img/other.pdf',
          children: [{type: 'text', value: 'Other PDF'}],
        },
      ],
    }],
  };
}

function run(mdast, options) {
  const logs = [];
  // `BASE_URL` keeps the plugin from reading `locales.json`: the template
  // scaffold has no registry file, and the rewrite under test is independent
  // of where the site is deployed.
  const previous = process.env.BASE_URL;
  process.env.BASE_URL = '/mikrotik_manual_i18n/';
  try {
    const plugin = remarkPrefixRootRefs({...options, log: (line) => logs.push(line)});
    plugin(mdast, {path: 'hardware/pages/router.md'});
  } finally {
    if (previous === undefined) delete process.env.BASE_URL;
    else process.env.BASE_URL = previous;
  }
  return {children: mdast.children[0].children, logs};
}

test('an allowlisted dead link becomes plain text (label kept)', () => {
  const file = allowlist([{ref: '/hardware/img/x.pdf', until: '2026-12-31'}]);
  const {children, logs} = run(tree(), {allowlistPath: file, today: TODAY});
  assert.deepEqual(children[0], {type: 'text', value: 'Download PDF'});
  assert.ok(logs.some((line) => line.startsWith('dropped_dead_link=/hardware/img/x.pdf ')), logs.join('\n'));
});

test('an allowlisted dead image becomes its alt text', () => {
  const file = allowlist([{ref: '/hardware/img/y.pdf', until: '2026-12-31'}]);
  const {children} = run(tree(), {allowlistPath: file, today: TODAY});
  assert.deepEqual(children[1], {type: 'text', value: 'Tray sticker set'});
});

test('a non-allowlisted reference is never dropped', () => {
  const file = allowlist([{ref: '/hardware/img/x.pdf', until: '2026-12-31'}]);
  const {children} = run(tree(), {allowlistPath: file, today: TODAY});
  assert.equal(children[2].type, 'link');
  assert.match(children[2].url, /\/hardware\/img\/other\.pdf$/);
});

test('an expired allowlist entry is not dropped', () => {
  const file = allowlist([{ref: '/hardware/img/x.pdf', until: '2026-12-11'}]);
  const {children, logs} = run(tree(), {allowlistPath: file, today: TODAY});
  assert.equal(children[0].type, 'link');
  assert.equal(logs.length, 0);
});

test('no allowlist means no drop', () => {
  const {children, logs} = run(tree(), {allowlistPath: path.join(os.tmpdir(), 'does-not-exist.yml'), today: TODAY});
  assert.equal(children[0].type, 'link');
  assert.equal(logs.length, 0);
});
