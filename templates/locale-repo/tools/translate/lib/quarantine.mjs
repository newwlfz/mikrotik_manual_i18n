/**
 * Cross-batch quarantine of blocks that keep failing.
 *
 * A block that fails the assessment is kept English and stays pending, so the
 * next batch plans it again and pays for it again. Observed batches spent their
 * whole budget on the same handful of blocks, batch after batch, without ever
 * converging. This ledger remembers those failures across batches:
 *
 *   - a block failing in `after_failures` batches is quarantined for
 *     `cooldown_hours`; while quarantined the translate loop leaves it English
 *     without a request (it is still counted as pending, never marked done);
 *   - after the cooldown it is retried: a success clears the entry, a failure
 *     re-quarantines it;
 *   - a change of the LLM fingerprint (model or endpoint) clears the ledger,
 *     because a different model is a different chance of success; the
 *     translate toolchain version is part of that fingerprint for the same
 *     reason: after a fix the same answer is judged by different rules, and
 *     entries recorded by the old rules would keep it out of the queue for the
 *     whole cooldown.
 *
 * The ledger is data, not policy: thresholds come from the caller
 * (`config/translation.yml#quarantine` / `TRANSLATE_QUARANTINE_*`), and the
 * state lives in `work/translate/quarantine.json`, committed with the other
 * small batch state so the next runner inherits it.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {normalize} from './blocks.mjs';
import {writeFileAtomic} from './paths.mjs';

export const QUARANTINE_SCHEMA = 1;
export const QUARANTINE_FILE = 'quarantine.json';
/**
 * Version of the acceptance rules that produced the recorded failures.
 *
 * Part of `llmFingerprint`: bump it whenever a fix changes which answers the
 * structure check, the assessment or the repairs accept, so the first batch
 * after the fix retries the blocks instead of serving out the old cooldown.
 *
 * 8 (2026-12-21): a table row that is only an enum/value list no longer counts
 * as untranslated English, and a long HTML cell is retried run by run up to
 * eight runs; entries recorded under the old rules must retry.
 * 9 (2026-12-21): a cell answer that breaks the skeleton falls back to the run
 * pass, the remaining runs are retried in rounds, and a mixed Chinese+English
 * run is translated while its inline code is preserved.
 * 10 (2026-12-21): the header row of a prose table is repaired when it is the
 * only English row left, so a table quarantined for an echoed header retries
 * instead of serving out the old cooldown.
 * 11 (2026-12-21): a header is judged word by word, so a translated header
 * that keeps acronyms and identifiers is no longer counted as English.
 * 12 (2026-12-21): a header cell that carries target text is judged by the
 * English-outweighs-translated-text rule, a parameter table whose description
 * column is translated is still a parameter table, a heading that is only
 * inline code is technical, and a model list is policy English; blocks
 * recorded under the old rules must retry.
 * 13 (2026-12-24): multiline ArgTableRow cells keep their edge newlines, so a
 * trimmed memory/model answer no longer glues `</ArgTableRow>` to a list item
 * and reverts the page; JSX reconciliation keeps translated prose around
 * structural attributes (`rel`, `target`, ...) and no longer replaces a
 * translated table with its English source; short technical descriptions use
 * the 120-character floor; acronyms in mixed CJK tokens are notation; and a
 * line-leading `import`/`export` command is escaped by the post-pass.
 */
export const QUARANTINE_TOOLCHAIN = 13;
export const DEFAULT_FAILURE_THRESHOLD = 3;
export const DEFAULT_COOLDOWN_MS = 6 * 60 * 60 * 1000;

/** `<workDir>/quarantine.json`. */
export function quarantinePath(workDir) {
  return path.join(workDir, QUARANTINE_FILE);
}

/**
 * Stable identity of one English block: 16 hex chars of the SHA-256 of its
 * normalised text. Normalisation is the pipeline's own (`lib/blocks.mjs`), so
 * whitespace or a link target changing does not create a second identity.
 */
export function blockHash(block) {
  return crypto.createHash('sha256').update(normalize(String(block ?? ''))).digest('hex').slice(0, 16);
}

/** Ledger key of one failed block: the page path and the block identity. */
export function entryKey(file, hash) {
  return `${file}:${hash}`;
}

/**
 * Identity of the LLM configuration that produced the failures.
 *
 * Only the model and the endpoint matter (the key is a secret and must never
 * reach a committed file); a change of either is a reason to forget the
 * failures. An unknown value is the empty string, which still compares equal
 * across runs of the same unconfigured checkout.
 */
export function llmFingerprint(config = {}) {
  const model = String(config?.model ?? '').trim();
  const baseUrl = String(config?.baseUrl ?? '').trim().replace(/\/+$/, '');
  return `${model}@${baseUrl}|tool:${QUARANTINE_TOOLCHAIN}`;
}

/** A fresh, empty ledger. */
export function emptyQuarantine({fingerprint = null, now = Date.now()} = {}) {
  return {
    schema: QUARANTINE_SCHEMA,
    fingerprint,
    updated_at: new Date(now).toISOString(),
    entries: {},
  };
}

/**
 * Read the ledger.
 *
 * A missing or malformed file is an empty ledger (a warning would repeat every
 * batch, and losing the history can only cost one extra attempt). A different
 * `fingerprint` clears the entries: the failures belong to another model.
 */
export function loadQuarantine(workDir, {fingerprint = null, now = Date.now()} = {}) {
  const file = quarantinePath(workDir);
  let data = null;
  if (fs.existsSync(file)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object') {
        data = parsed;
      }
    } catch {
      data = null;
    }
  }
  if (!data) return emptyQuarantine({fingerprint, now});
  const fresh = {
    schema: QUARANTINE_SCHEMA,
    fingerprint: data.fingerprint ?? null,
    updated_at: data.updated_at ?? null,
    entries: {...data.entries},
  };
  if (fingerprint !== null && fresh.fingerprint !== fingerprint) {
    fresh.entries = {};
    fresh.fingerprint = fingerprint;
    fresh.updated_at = new Date(now).toISOString();
  }
  return fresh;
}

/** Write the ledger atomically (a killed writer keeps the previous copy). */
export function saveQuarantine(workDir, data, {now = Date.now()} = {}) {
  data.updated_at = new Date(now).toISOString();
  writeFileAtomic(quarantinePath(workDir), `${JSON.stringify(data, null, 1)}\n`);
  return quarantinePath(workDir);
}

/** One entry, or null. */
export function entryOf(data, {file, blockHash: hash}) {
  return data?.entries?.[entryKey(file, hash)] ?? null;
}

/**
 * Is this block currently quarantined?
 *
 * Expiry is inclusive: at `now >= until` the block is retried.
 */
export function isQuarantined(data, {file, blockHash: hash, now = Date.now()}) {
  const entry = entryOf(data, {file, blockHash: hash});
  return Boolean(entry && Number(entry.until) > now);
}

/**
 * Record one failed attempt.
 *
 * `failures` counts failed attempts, so the third failure quarantines. A later
 * failure after the cooldown extends it by another full cooldown. Returns the
 * entry and whether this call is what quarantined it (`added`), which the caller
 * logs once instead of on every skip.
 */
export function recordFailure(
  data,
  {
    file,
    blockHash: hash,
    reason = null,
    now = Date.now(),
    threshold = DEFAULT_FAILURE_THRESHOLD,
    cooldownMs = DEFAULT_COOLDOWN_MS,
  },
) {
  if (!data || !file || !hash) return {entry: null, added: false};
  const key = entryKey(file, hash);
  const previous = data.entries[key] || {
    file,
    block_hash: hash,
    failures: 0,
    first_failure_at: new Date(now).toISOString(),
  };
  const failures = Number(previous.failures || 0) + 1;
  const wasQuarantined = Number(previous.until) > now;
  const entry = {
    ...previous,
    file,
    block_hash: hash,
    failures,
    last_failure_at: new Date(now).toISOString(),
    reason: reason ?? previous.reason ?? null,
    until: failures >= threshold ? now + cooldownMs : previous.until ?? 0,
  };
  data.entries[key] = entry;
  return {entry, added: failures >= threshold && !wasQuarantined};
}

/** A translated block clears its history. Returns true when an entry existed. */
export function recordSuccess(data, {file, blockHash: hash}) {
  if (!data?.entries) return false;
  const key = entryKey(file, hash);
  if (!(key in data.entries)) return false;
  delete data.entries[key];
  return true;
}

/** How many entries are quarantined at `now` (for the batch log). */
export function countQuarantined(data, {now = Date.now()} = {}) {
  return Object.values(data?.entries || {}).filter((entry) => Number(entry.until) > now).length;
}

/** Threshold / cooldown policy, from config/translation.yml or the env. */
export function quarantineSettings({env = process.env, policy = {}} = {}) {
  const number = (raw, fallback) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  const config = policy?.quarantine || {};
  return {
    threshold: number(env.TRANSLATE_QUARANTINE_FAILURES, number(config.after_failures, DEFAULT_FAILURE_THRESHOLD)),
    cooldownMs:
      number(env.TRANSLATE_QUARANTINE_COOLDOWN_HOURS, number(config.cooldown_hours, DEFAULT_COOLDOWN_MS / 3600000)) *
      3600000,
  };
}
