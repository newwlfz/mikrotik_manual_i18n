/**
 * Regression test for the conditional missing-overlay assertion in `verify`.
 *
 * `verify` used to report every source page without an overlay as missing, so
 * pages the planner deliberately leaves English (locked blocks, English-only
 * prefixes, CLI identifier pages) were permanent structural debt. The fix asks
 * the planner's own question first. Both directions matter:
 *
 *   - a page that genuinely needs translation MUST still count as missing,
 *     otherwise a real page could silently lose its overlay requirement;
 *   - a deliberately-English page must NOT count, otherwise the counter can
 *     never reach zero and no batch can clear the gate.
 *
 *   node --test tools/translate/lib/verify-missing-overlay.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {missingOverlayNeedsWork} from './verify.mjs';
import {normalize} from './blocks.mjs';

/**
 * A sidebar label that is already locked, so the label probe never needs the
 * version manifest (absent in the template checkout). Each test only varies the
 * dimension it asserts on.
 */
const FM = 'sidebar_label: Routing';

function emptyLocks() {
  const locks = {blocks: new Set(), titles: new Set(), labels: new Set()};
  locks.labels.add(normalize('Routing'));
  return locks;
}

/** The planner inputs `verify` builds lazily; tests supply them directly. */
function policy({locks = emptyLocks(), patch = null, tm = null} = {}) {
  return {locks: () => locks, tm: () => tm, patch: () => patch};
}

const section = {name: 'docs'};
const needsWork = (rel, fm, body, {locale = 'zh-Hans', englishOnly = [], policy: p = policy()} = {}) =>
  missingOverlayNeedsWork(section, rel, fm, body, {locale, englishOnly, policy: p});

const PROSE =
  'This paragraph explains how the router forwards packets between the interfaces.\n';

test('a genuinely untranslated page still counts as missing', () => {
  assert.equal(needsWork('routing/forwarding.md', FM, PROSE), true);
});

test('a keep-English locked page does not count as missing', () => {
  const locks = emptyLocks();
  locks.blocks.add(normalize(PROSE));
  assert.equal(needsWork('routing/forwarding.md', FM, PROSE, {policy: policy({locks})}), false);
});

test('an English-only prefix page does not count as missing', () => {
  assert.equal(
    needsWork('routing/forwarding.md', FM, 'RouterOS keeps this line English by policy.\n', {
      englishOnly: ['RouterOS'],
    }),
    false,
  );
});

test('a code-only page does not count as missing', () => {
  assert.equal(needsWork('routing/forwarding.md', FM, '```\n/ip address print\n```\n'), false);
});

test('one locked block does not hide another untranslated block', () => {
  const locks = emptyLocks();
  locks.blocks.add(normalize('Keep this technical note English.'));
  const body = `Keep this technical note English.\n\n${PROSE}`;
  assert.equal(needsWork('routing/forwarding.md', FM, body, {policy: policy({locks})}), true);
});

test('an English title is still work even when the body is deliberately English', () => {
  const locks = emptyLocks();
  locks.blocks.add(normalize(PROSE));
  assert.equal(
    needsWork('routing/forwarding.md', `${FM}\ntitle: Getting started`, PROSE, {
      policy: policy({locks}),
    }),
    true,
  );
});

test('a CLI reference page of identifiers does not count as missing', () => {
  assert.equal(
    needsWork('cli-reference/ip/address/print.md', `${FM}\ntitle: ip address print`, '```bash\n/ip address print\n```\n'),
    false,
  );
});
