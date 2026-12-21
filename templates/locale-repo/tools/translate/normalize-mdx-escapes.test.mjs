/**
 * Unit tests for the escaped-closing-tag repair.
 *
 * The observed build failure: a table cell written as `<kbd>F1\</kbd\>` kept
 * `<kbd>` open (the escaped close is text to MDX) and the whole site failed to
 * compile. These tests pin that a real element is closed while a genuine
 * placeholder escape is left alone.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/normalize-mdx-escapes.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {unescapeClosingTags} from './normalize-mdx-escapes.mjs';

test('an escaped closing tag of an open element is restored', () => {
  const result = unescapeClosingTags('| <kbd>F1\\</kbd\\> | help |\n');
  assert.equal(result.text, '| <kbd>F1</kbd> | help |\n');
  assert.equal(result.replacements, 1);
});

test('an escaped placeholder without an open element is left alone', () => {
  const text = 'Station has lost connection because of \\<REASON\\>.\n';
  assert.equal(unescapeClosingTags(text).text, text);
});

test('a lone backslash before a close is content, not an escape', () => {
  // `<kbd>\</kbd>`: the backslash escapes the closing tag in MDX, so the
  // element stays open. The rendered text is one backslash, written `\\`.
  const result = unescapeClosingTags('| <kbd>Control</kbd>+<kbd>\\</kbd> | split |\n');
  assert.equal(result.text, '| <kbd>Control</kbd>+<kbd>\\\\</kbd> | split |\n');
  assert.equal(result.replacements, 1);
});

test('an opening tag on an earlier line still closes', () => {
  const result = unescapeClosingTags('<kbd>\nF1\\</kbd\\>\n');
  assert.equal(result.text, '<kbd>\nF1</kbd>\n');
});

test('fenced code is not touched', () => {
  const text = '```md\n<kbd>F1\\</kbd\\>\n```\n';
  assert.equal(unescapeClosingTags(text).text, text);
});

test('a surplus closing tag is dropped', () => {
  const result = unescapeClosingTags('<kbd>F1</kbd></kbd></kbd>\n');
  assert.equal(result.text, '<kbd>F1</kbd>\n');
  assert.equal(result.removed, 2);
});

test('the pass is idempotent', () => {
  const once = unescapeClosingTags('<kbd>F1\\</kbd\\>\n');
  const twice = unescapeClosingTags(once.text);
  assert.equal(twice.replacements, 0);
  assert.equal(twice.text, once.text);
});
