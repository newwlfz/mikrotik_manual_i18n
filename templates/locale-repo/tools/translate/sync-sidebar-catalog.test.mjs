/**
 * Unit tests for the sidebar catalogue policy pass.
 *
 * The live bug: `sidebar.docs.category.containers` was `Container` in
 * `current.json` and in every version catalogue while
 * `config/sidebar-labels.yml` says 容器. CI never regenerated the catalogue, and
 * `translate:ui` only fills English messages it can see, so the policy value
 * never reached the file.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  categorySlug,
  keepEnglishPrefixes,
  policyCategories,
  syncCatalog,
} from './sync-sidebar-catalog.mjs';

const POLICY = {
  docs: {
    categories: {
      containers: '容器',
      'containers/apps': '应用',
      'cli-reference': 'CLI 参考',
    },
    keep_english: ['cli-reference/'],
  },
  hardware: {
    categories: {
      'Quick Guides': '快速指南',
      RouterBOARD: 'RouterBOARD',
    },
  },
  locales: {
    'zh-Hant': {
      docs: {categories: {containers: '容器（繁體）'}},
    },
  },
};

const CATALOGUE = {
  'version.label': {message: 'Next', description: 'the next version'},
  'sidebar.docs.category.containers': {message: 'Container', description: 'category Containers'},
  'sidebar.docs.category.containers/apps': {message: '应用', description: 'category Apps'},
  'sidebar.docs.category.cli-reference/container': {
    message: 'container',
    description: 'CLI menu',
  },
  'sidebar.docs.category.unmapped': {message: 'Unmapped', description: 'no policy'},
  'sidebar.docs.doc.containers/veth': {message: 'VETH', description: 'a doc item'},
};

test('a mapped category is rewritten, nothing else changes', () => {
  const {catalogue, changes} = syncCatalog(CATALOGUE, {
    policy: POLICY,
    locale: 'zh-Hans',
    section: 'docs',
  });
  assert.deepEqual(changes, [
    {key: 'sidebar.docs.category.containers', from: 'Container', to: '容器'},
  ]);
  assert.equal(catalogue['sidebar.docs.category.containers'].message, '容器');
  // Already correct, unmapped, keep-English and non-category entries are untouched.
  assert.equal(catalogue['sidebar.docs.category.containers/apps'].message, '应用');
  assert.equal(catalogue['sidebar.docs.category.cli-reference/container'].message, 'container');
  assert.equal(catalogue['sidebar.docs.category.unmapped'].message, 'Unmapped');
  assert.equal(catalogue['version.label'].message, 'Next');
  assert.equal(catalogue['sidebar.docs.doc.containers/veth'].message, 'VETH');
});

test('a second run is a no-op', () => {
  const first = syncCatalog(CATALOGUE, {policy: POLICY, locale: 'zh-Hans', section: 'docs'});
  const second = syncCatalog(first.catalogue, {
    policy: POLICY,
    locale: 'zh-Hans',
    section: 'docs',
  });
  assert.deepEqual(second.changes, []);
});

test('zh-Hant uses its own map and never the Simplified fallback', () => {
  assert.equal(policyCategories(POLICY, 'docs', 'zh-Hant').containers, '容器（繁體）');
  const hant = syncCatalog(CATALOGUE, {policy: POLICY, locale: 'zh-Hant', section: 'docs'});
  assert.equal(hant.catalogue['sidebar.docs.category.containers'].message, '容器（繁體）');
  // No zh-Hant map for an unmapped locale policy section: no change, no fallback.
  assert.deepEqual(policyCategories(POLICY, 'hardware', 'zh-Hant'), {});
});

test('hardware categories are matched by their slug', () => {
  const {changes} = syncCatalog(
    {
      'sidebar.hardware.category.quick-guides': {message: 'Quick Guides'},
      'sidebar.hardware.category.routerboard': {message: 'RouterBOARD'},
    },
    {policy: POLICY, locale: 'zh-Hans', section: 'hardware'},
  );
  assert.deepEqual(changes, [
    {key: 'sidebar.hardware.category.quick-guides', from: 'Quick Guides', to: '快速指南'},
  ]);
  assert.equal(categorySlug('60 GHz products'), '60-ghz-products');
});

test('keep-English prefixes come from the policy', () => {
  assert.deepEqual(keepEnglishPrefixes(POLICY, 'docs', 'zh-Hans'), ['cli-reference/']);
  assert.deepEqual(keepEnglishPrefixes(POLICY, 'hardware', 'zh-Hans'), []);
});
