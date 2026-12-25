import test from 'node:test';
import assert from 'node:assert/strict';
import {rewriteQuickGuidesLanding} from './fetch-hardware.mjs';

test('Quick Guides landing uses the locale-aware card list', () => {
  const body = 'One-page quick guides.\n\n<DocCardList />\n';
  assert.equal(
    rewriteQuickGuidesLanding('quick-guides', body),
    'One-page quick guides.\n\n<QuickGuideCardList />\n',
  );
});

test('child guide/safety pages keep their body', () => {
  const body = 'Guide body.\n\n<DocCardList />\n';
  for (const slug of ['quick-guide-cap-ax', 'safety-regulatory-information-chateau']) {
    assert.equal(rewriteQuickGuidesLanding(slug, body), body);
  }
});

test('a landing page without the component is unchanged', () => {
  const body = 'One-page quick guides.\n';
  assert.equal(rewriteQuickGuidesLanding('quick-guides', body), body);
});
