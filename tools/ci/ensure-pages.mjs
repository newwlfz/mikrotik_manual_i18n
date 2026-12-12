#!/usr/bin/env node
/**
 * CLI wrapper for ensurePages: `node tools/ci/ensure-pages.mjs owner/name`.
 *
 * Prints exactly one state word on success (`exists` / `fixed` / `created`) so a
 * shell caller can put it in a summary table, and a token-free reason on stderr
 * with exit 1 on failure. The token comes from GH_TOKEN or GITHUB_TOKEN.
 */

import {ensurePages} from './lib/ensure-pages.mjs';

const repo = process.argv[2];
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';

try {
  const state = await ensurePages({repo, token, log: (message) => console.error(message)});
  console.log(state);
} catch (error) {
  console.error(error && error.message ? error.message : String(error));
  process.exit(1);
}
