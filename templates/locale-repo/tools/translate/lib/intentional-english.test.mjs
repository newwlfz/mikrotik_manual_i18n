/**
 * Unit tests for the deliberate-English audit ledger.
 *
 * The reported bug was that a policy skip left no trace: the planner skipped a
 * prose table classified as a parameter table, `run.json` said nothing and
 * `verify` printed one aggregate number. The ledger records `{file, hash, rule}`
 * per skipped block, deduped, and `verify` fails closed on an entry that cannot
 * name its rule.
 *
 * Run from the hub root:
 *   node --test templates/locale-repo/tools/translate/lib/intentional-english.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  UNIDENTIFIED_RULE,
  emptyIntentionalLedger,
  intentionalBlockHash,
  intentionalSummary,
  readIntentionalLedger,
  recordIntentional,
  saveIntentionalLedger,
  validateIntentionalLedger,
} from './intentional-english.mjs';

const AT = '2026-12-20T00:00:00.000Z';
const LATER = '2026-12-21T00:00:00.000Z';

test('recording is deduped by file and normalized block hash', () => {
  const ledger = emptyIntentionalLedger();
  assert.equal(recordIntentional(ledger, {file: 'docs/a.md', block: '| x | y |', rule: 'parameter-table', at: AT}), 'added');
  // Whitespace is presentation: the same block records nothing new.
  assert.equal(recordIntentional(ledger, {file: 'docs/a.md', block: '|  x  |  y |', rule: 'parameter-table', at: LATER}), 'unchanged');
  assert.equal(ledger.size, 1);
  // The same text on another page is a separate entry.
  assert.equal(recordIntentional(ledger, {file: 'docs/b.md', block: '| x | y |', rule: 'parameter-table', at: AT}), 'added');
  assert.equal(ledger.size, 2);
  assert.equal(intentionalBlockHash('| x | y |'), intentionalBlockHash('|  x  |  y |'));
});

test('first_seen is written once; updated changes only when the rule changes', () => {
  const ledger = emptyIntentionalLedger();
  recordIntentional(ledger, {file: 'docs/a.md', block: 'MIKROTIK-MIB', rule: 'prefix', at: AT});
  const entry = [...ledger.values()][0];
  assert.equal(entry.first_seen, AT);
  assert.equal(entry.updated, AT);
  // Same rule later: no timestamp churn (the committed file stays diff-stable).
  recordIntentional(ledger, {file: 'docs/a.md', block: 'MIKROTIK-MIB', rule: 'prefix', at: LATER});
  assert.equal(entry.updated, AT);
  // A different rule for the same block is a real change and is recorded.
  recordIntentional(ledger, {file: 'docs/a.md', block: 'MIKROTIK-MIB', rule: 'parameter-table', at: LATER});
  assert.equal(entry.rule, 'parameter-table');
  assert.equal(entry.updated, LATER);
});

test('a skip without a rule is recorded as unidentified and fails validation', () => {
  const ledger = emptyIntentionalLedger();
  recordIntentional(ledger, {file: 'docs/a.md', block: 'x', rule: '', at: AT});
  const entry = [...ledger.values()][0];
  assert.equal(entry.rule, UNIDENTIFIED_RULE);
  const errors = validateIntentionalLedger(ledger);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /unidentified/);
});

test('summary counts rules and files without carrying block text', () => {
  const ledger = emptyIntentionalLedger();
  recordIntentional(ledger, {file: 'docs/a.md', block: 'one', rule: 'parameter-table', at: AT});
  recordIntentional(ledger, {file: 'docs/a.md', block: 'two', rule: 'parameter-table', at: AT});
  recordIntentional(ledger, {file: 'docs/b.md', block: 'three', rule: 'prefix', at: AT});
  const summary = intentionalSummary(ledger);
  assert.equal(summary.blocks, 3);
  assert.equal(summary.files, 2);
  assert.deepEqual(summary.rules, {'parameter-table': 2, prefix: 1});
  assert.equal(summary.unidentified, 0);
  assert.equal(summary.top_files['docs/a.md'], 2);
  assert.ok(!JSON.stringify(summary).includes('parameter names'));
});

test('save and read round-trip, and a malformed entry is reported', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'intentional-'));
  const file = path.join(dir, 'intentional-english.json');
  const ledger = emptyIntentionalLedger();
  recordIntentional(ledger, {file: 'docs/a.md', block: 'block', rule: 'notation-list', at: AT});
  saveIntentionalLedger(ledger, file);
  const read = readIntentionalLedger(file);
  assert.deepEqual(read.errors, []);
  assert.equal(read.ledger.size, 1);
  assert.equal([...read.ledger.values()][0].rule, 'notation-list');

  fs.writeFileSync(file, JSON.stringify({schema: 1, entries: [{file: 'docs/a.md', hash: 'short', rule: ''}]}));
  const broken = readIntentionalLedger(file);
  assert.equal(broken.ledger.size, 0);
  assert.equal(broken.errors.length, 1);
  assert.match(broken.errors[0], /entry without file\/hash\/rule/);

  fs.writeFileSync(file, '{not json');
  assert.match(readIntentionalLedger(file).errors[0], /invalid JSON/);
  fs.rmSync(dir, {recursive: true, force: true});
});
