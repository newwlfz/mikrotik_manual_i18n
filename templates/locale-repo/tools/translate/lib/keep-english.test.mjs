import test from 'node:test';
import assert from 'node:assert/strict';

import {titleIsPolicyEnglish} from './keep-english.mjs';

test('English prose titles are not policy English', () => {
  assert.equal(titleIsPolicyEnglish('Detect Internet', {section: 'docs'}), false);
  assert.equal(titleIsPolicyEnglish('Console inspect', {section: 'docs'}), false);
  assert.equal(titleIsPolicyEnglish('CLI Reference Version Comparison', {section: 'docs'}), false);
});

test('proper nouns and technical designations stay policy English', () => {
  assert.equal(titleIsPolicyEnglish('MACsec', {section: 'docs'}), true);
  assert.equal(titleIsPolicyEnglish('WinBox v3 (Legacy)', {section: 'docs'}), true);
  assert.equal(titleIsPolicyEnglish('VLAN', {section: 'docs'}), true);
});

test('a comma-separated product designation stays English', () => {
  assert.equal(titleIsPolicyEnglish('Cloud Hosted Router, CHR', {section: 'docs-7.25'}), true);
});

test('the hardware section is a model catalogue', () => {
  // "LtAP mini" is a product name, not an English sentence: the hardware
  // normalizer owns it, so its keep-English lock stays authoritative.
  assert.equal(titleIsPolicyEnglish('LtAP mini', {section: 'hardware'}), true);
  assert.equal(titleIsPolicyEnglish('Detect Internet', {section: 'hardware'}), true);
});
