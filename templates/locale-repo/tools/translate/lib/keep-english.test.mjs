import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';

import {titleIsPolicyEnglish} from './keep-english.mjs';
import {isDeliberatelyEnglish} from './units.mjs';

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

test('identifier-only lists are policy English, prose is not', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const config = YAML.parse(
    fs.readFileSync(path.join(here, '../../../config/english-only-blocks.yml'), 'utf8'),
  );
  const englishOnly = config.prefixes;
  // A list of RouterOS property names and a list of MIB names are notation:
  // the model has nothing to translate and must not be retried forever.
  assert.equal(
    isDeliberatelyEnglish('- dst-mac-address - mac-protocol - src-mac-address', {englishOnly}),
    true,
  );
  assert.equal(isDeliberatelyEnglish('MIKROTIK-MIB MIB-2 HOST-RESOURCES-MIB IF-MIB', {englishOnly}), true);
  // A real English paragraph is not skipped by the same policy.
  assert.equal(isDeliberatelyEnglish('Enable the interface and add the address.', {englishOnly}), false);
});
