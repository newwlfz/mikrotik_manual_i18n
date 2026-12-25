import test from 'node:test';
import assert from 'node:assert/strict';
import {translationExclusionFor} from './apply.mjs';

const hardware = {name: 'hardware', source: 'hardware'};

test('the Quick Guides landing page is translatable', () => {
  assert.equal(translationExclusionFor(hardware, 'quick-guides/quick-guides.md'), null);
});

test('quick-guide and safety child pages stay excluded', () => {
  for (const rel of [
    'quick-guides/quick-guide-cap-ax.md',
    'quick-guides/safety-regulatory-information-chateau.md',
  ]) {
    assert.equal(translationExclusionFor(hardware, rel)?.id, 'official-multilingual-quick-guides');
  }
});

test('the overlay segment rule still covers a pre-rebase child path', () => {
  assert.equal(
    translationExclusionFor(hardware, 'ethernet-routers/quick-guide-ccr2004-16g-2s-plus.md')?.id,
    'official-multilingual-quick-guides',
  );
});
