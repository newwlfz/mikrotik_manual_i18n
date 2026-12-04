#!/usr/bin/env node
/**
 * `node tools/verify/locales.mjs`（建议加为 `npm run verify:locales`）——
 * 校验 `config/locales/aliases.yml` 与仓库其余事实源一致。
 *
 * 它防的是这一类错误：开了新语种却忘了加 profile；别名指向一个不存在的
 * 语种；同一个变体写了两条互相矛盾的映射；别名表自己绕成环。这些都不会让
 * 构建失败，只会在浏览器里把用户送到 404 或者错误的文字系统。
 *
 * Exit 0 = ok, 1 = inconsistency, 2 = usage error.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import YAML from 'yaml';
import {normalizeTag} from '../../src/lib/locale-resolve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const ALIASES = path.join(REPO, 'config/locales/aliases.yml');
const REGISTRY = path.join(REPO, 'locales.json');
const PROFILES = path.join(REPO, 'templates/locale-repo/config/locale-profiles');

const problems = [];
const notes = [];

function fail(message) {
  problems.push(message);
}

const table = YAML.parse(fs.readFileSync(ALIASES, 'utf8'));
const registry = JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));

const canonical = (table.canonical || []).map(normalizeTag);
const defaultLocale = normalizeTag(table.defaultLocale || registry.default || 'en');
const aliases = table.aliases || [];

if (!canonical.length) fail('aliases.yml: canonical 为空');
if (!canonical.includes(defaultLocale)) fail(`aliases.yml: 默认语种 ${defaultLocale} 不在 canonical 里`);

// 1) canonical 与 locales.json 的 available 一致
const available = Object.entries(registry.locales || {})
  .filter(([, entry]) => entry.available !== false)
  .map(([slug]) => normalizeTag(slug))
  .sort();
const declared = Object.keys(registry.locales || {}).map(normalizeTag).sort();
const sortedCanonical = [...canonical].sort();

// 危险方向必须失败：**已上线**的语种在 canonical 里没有映射 → 用户会被送错站。
const missingInTable = available.filter((tag) => !sortedCanonical.includes(tag));
if (missingInTable.length) fail(`locales.json 里 available 的语种在 canonical 中缺失：${missingInTable.join(', ')}`);

// 反方向只是"已规划、未上线"：canonical 里多出来的语种是给 bootstrap 用的，
// 只要它有 profile 就没问题（上面的 profile 检查已经覆盖）。
const planned = sortedCanonical.filter((tag) => !declared.includes(tag));
notes.push(`locales.json 声明 ${declared.length} 个语种（available ${available.length} 个）`);
if (planned.length) notes.push(`已规划未上线（canonical 有、locales.json 未声明）：${planned.join(', ')}`);

// 2) 每个 canonical 都要有 profile
const missingProfiles = canonical.filter(
  (tag) => !fs.existsSync(path.join(PROFILES, `${tag}.md`)),
);
if (missingProfiles.length) fail(`缺少 locale profile：${missingProfiles.join(', ')}`);
notes.push(`profile 目录：${path.relative(REPO, PROFILES)}`);

// 3) 别名目标必须落在 canonical 内
const seen = new Map();
for (const entry of aliases) {
  const from = normalizeTag(entry.from);
  const to = normalizeTag(entry.to);
  if (!from || !to) {
    fail(`aliases.yml: 无效条目 ${JSON.stringify(entry)}`);
    continue;
  }
  if (seen.has(from)) fail(`aliases.yml: 重复的 from "${from}"（${seen.get(from)} 与 ${to}）`);
  seen.set(from, to);
  if (!canonical.includes(to)) fail(`aliases.yml: ${from} 指向 ${to}，但 ${to} 不在 canonical 里`);
}

// 4) 环：别名不能指向另一个别名
for (const [from, to] of seen) {
  if (seen.has(to) && seen.get(to) !== to) {
    fail(`aliases.yml: 别名成环 ${from} → ${to} → ${seen.get(to)}`);
  }
}

// 5) 默认语种别名应当自洽（en-* → en）
for (const [from, to] of seen) {
  if (from.startsWith(`${defaultLocale}-`) && to !== defaultLocale) {
    fail(`aliases.yml: ${from} 应映射到默认语种 ${defaultLocale}，实际 ${to}`);
  }
}

if (process.argv.includes('--json')) {
  process.stdout.write(
    `${JSON.stringify({ok: problems.length === 0, canonical: canonical.length, aliases: aliases.length, defaultLocale, available, problems, notes}, null, 2)}\n`,
  );
} else {
  process.stdout.write(
    `verify:locales  canonical=${canonical.length} aliases=${aliases.length} default=${defaultLocale}\n`,
  );
  for (const note of notes) process.stdout.write(`  - ${note}\n`);
  if (problems.length) {
    process.stdout.write(`\n  PROBLEMS (${problems.length}):\n`);
    for (const problem of problems) process.stdout.write(`    - ${problem}\n`);
  }
  process.stdout.write(`\nverify:locales: ${problems.length ? 'FAIL' : 'PASS'}\n`);
}

process.exit(problems.length ? 1 : 0);
