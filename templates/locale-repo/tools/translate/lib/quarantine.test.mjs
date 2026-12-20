/**
 * Quarantine ledger tests.
 *
 * The ledger is the only thing that lets a batch skip a block it has already
 * paid for several times, so the failure cases matter as much as the happy
 * path: a cooldown must expire, a success must clear, a model change must
 * reset, and a quarantined block must never look translated.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/quarantine.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_COOLDOWN_MS,
  blockHash,
  countQuarantined,
  entryKey,
  isQuarantined,
  llmFingerprint,
  loadQuarantine,
  quarantineSettings,
  recordFailure,
  recordSuccess,
  saveQuarantine,
} from './quarantine.mjs';

const FILE = 'docs/bridge.md';
const BLOCK = 'The bridge forwards packets between interfaces.';
const HOUR = 60 * 60 * 1000;

function tmpWorkDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'quarantine-test-'));
}

test('the third consecutive failure quarantines, the first two do not', () => {
  const data = loadQuarantine(tmpWorkDir(), {fingerprint: 'm@u', now: 0});
  const hash = blockHash(BLOCK);
  const at = {file: FILE, blockHash: hash, now: 0};
  assert.equal(recordFailure(data, {...at, now: 0}).added, false);
  assert.equal(isQuarantined(data, at), false);
  assert.equal(recordFailure(data, {...at, now: 1}).added, false);
  assert.equal(isQuarantined(data, at), false);
  const third = recordFailure(data, {...at, now: 2});
  assert.equal(third.added, true);
  assert.equal(third.entry.failures, 3);
  assert.equal(third.entry.until, 2 + DEFAULT_COOLDOWN_MS);
  assert.equal(isQuarantined(data, {...at, now: 2}), true);
});

test('after the cooldown it is retried; a new failure re-quarantines, a success clears', () => {
  const data = loadQuarantine(tmpWorkDir(), {fingerprint: 'm@u', now: 0});
  const hash = blockHash(BLOCK);
  const at = {file: FILE, blockHash: hash};
  for (let i = 0; i < 3; i += 1) recordFailure(data, {...at, now: i});
  const until = data.entries[entryKey(FILE, hash)].until;
  assert.equal(isQuarantined(data, {...at, now: until - 1}), true);
  assert.equal(isQuarantined(data, {...at, now: until}), false, 'cooldown expires at until');
  // Retried after the cooldown and failed again: another full cooldown.
  const again = recordFailure(data, {...at, now: until + 1});
  assert.equal(again.added, true);
  assert.equal(again.entry.failures, 4);
  assert.equal(again.entry.until, until + 1 + DEFAULT_COOLDOWN_MS);
  // A successful translation clears the entry.
  assert.equal(recordSuccess(data, at), true);
  assert.equal(isQuarantined(data, {...at, now: until + 2}), false);
  assert.equal(recordSuccess(data, at), false, 'nothing left to clear');
});

test('a model or endpoint change resets the ledger', () => {
  const dir = tmpWorkDir();
  const data = loadQuarantine(dir, {fingerprint: llmFingerprint({model: 'm1', baseUrl: 'https://a/'})});
  const hash = blockHash(BLOCK);
  for (let i = 0; i < 3; i += 1) recordFailure(data, {file: FILE, blockHash: hash, now: i});
  saveQuarantine(dir, data);
  // Same model: history survives a reload.
  const same = loadQuarantine(dir, {fingerprint: llmFingerprint({model: 'm1', baseUrl: 'https://a'})});
  assert.equal(Object.keys(same.entries).length, 1);
  // Different model or endpoint: entries are cleared.
  for (const config of [{model: 'm2', baseUrl: 'https://a'}, {model: 'm1', baseUrl: 'https://b'}]) {
    const reset = loadQuarantine(dir, {fingerprint: llmFingerprint(config)});
    assert.deepEqual(reset.entries, {});
    assert.equal(reset.fingerprint, llmFingerprint(config));
  }
});

test('the ledger survives a save/load round trip and a malformed file is empty', () => {
  const dir = tmpWorkDir();
  const data = loadQuarantine(dir, {fingerprint: 'm@u', now: 0});
  const hash = blockHash(BLOCK);
  for (let i = 0; i < 3; i += 1) recordFailure(data, {file: FILE, blockHash: hash, now: i});
  saveQuarantine(dir, data, {now: 10});
  const loaded = loadQuarantine(dir, {fingerprint: 'm@u', now: 20});
  assert.equal(countQuarantined(loaded, {now: 20}), 1);
  assert.equal(loaded.updated_at, new Date(10).toISOString());
  fs.writeFileSync(path.join(dir, 'quarantine.json'), '{not json');
  assert.deepEqual(loadQuarantine(dir, {fingerprint: 'm@u'}).entries, {});
});

test('the same English block has one identity across whitespace changes', () => {
  assert.equal(blockHash('a  b\n\nc'), blockHash('a b c'));
  assert.notEqual(blockHash('a b c'), blockHash('a b d'));
});

test('settings come from the env first, then config, then the defaults', () => {
  assert.deepEqual(quarantineSettings({env: {}, policy: {}}), {
    threshold: 3,
    cooldownMs: DEFAULT_COOLDOWN_MS,
  });
  assert.deepEqual(
    quarantineSettings({env: {}, policy: {quarantine: {after_failures: 2, cooldown_hours: 1}}}),
    {threshold: 2, cooldownMs: HOUR},
  );
  assert.deepEqual(
    quarantineSettings({
      env: {TRANSLATE_QUARANTINE_FAILURES: '5', TRANSLATE_QUARANTINE_COOLDOWN_HOURS: '0.5'},
      policy: {quarantine: {after_failures: 2, cooldown_hours: 1}},
    }),
    {threshold: 5, cooldownMs: HOUR / 2},
  );
});

test('a translate-toolchain change resets the ledger like a model change', () => {
  const dir = tmpWorkDir();
  const config = {model: 'm1', baseUrl: 'https://a'};
  // A ledger written by an older toolchain: the same model, older rules.
  const old = loadQuarantine(dir, {fingerprint: 'm1@https://a|tool:0', now: 0});
  const hash = blockHash(BLOCK);
  for (let i = 0; i < 3; i += 1) recordFailure(old, {file: FILE, blockHash: hash, now: i});
  saveQuarantine(dir, old);
  assert.equal(Object.keys(old.entries).length, 1);

  const reset = loadQuarantine(dir, {fingerprint: llmFingerprint(config)});
  assert.deepEqual(reset.entries, {});
  assert.equal(reset.fingerprint, llmFingerprint(config));
  // The fingerprint carries the toolchain version, not just model + endpoint.
  assert.match(llmFingerprint(config), /\|tool:\d+$/);
});
