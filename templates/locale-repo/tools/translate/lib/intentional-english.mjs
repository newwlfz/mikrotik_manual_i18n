/**
 * Audit ledger of blocks the planner skips as deliberately English.
 *
 * `keep-english.json` records only the units the *model* returned unchanged.
 * A block the planner never sends because a policy said it is English on
 * purpose (a console prefix, a notation list, a parameter table, a page patch)
 * left no trace: `run.json` stayed empty, `block_errors` was empty, and
 * `verify` printed a single `intentionalEnglish` count with no way to tell
 * which rule skipped which block. That is how a prose table inside HTML markup
 * could be classified as a parameter table and disappear from the queue
 * without anyone noticing.
 *
 * This ledger closes that gap with the smallest durable record:
 *
 *   {file, hash, rule, first_seen, updated}
 *
 * `hash` is the first 16 hex characters of SHA-256 over the `normalize()`d
 * block, so two identical blocks on one page share an entry and the file stays
 * kilobytes, not megabytes. `first_seen` is written once; `updated` changes
 * only when the rule for that block changes, so a steady state produces no
 * diff on every batch.
 *
 * The planner records via `recordIntentional`; the batch saves once with
 * `saveIntentionalLedger`; `verify` reads the committed file with
 * `readIntentionalLedger` and fails closed on an entry that has no rule id.
 */

import fs from 'node:fs';
import path from 'node:path';

import {WORK_DIR, writeFileAtomic} from './paths.mjs';
import {normalize} from './blocks.mjs';
import {sha256Hex} from './digest.mjs';

export const INTENTIONAL_FILE = path.join(WORK_DIR, 'intentional-english.json');
export const INTENTIONAL_SCHEMA = 1;
/** 64 bits of SHA-256: one page has ~20 blocks, a repository a few thousand. */
export const INTENTIONAL_HASH_WIDTH = 16;
/** Recorded when a skip happened without a policy rule: verify treats it as a failure. */
export const UNIDENTIFIED_RULE = 'unidentified';
const HASH_PATTERN = /^[0-9a-f]{16}$/;
const RULE_PATTERN = /^[a-z][a-z0-9-]*$/;

/** Stable fingerprint of one block, independent of whitespace and link versions. */
export function intentionalBlockHash(block) {
  return sha256Hex(normalize(block)).slice(0, INTENTIONAL_HASH_WIDTH);
}

function entryKey(file, hash) {
  return `${file}\u0000${hash}`;
}

/** Empty ledger (a Map keyed by file + block hash). */
export function emptyIntentionalLedger() {
  return new Map();
}

/**
 * Read the ledger without throwing.
 *
 * Returns `{ledger, errors}`: a malformed file or entry is reported, never
 * silently dropped, because `verify` must be able to fail closed on it while a
 * batch can still proceed with an empty (or partial) ledger.
 */
export function readIntentionalLedger(file = INTENTIONAL_FILE) {
  const ledger = emptyIntentionalLedger();
  const errors = [];
  if (!fs.existsSync(file)) return {ledger, errors};
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return {ledger, errors: [`${path.basename(file)}: invalid JSON (${error.message})`]};
  }
  const entries = Array.isArray(raw) ? raw : raw?.entries;
  if (!Array.isArray(entries)) {
    return {ledger, errors: [`${path.basename(file)}: entries is not an array`]};
  }
  for (const entry of entries) {
    const name = typeof entry?.file === 'string' ? entry.file.trim() : '';
    const hash = typeof entry?.hash === 'string' ? entry.hash.trim() : '';
    const rule = typeof entry?.rule === 'string' ? entry.rule.trim() : '';
    if (!name || !HASH_PATTERN.test(hash) || !rule) {
      errors.push(
        `${path.basename(file)}: entry without file/hash/rule (${JSON.stringify(entry).slice(0, 120)})`,
      );
      continue;
    }
    const firstSeen = typeof entry.first_seen === 'string' ? entry.first_seen : '';
    const updated = typeof entry.updated === 'string' ? entry.updated : firstSeen;
    ledger.set(entryKey(name, hash), {
      file: name,
      hash,
      rule,
      first_seen: firstSeen,
      updated,
    });
  }
  return {ledger, errors};
}

/** `readIntentionalLedger` for callers that only need the map (warnings optional). */
export function loadIntentionalLedger({file = INTENTIONAL_FILE, warn = () => {}} = {}) {
  const {ledger, errors} = readIntentionalLedger(file);
  for (const error of errors) warn(error);
  return ledger;
}

/**
 * Record one skipped block.
 *
 * Deduped by file + block hash. A new entry gets both timestamps; an existing
 * entry keeps `first_seen` and only changes when its rule changes, so the file
 * is diff-stable across batches.
 *
 * @returns {'added'|'updated'|'unchanged'|'invalid'}
 */
export function recordIntentional(ledger, {file, block, rule, at = new Date().toISOString()}) {
  const name = String(file ?? '').trim();
  if (!ledger || !name) return 'invalid';
  const policyRule = String(rule ?? '').trim() || UNIDENTIFIED_RULE;
  const hash = intentionalBlockHash(block);
  const key = entryKey(name, hash);
  const existing = ledger.get(key);
  if (!existing) {
    ledger.set(key, {file: name, hash, rule: policyRule, first_seen: at, updated: at});
    return 'added';
  }
  if (existing.rule !== policyRule) {
    existing.rule = policyRule;
    existing.updated = at;
    return 'updated';
  }
  return 'unchanged';
}

/** Entries in deterministic file + hash order. */
export function intentionalEntries(ledger) {
  return [...(ledger?.values() ?? [])].sort((left, right) =>
    left.file < right.file
      ? -1
      : left.file > right.file
        ? 1
        : left.hash < right.hash
          ? -1
          : left.hash > right.hash
            ? 1
            : 0,
  );
}

/** Write the ledger; an empty ledger still writes the canonical empty document. */
export function saveIntentionalLedger(ledger, file = INTENTIONAL_FILE) {
  const payload = {
    schema: INTENTIONAL_SCHEMA,
    note:
      'Blocks the planner skips as deliberately English, with the policy rule that ' +
      'decided it. Keyed by file + normalized block hash; `updated` changes only when ' +
      'the rule changes. Written by tools/translate, committed by pages.yml.',
    entries: intentionalEntries(ledger),
  };
  writeFileAtomic(file, `${JSON.stringify(payload, null, 1)}\n`);
}

/**
 * Counts for the run journal / job summary.
 *
 * `rules` is the complete per-rule tally (small); `top_files` keeps the summary
 * bounded while the ledger itself carries every file. `unidentified` is the
 * fail-closed counter: any value above zero must stop the run.
 */
export function intentionalSummary(ledger, {topFiles = 20} = {}) {
  const rules = {};
  const files = {};
  for (const entry of ledger?.values() ?? []) {
    rules[entry.rule] = (rules[entry.rule] || 0) + 1;
    files[entry.file] = (files[entry.file] || 0) + 1;
  }
  const sortedRules = Object.fromEntries(
    Object.entries(rules).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)),
  );
  const fileRows = Object.entries(files).sort(
    ([leftName, leftCount], [rightName, rightCount]) =>
      rightCount - leftCount || (leftName < rightName ? -1 : leftName > rightName ? 1 : 0),
  );
  return {
    blocks: ledger?.size ?? 0,
    rules: sortedRules,
    files: fileRows.length,
    top_files: Object.fromEntries(fileRows.slice(0, topFiles)),
    unidentified: rules[UNIDENTIFIED_RULE] ?? 0,
  };
}

/**
 * Structural check for `verify`: every recorded skip names a rule.
 *
 * Rules are open-ended (`{matcher: ...}` names come from the YAML), so this
 * checks the shape and refuses the `unidentified` sentinel instead of pinning
 * a closed list that a policy addition would invalidate.
 */
export function validateIntentionalLedger(ledger) {
  const errors = [];
  for (const entry of intentionalEntries(ledger)) {
    if (!entry.file) errors.push('entry without file');
    else if (!HASH_PATTERN.test(entry.hash)) errors.push(`${entry.file}: bad block hash ${entry.hash}`);
    else if (!RULE_PATTERN.test(entry.rule)) errors.push(`${entry.file}: bad rule id ${entry.rule}`);
    else if (entry.rule === UNIDENTIFIED_RULE) errors.push(`${entry.file}: unidentified skip ${entry.hash}`);
  }
  return errors;
}
