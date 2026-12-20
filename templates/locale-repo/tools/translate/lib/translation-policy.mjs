/**
 * `config/translation.yml`, read once per process.
 *
 * Several modules need one policy key each (the refresh toggle, the per-page
 * cap, the quarantine thresholds) and the file is small but parsed on every
 * batch. Reading it here keeps one parser and one cache: a batch never edits the
 * file while it runs, so a cached copy cannot go stale. Tests pass their own
 * policy object to the pure helpers instead of touching the cache.
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import {REPO} from './paths.mjs';

let cached = null;

/** The parsed policy (an empty object when the file is missing or malformed). */
export function translationPolicy({fresh = false} = {}) {
  if (!fresh && cached !== null) return cached;
  const file = path.join(REPO, 'config/translation.yml');
  let policy = {};
  if (fs.existsSync(file)) {
    try {
      policy = YAML.parse(fs.readFileSync(file, 'utf8')) || {};
    } catch {
      policy = {};
    }
  }
  cached = policy;
  return policy;
}

/** Drop the cache (tests, or a command that rewrites the file). */
export function resetTranslationPolicyCache() {
  cached = null;
}
