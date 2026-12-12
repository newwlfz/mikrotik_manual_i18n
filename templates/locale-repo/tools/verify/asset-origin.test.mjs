// Shared-asset-origin regression tests for a localized build.
//
// A locale repository ships no `static/`: an image, a PDF attachment and a
// versioned document must all point at the hub's asset origin, path included.
// The incident this pins: `ASSET_ORIGIN` was rendered as `https://host`
// (origin only), so every `/img/…` and `/assets/files/…` URL 404ed.
//
// Run with: npm run test:asset-origin

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  checkAssetOriginPath,
  extractStaticAssetUrls,
  sharedAssetViolations,
} from './lib/asset-origin.mjs';
import {resolveTokens} from '../content/render-locale-tree.mjs';

const SITE_ORIGIN = 'https://newwlfz.github.io';
const ASSET_ORIGIN = 'https://newwlfz.github.io/mikrotik_manual_i18n';

const HUB_ENTRY = {
  label: 'English',
  repo: 'newwlfz/mikrotik_manual_i18n',
  baseUrl: '/mikrotik_manual_i18n/',
  site: 'https://newwlfz.github.io/mikrotik_manual_i18n/',
};
const ZH_ENTRY = {
  label: '简体中文',
  repo: 'newwlfz/mikrotik_manual_zh_hans',
  baseUrl: '/mikrotik_manual_zh_hans/',
  site: 'https://newwlfz.github.io/mikrotik_manual_zh_hans/',
};

// One fixture page with an image, a PDF link and a versioned docs URL.
const FIXTURE = `<!doctype html>
<html><head><link rel="icon" href="${ASSET_ORIGIN}/img/favicon.svg"></head>
<body>
<article class="versioned-doc">
  <img src="${ASSET_ORIGIN}/img/34b0a3ea7ac8712d.webp" alt="APA-1">
  <a href="${ASSET_ORIGIN}/assets/files/apa-1-46b4045123399ec6545e14f1fd6ce9a0.pdf">PDF file</a>
</article>
</body></html>`;

test('resolveTokens renders the hub base address, not just its origin', () => {
  const tokens = resolveTokens({locale: 'zh-Hans', entry: ZH_ENTRY, hubEntry: HUB_ENTRY});
  assert.equal(tokens.SITE_ORIGIN, SITE_ORIGIN);
  assert.equal(tokens.HUB_BASE_URL, '/mikrotik_manual_i18n/');
  assert.equal(tokens.ASSET_ORIGIN, ASSET_ORIGIN);
  // The regression: `new URL(hub.site).origin` dropped the deployment path.
  assert.notEqual(tokens.ASSET_ORIGIN, SITE_ORIGIN);
});

test('ASSET_ORIGIN path must equal the hub base path (a CDN host is allowed)', () => {
  assert.equal(checkAssetOriginPath(ASSET_ORIGIN).ok, true);
  assert.equal(checkAssetOriginPath(`${SITE_ORIGIN}/mikrotik_manual_i18n`).ok, true);
  // Same path on another host: a future CDN still passes.
  assert.equal(checkAssetOriginPath('https://cdn.example.test/mikrotik_manual_i18n').ok, true);

  const originOnly = checkAssetOriginPath(SITE_ORIGIN);
  assert.equal(originOnly.ok, false);
  assert.equal(originOnly.actualPath, '/');
  assert.equal(originOnly.expectedPath, '/mikrotik_manual_i18n');

  const wrongPath = checkAssetOriginPath(`${SITE_ORIGIN}/mikrotik_manual_zh_hans`);
  assert.equal(wrongPath.ok, false);
  assert.equal(wrongPath.actualPath, '/mikrotik_manual_zh_hans');
});

test('fixture page: image, PDF link and versioned doc under ASSET_ORIGIN pass', () => {
  const urls = extractStaticAssetUrls(FIXTURE);
  assert.ok(urls.some((url) => url.endsWith('/img/34b0a3ea7ac8712d.webp')), urls.join('\n'));
  assert.ok(urls.some((url) => url.endsWith('.pdf')), urls.join('\n'));

  assert.deepEqual(
    sharedAssetViolations({
      content: FIXTURE,
      source: 'versioned_docs/version-7.25/hardware/apa-1/index.html',
      assetOrigin: ASSET_ORIGIN,
      siteOrigin: SITE_ORIGIN,
    }),
    [],
  );
});

test('origin-only ASSET_ORIGIN is caught by the path check (the incident)', () => {
  // Absolute URLs that merely share the origin still start with the configured
  // origin-only value, so the URL scan alone cannot see this mistake; the
  // path comparison against locales.json is the gate that does.
  const originOnly = checkAssetOriginPath(SITE_ORIGIN);
  assert.equal(originOnly.ok, false);
  assert.equal(originOnly.expectedPath, '/mikrotik_manual_i18n');

  // A root-absolute static path is still rejected: with an absolute
  // ASSET_ORIGIN it would resolve against the locale site, which ships no
  // static/.
  const violations = sharedAssetViolations({
    content: '<img src="/img/a.webp"><a href="/assets/files/x.pdf">PDF</a>',
    source: 'versioned_docs/version-7.25/hardware/apa-1/index.html',
    assetOrigin: SITE_ORIGIN,
    siteOrigin: SITE_ORIGIN,
  });
  assert.equal(violations.length, 2, JSON.stringify(violations, null, 2));
  for (const item of violations) assert.match(item.reason, /no static/);
});

test('a locale-local static path is rejected: the locale repo ships no static/', () => {
  const page = '<img src="/mikrotik_manual_zh_hans/img/a.webp"><a href="/assets/files/x.pdf">PDF</a>';
  const violations = sharedAssetViolations({
    content: page,
    source: 'hardware/apa-1/index.html',
    assetOrigin: ASSET_ORIGIN,
    siteOrigin: SITE_ORIGIN,
  });
  assert.equal(violations.length, 2, JSON.stringify(violations, null, 2));
  assert.match(violations[0].reason, /no static/);
});

test('path-only ASSET_ORIGIN accepts the hub prefix and rejects the locale prefix', () => {
  const good = '<img src="/mikrotik_manual_i18n/img/a.webp">';
  const bad = '<img src="/mikrotik_manual_zh_hans/img/a.webp">';
  const options = {assetOrigin: '/mikrotik_manual_i18n', siteOrigin: SITE_ORIGIN};
  assert.deepEqual(sharedAssetViolations({content: good, source: 'x.html', ...options}), []);
  assert.equal(sharedAssetViolations({content: bad, source: 'x.html', ...options}).length, 1);
});

test('an unrelated external site is not treated as an asset reference', () => {
  const page = '<a href="https://mikrotik.com/img/logo.png">vendor</a>';
  assert.deepEqual(
    sharedAssetViolations({
      content: page,
      source: 'docs/x/index.html',
      assetOrigin: ASSET_ORIGIN,
      siteOrigin: SITE_ORIGIN,
    }),
    [],
  );
});
