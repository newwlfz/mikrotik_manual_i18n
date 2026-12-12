import test from 'node:test';
import assert from 'node:assert/strict';

import {isEnglishProse, paginationLabelVerdict} from './lib/nav-labels.mjs';

test('English prose is distinguished from a localized title', () => {
  assert.equal(isEnglishProse('Certificates'), true);
  assert.equal(isEnglishProse('WinBox v3 (Legacy)'), true);
  assert.equal(isEnglishProse('证书'), false);
  assert.equal(isEnglishProse('scrub-cancel'), false);
  assert.equal(isEnglishProse('802.11'), false);
});

test('regression: a translated page with an English pagination label is detected', () => {
  assert.equal(
    paginationLabelVerdict({label: 'Certificates', targetTitleLocalized: true}),
    'english-label',
  );
  assert.equal(
    paginationLabelVerdict({label: 'Hotspot customisation', targetTitleLocalized: true}),
    'english-label',
  );
});

test('an English target title is reported as untranslated, not as a bad label', () => {
  assert.equal(
    paginationLabelVerdict({label: 'Console inspect', targetTitleLocalized: false}),
    'untranslated-target',
  );
});

test('policy-kept proper nouns are not failures', () => {
  assert.equal(
    paginationLabelVerdict({label: 'WinBox v3', targetTitleLocalized: true, policyKept: true}),
    'localized',
  );
  assert.equal(
    paginationLabelVerdict({label: '证书', targetTitleLocalized: true}),
    'localized',
  );
});
