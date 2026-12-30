#!/usr/bin/env node
/**
 * Resolve locale target repositories from locales.json for hub sync workflows.
 *
 * Input modes:
 *   - registry (default): read locales.json and resolve targets
 *   - --targets-json <json|->: use a pre-resolved JSON array (for TSV formatting)
 *
 * Formats:
 *   - github-output: append targets=<json> to $GITHUB_OUTPUT and log a summary
 *   - tsv: write `locale repo` lines to stdout (always trailing newline)
 *   - json: write the JSON array to stdout
 */
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

export function parseArgs(argv) {
  const args = argv.slice();
  const out = {
    registry: 'locales.json',
    filter: '',
    format: '',
    label: 'targets',
    githubOutput: process.env.GITHUB_OUTPUT || '',
    targetsJson: null,
  };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    const next = () => {
      if (i + 1 >= args.length) throw new Error(`missing value for ${a}`);
      i += 1;
      return args[i];
    };
    if (a === '--registry') out.registry = next();
    else if (a === '--filter') out.filter = next();
    else if (a === '--format') out.format = next();
    else if (a === '--label') out.label = next();
    else if (a === '--github-output') out.githubOutput = next();
    else if (a === '--targets-json') out.targetsJson = next();
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return out;
}

export function parseFilter(raw) {
  return String(raw || '')
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function loadRegistry(registryPath, readFileSync = fs.readFileSync) {
  const raw = readFileSync(registryPath, 'utf8');
  return JSON.parse(raw);
}

export function resolveLocaleTargets(registry, {filter = []} = {}) {
  const defaultLocale = (registry && registry.default) || 'en';
  const locales = (registry && registry.locales) || {};
  const requested = Array.isArray(filter) ? filter : parseFilter(filter);

  const targets = Object.entries(locales)
    .filter(([slug, entry]) => slug !== defaultLocale && entry && entry.available !== false && entry.repo)
    .filter(([slug]) => requested.length === 0 || requested.includes(slug))
    .map(([slug, entry]) => ({locale: slug, repo: entry.repo}));

  const known = new Set(targets.map((t) => t.locale));
  const missing = requested.filter((slug) => !known.has(slug));

  return {targets, missing, defaultLocale, requested};
}

export function targetsToTsv(targets) {
  const lines = (targets || []).map((t) => `${t.locale} ${t.repo}`);
  // Always end with a trailing newline, including the empty case, so shell
  // `while read` does not silently drop the last line (llm-config relies on this).
  return lines.join('\n') + '\n';
}

export function targetsToGithubOutputValue(targets) {
  return JSON.stringify(targets || []);
}

export function formatTargetsLine(targets, label = 'targets') {
  const summary = (targets || []).map((t) => `${t.locale}=${t.repo}`).join(', ') || '(none)';
  return `[${label}] targets: ${summary}`;
}

function readStdinText() {
  return fs.readFileSync(0, 'utf8');
}

function parseTargetsJson(raw) {
  const text = raw === '-' ? readStdinText() : String(raw || '');
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) throw new Error('--targets-json must be a JSON array');
  return parsed.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('--targets-json entries must be objects');
    }
    const {locale, repo} = item;
    if (typeof locale !== 'string' || typeof repo !== 'string') {
      throw new Error('--targets-json entries must have string locale and repo');
    }
    return {locale, repo};
  });
}

export function run(cfg, {
  env = process.env,
  readFileSync = fs.readFileSync,
  appendFileSync = fs.appendFileSync,
  log = console.log,
  error = console.error,
} = {}) {
  if (!cfg || typeof cfg !== 'object') throw new Error('config is required');
  const format = String(cfg.format || '').trim();
  if (!['github-output', 'tsv', 'json'].includes(format)) {
    throw new Error('--format must be one of: github-output, tsv, json');
  }

  let targets;
  let missing = [];
  if (cfg.targetsJson != null) {
    targets = parseTargetsJson(cfg.targetsJson);
  } else {
    const registryPath = String(cfg.registry || 'locales.json');
    let registry;
    try {
      registry = loadRegistry(registryPath, readFileSync);
    } catch (err) {
      const msg = err && err.code === 'ENOENT'
        ? `registry not found: ${registryPath}`
        : `failed to read registry ${registryPath}: ${err && err.message ? err.message : err}`;
      throw new Error(msg);
    }
    const filter = parseFilter(cfg.filter);
    const resolved = resolveLocaleTargets(registry, {filter});
    targets = resolved.targets;
    missing = resolved.missing;
  }

  if (missing.length > 0) {
    error(`::warning title=未知或未上线语种::${missing.join(', ')}`);
  }

  if (format === 'github-output') {
    const outputPath = String(cfg.githubOutput || env.GITHUB_OUTPUT || '').trim();
    if (!outputPath) throw new Error('--format github-output requires --github-output or GITHUB_OUTPUT');
    appendFileSync(outputPath, `targets=${targetsToGithubOutputValue(targets)}\n`, {flag: 'a'});
    log(formatTargetsLine(targets, cfg.label || 'targets'));
    return {targets, missing};
  }

  if (format === 'tsv') {
    process.stdout.write(targetsToTsv(targets));
    return {targets, missing};
  }

  // json
  process.stdout.write(JSON.stringify(targets));
  return {targets, missing};
}

function usage() {
  return [
    'Usage: node tools/ci/resolve-locale-targets.mjs --format <github-output|tsv|json> [options]',
    '',
    'Options:',
    '  --registry <path>        Registry JSON path (default: locales.json)',
    '  --filter <list>          Comma/space separated locale slugs to include',
    '  --label <name>           Label for github-output summary (default: targets)',
    '  --github-output <path>   Output file for github-output format (default: $GITHUB_OUTPUT)',
    '  --targets-json <json|->  Use pre-resolved targets JSON array instead of registry',
  ].join('\n');
}

export function main(argv = process.argv.slice(2), io = undefined) {
  let cfg;
  try {
    cfg = parseArgs(argv);
  } catch (err) {
    console.error(`[resolve-locale-targets] ${err.message}`);
    console.error(usage());
    process.exit(1);
  }
  if (cfg.help) {
    console.log(usage());
    return;
  }
  try {
    run(cfg, io);
  } catch (err) {
    console.error(`[resolve-locale-targets] ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
