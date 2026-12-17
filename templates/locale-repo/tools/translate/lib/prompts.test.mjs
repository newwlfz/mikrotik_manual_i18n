/**
 * Unit tests for the retry prompts.
 *
 * The meta-reply retry is the one the batch kept reproducing: the model asked
 * for the text again instead of translating, and a generic "retry" returned the
 * same answer. The prompt now names the reason, the identifiers the answer
 * dropped, and explicitly forbids asking for the input a second time.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/prompts.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {assessmentRetryPrompt, paragraphRetryPrompt} from './prompts.mjs';

test('a meta-reply retry names the dropped identifiers and forbids asking again', () => {
  const block = 'The image below shows the location of the Reset Jumper on older RouterBOARDs like RB133C:';
  const prompt = assessmentRetryPrompt('zh-Hans', block, 'meta_reply', {
    missing_identifiers: ['RouterBOARDs'],
  });
  assert.match(prompt, /meta reply/);
  assert.match(prompt, /do not ask for it again/);
  assert.match(prompt, /RouterBOARDs/);
  // The block is appended verbatim: the model gets the complete input.
  assert.ok(prompt.includes(block));
  assert.match(prompt, /Output only the translated block/);
});

test('a retry for another reason does not claim a meta reply', () => {
  const prompt = assessmentRetryPrompt('zh-Hans', 'Some block.', 'structure');
  assert.match(prompt, /code spans/);
  assert.doesNotMatch(prompt, /meta reply/);
});

test('the paragraph retry keeps the product-name and anchor rules', () => {
  const prompt = paragraphRetryPrompt('zh-Hans', 'Use `ether1` on the WAN port.');
  assert.match(prompt, /Output only the translation/);
  assert.match(prompt, /ether1/);
  assert.match(prompt, /never translate/i);
});
