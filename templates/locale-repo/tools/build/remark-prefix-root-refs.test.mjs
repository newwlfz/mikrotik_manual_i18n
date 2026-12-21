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

// Relative hardware attachments (`[x](./img/file.pdf)`).
//
// The hardware guides keep their PDFs in `static/hardware/img/`, but the
// upstream export writes the link relative to the page. A localized build has
// no `static/`, so the link must be normalized to the shared `/hardware/img/`
// prefix and then routed to ASSET_ORIGIN; the hub build needs the same
// normalization before its baseUrl prefix, otherwise the browser resolves the
// PDF against the page route.

function linkTree(url) {
  return {
    type: 'root',
    children: [{
      type: 'paragraph',
      children: [{type: 'link', url, children: [{type: 'text', value: 'Download PDF'}]}],
    }],
  };
}

function runEnv(mdast, env, filePath) {
  const previous = new Map();
  for (const [key, value] of Object.entries(env)) {
    previous.set(key, process.env[key]);
    process.env[key] = value;
  }
  try {
    const plugin = remarkPrefixRootRefs({
      allowlistPath: path.join(os.tmpdir(), 'does-not-exist.yml'),
      log: () => {},
    });
    plugin(mdast, {path: filePath});
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  return mdast.children[0].children[0];
}

const SHARED = {
  BASE_URL: '/mikrotik_manual_zh_hans/',
  ASSET_ORIGIN: 'https://newwlfz.github.io/mikrotik_manual_i18n',
};

test('a relative hardware attachment goes to ASSET_ORIGIN in a locale overlay', () => {
  const node = runEnv(
    linkTree('./img/rds-tray-sticker-set.pdf'),
    SHARED,
    'i18n/zh-Hans/docusaurus-plugin-content-docs-hardware/current/ethernet-routers/rose-data-server.md',
  );
  assert.equal(
    node.url,
    'https://newwlfz.github.io/mikrotik_manual_i18n/hardware/img/rds-tray-sticker-set.pdf',
  );
});

test('a relative hardware attachment gets the baseUrl prefix in the hub build', () => {
  const node = runEnv(
    linkTree('./img/intercell-monitoring.pdf'),
    {BASE_URL: '/mikrotik_manual_i18n/'},
    'hardware/lte-products/intercell.md',
  );
  assert.equal(node.url, '/mikrotik_manual_i18n/hardware/img/intercell-monitoring.pdf');
});

test('a relative attachment outside hardware content is left alone', () => {
  const node = runEnv(linkTree('./img/x.pdf'), SHARED, 'docs/containers.md');
  assert.equal(node.url, './img/x.pdf');
});

test('a relative image stays relative for transformImage', () => {
  const tree = {
    type: 'root',
    children: [{
      type: 'paragraph',
      children: [{type: 'image', url: './img/photo.webp', alt: 'photo'}],
    }],
  };
  const previous = {
    BASE_URL: process.env.BASE_URL,
    ASSET_ORIGIN: process.env.ASSET_ORIGIN,
  };
  Object.assign(process.env, SHARED);
  try {
    remarkPrefixRootRefs({allowlistPath: path.join(os.tmpdir(), 'does-not-exist.yml')})(
      tree,
      {path: 'hardware/lte-products/intercell.md'},
    );
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  assert.equal(tree.children[0].children[0].url, './img/photo.webp');
});

test('a path-only ASSET_ORIGIN renders the attachment as a no-base anchor', () => {
  const node = runEnv(
    linkTree('./img/intercell-cfg-import.pdf'),
    {BASE_URL: '/mikrotik_manual_zh_hans/', ASSET_ORIGIN: '/mikrotik_manual_i18n'},
    'i18n/zh-Hans/docusaurus-plugin-content-docs-hardware/current/lte-products/intercell.md',
  );
  assert.equal(node.type, 'mdxJsxTextElement');
  assert.equal(node.name, 'a');
  const href = node.attributes.find((attribute) => attribute.name === 'href');
  assert.equal(href.value, '/mikrotik_manual_i18n/hardware/img/intercell-cfg-import.pdf');
  const noBase = node.attributes.find((attribute) => attribute.name === 'autoAddBaseUrl');
  assert.ok(noBase, 'autoAddBaseUrl must be pinned to false');
});

test('a fragment on the attachment survives the rewrite', () => {
  const node = runEnv(
    linkTree('./img/intercell-monitoring.pdf#page=2'),
    SHARED,
    'hardware/lte-products/intercell.md',
  );
  assert.equal(
    node.url,
    'https://newwlfz.github.io/mikrotik_manual_i18n/hardware/img/intercell-monitoring.pdf#page=2',
  );
});
