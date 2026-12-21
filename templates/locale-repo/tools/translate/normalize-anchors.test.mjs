/**
 * Unit tests for the overlay anchor repair pass.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/normalize-anchors.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {normalizeAnchorsInDocument} from './normalize-anchors.mjs';

test('a translated heading gets the English id and the front matter is kept', () => {
  const source = '---\ntitle: x\n---\n\n## First section\n\nBody.\n';
  const overlay = '---\ntitle: x\n---\n\n## 第一节\n\n正文。\n';
  const result = normalizeAnchorsInDocument(overlay, source);
  assert.match(result.text, /^---\ntitle: x\n---/);
  assert.match(result.text, /## 第一节 \{#first-section\}/);
  assert.equal(result.added, 1);
});

test('an already correct document is byte-identical', () => {
  const source = '## First\n';
  const overlay = '## 第一 {#first}\n';
  const result = normalizeAnchorsInDocument(overlay, source);
  assert.equal(result.text, overlay);
  assert.equal(result.added, 0);
  assert.equal(result.corrected, 0);
});
