#!/usr/bin/env node
/**
 * Dead root-absolute static references.
 *
 * Content pages link to files served from `static/` (`/img/…`,
 * `/assets/files/…`, `/assets/images/…`, `/videos/…`, `/hardware/img/…`,
 * `/official/…`, `/cli/…`). A link to a file that is not in `static/` is a 404
 * after deployment, and the hardware PDFs are exactly that case: the upstream
 * site stopped serving them but the pages still link them.
 *
 * This gate scans the content roots for those references in Markdown
 * links/images and in HTML/MDX/JSX URL attributes, resolves each against
 * `static/`, and fails on a missing target. `config/dead-asset-refs.yml` can
 * allow a known-dead reference with `{ref, reason, until}`:
 *
 *   - a listed, unexpired reference is reported but does not fail;
 *   - an expired entry fails (the date is inclusive, compared to the UTC day);
 *   - a new missing reference fails.
 *
 * `--json` prints the report to stdout and the summary line to stderr, so
 * stdout stays machine-readable.
 *
 * Usage:
 *   node tools/verify/dead-asset-refs.mjs [--json[=<path>]]
 *       [--allowlist=<path>] [--root=<dir>] [--today=YYYY-MM-DD]
 *
 * Exit codes: 0 = no unexpected dead reference, 1 = missing reference or
 * expired allowlist entry.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {
  allowlistState,
  loadDeadAssetAllowlist,
  scanSource,
  sourceKindOf,
  staticFileFor,
  staticKeyFor,
  todayIso,
  walkSources,
} from '../lib/dead-asset-refs.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Content roots whose Markdown/MDX/code can emit a static reference. */
const CONTENT_ROOTS = [
  'docs',
  'versioned_docs',
  'hardware',
  'blog',
  'changelog',
  'i18n',
  'upstream',
  'corrections',
  'guides',
  'src',
];

function usage() {
  return [
    'usage: node tools/verify/dead-asset-refs.mjs [--json[=<path>]]',
    '       [--allowlist=<path>] [--root=<dir>] [--today=YYYY-MM-DD]',
    '',
    '  --json          打印 JSON 报告到 stdout（摘要行走 stderr）',
    '  --json=<path>   把 JSON 报告写入文件（相对仓库根）',
    '  --allowlist=<path>  允许清单（默认 config/dead-asset-refs.yml）',
    '  --root=<dir>    扫描根（默认仓库根；测试用）',
    '  --today=YYYY-MM-DD  判定 until 的日期（默认 UTC 今天）',
  ].join('\n');
}

function parseArgs(argv) {
  const options = {json: false, jsonPath: null, allowlist: null, root: REPO, today: todayIso()};
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    }
    if (arg === '--json') options.json = true;
    else if (arg.startsWith('--json=')) {
      options.jsonPath = arg.slice('--json='.length);
      if (!options.jsonPath) throw new Error('--json= needs a path');
    } else if (arg.startsWith('--allowlist=')) options.allowlist = arg.slice('--allowlist='.length);
    else if (arg.startsWith('--root=')) options.root = path.resolve(arg.slice('--root='.length));
    else if (arg.startsWith('--today=')) {
      options.today = arg.slice('--today='.length);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(options.today)) throw new Error('--today must be YYYY-MM-DD');
    } else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

/**
 * Scan `root` and return the report. Exported for the unit tests: they create
 * a fixture tree instead of running the CLI.
 */
export function checkDeadAssetRefs({
  root = REPO,
  allowlistPath = path.join(root, 'config/dead-asset-refs.yml'),
  today = todayIso(),
} = {}) {
  const staticDir = path.join(root, 'static');
  if (!fs.existsSync(staticDir) || !fs.statSync(staticDir).isDirectory()) {
    const assetOrigin = String(process.env.ASSET_ORIGIN || '').trim();
    if (assetOrigin) {
      return {
        schema: 'dead-asset-refs/1',
        skipped: 'static absent; shared asset origin',
        asset_origin: assetOrigin,
        checked: 0,
        missing: [],
        allowlisted: [],
        failed: [],
        expired_allowlist: [],
        summary: {checked: 0, missing: 0, allowlisted: 0, failed: 0},
      };
    }
    throw new Error(`static/ not found under ${root} (set ASSET_ORIGIN for a locale repository)`);
  }

  const entries = loadDeadAssetAllowlist(allowlistPath);

  // Distinct reference -> every place it appears. Occurrences are deduplicated
  // by file:line:ref so two syntaxes matching the same text count once.
  const refs = new Map();
  const seen = new Set();
  for (const relative of CONTENT_ROOTS) {
    walkSources(path.join(root, relative), (file) => {
      const kind = sourceKindOf(file);
      if (!kind) return;
      const content = fs.readFileSync(file, 'utf8');
      scanSource(content, kind, (raw, line) => {
        const parsed = staticKeyFor(raw);
        if (!parsed) return;
        const ref = String(raw).trim().split('#')[0].split('?')[0];
        const location = {file: path.relative(root, file), line};
        const key = `${location.file}:${line}:${ref}`;
        if (seen.has(key)) return;
        seen.add(key);
        if (!refs.has(ref)) refs.set(ref, {ref, key: parsed.key, locations: []});
        refs.get(ref).locations.push(location);
      });
    });
  }

  const missing = [];
  const allowlisted = [];
  const failed = [];
  for (const item of [...refs.values()].sort((a, b) => a.ref.localeCompare(b.ref))) {
    const target = staticFileFor(staticDir, item.key);
    if (target && fs.existsSync(target) && fs.statSync(target).isFile()) continue;
    const {state, entry} = allowlistState(item.ref, entries, today);
    const row = {...item, allowlist: entry ? {until: entry.until, reason: entry.reason, state} : null};
    missing.push(row);
    if (state === 'allowed') allowlisted.push(row);
    else failed.push({...row, failure: state === 'expired' ? 'allowlist-expired' : 'missing'});
  }

  // An expired entry fails even when the reference no longer occurs: the
  // allowlist must be cleaned up, not silently kept alive.
  const expired = entries.filter((entry) => today > entry.until);
  for (const entry of expired) {
    if (!failed.some((item) => item.ref === entry.ref)) {
      failed.push({
        ref: entry.ref,
        key: null,
        locations: [],
        allowlist: {until: entry.until, reason: entry.reason, state: 'expired'},
        failure: 'allowlist-expired',
      });
    }
  }

  return {
    schema: 'dead-asset-refs/1',
    allowlist: path.relative(root, allowlistPath),
    today,
    checked: refs.size,
    missing,
    allowlisted,
    failed,
    expired_allowlist: expired.map((entry) => ({ref: entry.ref, until: entry.until})),
    summary: {
      checked: refs.size,
      missing: missing.length,
      allowlisted: allowlisted.length,
      failed: failed.length,
    },
  };
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const report = checkDeadAssetRefs({
    root: options.root,
    allowlistPath: options.allowlist
      ? path.resolve(options.root, options.allowlist)
      : path.join(options.root, 'config/dead-asset-refs.yml'),
    today: options.today,
  });

  const {checked, missing, allowlisted, failed} = report.summary;
  const summary = `dead-asset-refs: checked=${checked} missing=${missing} allowlisted=${allowlisted} failed=${failed}`;

  if (report.skipped) {
    console.log(`dead-asset-refs: ${report.skipped} (ASSET_ORIGIN=${report.asset_origin}); skipping`);
    process.exit(0);
  }

  const payload = JSON.stringify(report, null, 2);
  if (options.json) {
    console.log(payload);
    console.error(summary);
  } else if (options.jsonPath) {
    const target = path.resolve(options.root, options.jsonPath);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, `${payload}\n`);
    console.log(summary);
  } else {
    console.log(summary);
    for (const item of report.allowlisted) {
      console.log(`  ALLOWLISTED ${item.ref} (until ${item.allowlist.until}) <- ${item.locations.map((l) => `${l.file}:${l.line}`).join(', ')}`);
    }
    for (const item of report.failed) {
      const where = item.locations.length ? item.locations.map((l) => `${l.file}:${l.line}`).join(', ') : '(allowlist only)';
      console.log(`  FAILED ${item.ref} [${item.failure}] <- ${where}`);
    }
  }

  if (failed > 0) {
    console.error('dead-asset-refs: FAIL missing static reference or expired allowlist entry');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`dead-asset-refs: ${error.message}`);
    process.exit(1);
  }
}
