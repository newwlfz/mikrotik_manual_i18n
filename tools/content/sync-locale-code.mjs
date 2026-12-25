#!/usr/bin/env node
/**
 * `sync-locale-code.yml` 的执行体：把一个语种仓的**代码**对齐到 hub 模板。
 *
 * 它只做"渲染 → 比对 → 写有差异的文件"，不碰 git（提交与推送由 workflow 在
 * 克隆出来的仓库里做）。这样本地也能跑：
 *
 *   node tools/content/sync-locale-code.mjs --locale zh-Hans --target ../mikrotik_manual_zh_hans --dry-run
 *
 * 白名单在 `render-locale-tree.mjs`：`i18n/`、`state/`、`docs/`、`config/glossary/`、
 * `locales.json` 永远不会被写；`package.json` 走确定性合并。
 *
 * 输出 JSON（`--json`）供 workflow 汇总：changed / unchanged / skipped / orphans。
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mergePackageJson, mergeTranslationExclusions, renderTree, resolveTokens, shouldSync} from './render-locale-tree.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function parseArgs(argv) {
  const args = argv.slice(2);
  const flag = (name, fallback = null) => {
    const at = args.indexOf(`--${name}`);
    return at === -1 ? fallback : args[at + 1];
  };
  return {
    locale: flag('locale'),
    target: flag('target'),
    template: path.resolve(flag('template', path.join(REPO, 'templates/locale-repo'))),
    localesFile: path.resolve(flag('locales', path.join(REPO, 'locales.json'))),
    dryRun: args.includes('--dry-run'),
    json: args.includes('--json'),
  };
}

/** 读取目标文件；不存在返回 null。 */
function readIfExists(file) {
  try {
    return fs.readFileSync(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function walkTarget(dir, base = dir, out = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTarget(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

export function syncLocale({locale, target, template, localesFile, dryRun = false}) {
  if (!locale) throw new Error('missing --locale');
  if (!target) throw new Error('missing --target');
  if (!fs.existsSync(target)) throw new Error(`target directory does not exist: ${target}`);

  const registry = JSON.parse(fs.readFileSync(localesFile, 'utf8'));
  const entry = registry.locales[locale];
  if (!entry) throw new Error(`unknown locale: ${locale}`);
  const hubEntry = registry.locales[registry.default || 'en'];
  const tokens = resolveTokens({locale, entry, hubEntry});
  const {files, skipped} = renderTree(template, tokens);

  const changed = [];
  const unchanged = [];
  const errors = [];

  for (const file of files) {
    const destination = path.join(target, file.path);
    const current = readIfExists(destination);
    let next = file.content;

    // package.json 只合并，不覆盖：语种仓可以有自己的依赖/脚本。
    if (file.path === 'package.json' && current) {
      try {
        next = Buffer.from(mergePackageJson(current.toString('utf8'), file.content.toString('utf8')), 'utf8');
      } catch (error) {
        errors.push({path: file.path, reason: `merge failed: ${error.message}`});
        continue;
      }
    }

    // 排除规则来自 hub，但 preserved_labels 的 expected 是语种自己的译文：合并时保留非空值。
    if (file.path === 'config/translation-exclusions.yml' && current) {
      try {
        next = Buffer.from(
          mergeTranslationExclusions(current.toString('utf8'), file.content.toString('utf8')),
          'utf8',
        );
      } catch (error) {
        errors.push({path: file.path, reason: `merge failed: ${error.message}`});
        continue;
      }
    }

    if (current && current.equals(next)) {
      unchanged.push(file.path);
      continue;
    }
    changed.push(file.path);
    if (dryRun) continue;
    try {
      fs.mkdirSync(path.dirname(destination), {recursive: true});
      fs.writeFileSync(destination, next);
    } catch (error) {
      errors.push({path: file.path, reason: error.message});
    }
  }

  // hub 已经没有、但目标仓还有的受管文件：只报告，绝不删除。
  const orphans = walkTarget(target)
    .filter((rel) => shouldSync(rel))
    .filter((rel) => !files.some((file) => file.path === rel));

  return {
    locale,
    dry_run: dryRun,
    target,
    changed,
    unchanged: unchanged.length,
    skipped: skipped.length,
    orphans,
    errors,
  };
}

function main() {
  const options = parseArgs(process.argv);
  try {
    const result = syncLocale(options);
    if (options.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      console.log(`[sync] ${result.locale}: ${result.changed.length} changed, ${result.unchanged} unchanged, ${result.orphans.length} orphan(s)${result.dry_run ? ' (dry run)' : ''}`);
      for (const file of result.changed.slice(0, 40)) console.log(`  ${result.dry_run ? 'would write' : 'write'} ${file}`);
    }
    process.exit(result.errors.length ? 1 : 0);
  } catch (error) {
    console.error(`[sync] ${error.message}`);
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
