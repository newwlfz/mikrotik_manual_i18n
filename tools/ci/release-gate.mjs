#!/usr/bin/env node
/**
 * Hub wrapper: the release-gate logic lives in the locale template (single
 * source of truth) so hub/template cannot drift. This wrapper only pins the
 * default --repo to the hub root, then delegates to the template copy.
 *
 * Source of truth: templates/locale-repo/tools/ci/release-gate.mjs
 */
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HUB_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TARGET = path.join(HUB_REPO, 'templates/locale-repo/tools/ci/release-gate.mjs');

const args = process.argv.slice(2);
const hasRepo = args.some((arg) => arg === '--repo' || arg.startsWith('--repo='));
const forwarded = hasRepo ? args : [`--repo=${HUB_REPO}`, ...args];

const result = spawnSync(process.execPath, [TARGET, ...forwarded], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});
if (result.error) {
  console.error(`[release-gate wrapper] failed to run ${TARGET}: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
