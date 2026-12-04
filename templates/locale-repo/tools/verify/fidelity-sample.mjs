#!/usr/bin/env node
/**
 * 抽样保真巡检：随机抽 N 个页面，把官方渲染结果和本站渲染结果按结构指标对比。
 *
 * 组件等价性检查（component-parity）只能发现"组件被剥掉"；这个检查看的是**结果**：
 * 标题/图片/表格/代码块/链接/卡片数量是否与官方同量级。官方改版、抓取漏页、
 * 转换丢结构，都会在这里反映出来。
 *
 * 用法：
 *   node tools/verify/fidelity-sample.mjs [--count 20] [--json] [--strict]
 *        [--origin https://newwlfz.github.io/mikrotik_manual_i18n]
 *        [--seed 2026-12-03] [--out state/fidelity.json]
 *
 * 默认不 fail（巡检报告）；`--strict` 有差异即 exit 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(name);
const option = (name, fallback) => {
  const index = argv.indexOf(name);
  return index >= 0 && argv[index + 1] ? argv[index + 1] : fallback;
};

const COUNT = Number(option('--count', '20'));
const JSON_OUT = hasFlag('--json');
const STRICT = hasFlag('--strict');
const ORIGIN = option('--origin', 'https://newwlfz.github.io/mikrotik_manual_i18n').replace(/\/$/, '');
const SEED = option('--seed', new Date().toISOString().slice(0, 10));
const OUT = path.resolve(REPO, option('--out', 'state/fidelity.json'));
const TIMEOUT_MS = Number(option('--timeout', '25000'));

/** 确定性伪随机（seeded），保证同一天抽样稳定、可复现。 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function seedFrom(text) {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  return hash;
}

/** 官方 slug <-> 本地路径：`docs/a/b.md` 的 slug 通常就是 `a/b`。 */
function samplePages(count, random) {
  const roots = ['docs', 'hardware'];
  const pages = [];
  for (const root of roots) {
    const dir = path.join(REPO, root);
    if (!fs.existsSync(dir)) continue;
    walk(dir, pages, root);
  }
  pages.sort();
  const picked = [];
  const used = new Set();
  while (picked.length < Math.min(count, pages.length)) {
    const index = Math.floor(random() * pages.length);
    if (used.has(index)) continue;
    used.add(index);
    picked.push(pages[index]);
  }
  return picked;
}

function walk(dir, out, root) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['img', 'assets', 'node_modules'].includes(entry.name)) continue;
      walk(full, out, root);
    } else if (entry.name.endsWith('.md')) {
      const relative = path.relative(REPO, full).split(path.sep).join('/');
      out.push({root, file: relative});
    }
  }
}

/** 从 frontmatter 读 `slug` / `source`，退回"路径去扩展名"。 */
function pageMeta(file) {
  const text = fs.readFileSync(path.join(REPO, file), 'utf8');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const value = (key) => {
    const match = fm && new RegExp(`^${key}:\\s*['"]?(.+?)['"]?$`, 'm').exec(fm[1]);
    return match ? match[1].trim() : null;
  };
  const relative = file.replace(/^(docs|hardware)\//, '').replace(/\.md$/, '');
  const slug = (value('slug') || relative).replace(/^\//, '');
  const fileRoot = file.startsWith('hardware/') ? 'hardware' : 'docs';
  const officialSlug = fileRoot === 'hardware' ? slug : slug;
  return {
    file,
    kind: fileRoot,
    ourUrl: fileRoot === 'hardware' ? `${ORIGIN}/hardware/${slug}` : `${ORIGIN}/docs/${slug}`,
    officialUrl:
      fileRoot === 'hardware'
        ? `https://manual.mikrotik.com/hardware/${slug}`
        : `https://manual.mikrotik.com/docs/${officialSlug}`,
  };
}

async function fetchHtml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {signal: controller.signal, redirect: 'follow'});
    if (!response.ok) return {status: response.status, html: null};
    return {status: response.status, html: await response.text()};
  } catch (error) {
    return {status: 0, html: null, error: String(error.message || error)};
  } finally {
    clearTimeout(timer);
  }
}

/** DOM 统计（正则版，避免为一次巡检拉浏览器；数量级足够暴露结构丢失）。 */
/**
 * 只统计**数据表**：含 `<thead>` 或 `<th` 的 `<table>`。
 *
 * 官方文档大量用 `<table border=0>` 做图文分栏（netmetal 那页 36 个表里有 29 个
 * 布局表，`<td>` 里塞 `<p>/<img>`，没有表头）。我们的内容取自官方 **markdown**，
 * 布局表本来就会还原成普通段落，于是"渲染页 `<table>` 数量"这个口径必然误报。
 * 数据表才是内容，布局表不是 —— 所以比较用 `tables`，`tablesAll` 只记录不比较。
 */
function countTables(body) {
  const tables = [...body.matchAll(/<table\b[\s\S]*?<\/table>/gi)].map((match) => match[0]);
  const total = (body.match(/<table[\s>]/gi) || []).length;
  // 未闭合的 `<table>`（被截断的 HTML）只计入总数，不算数据表
  const data = tables.filter((table) => /<thead[\s>]|<th[\s>]/i.test(table)).length;
  return {total: Math.max(total, tables.length), data};
}

function metrics(html) {
  if (!html) return null;
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  const count = (re) => (body.match(re) || []).length;
  const tables = countTables(body);
  return {
    headings: count(/<h[1-3][\s>]/gi),
    images: count(/<img[\s>]/gi),
    tables: tables.data,
    tablesAll: tables.total,
    codeBlocks: count(/<pre[\s>]/gi),
    links: count(/<a\s[^>]*href=/gi),
    cards: count(/class="[^"]*\bcard\b[^"]*"/gi),
    textLength: body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length,
  };
}

/** 差异判定：卡片数不等，或任一指标相对差 > 20%（基数很小时只看绝对差）。 */
function diff(official, ours) {
  if (!official || !ours) return ['missing'];
  const out = [];
  if (official.cards !== ours.cards) out.push(`cards ${ours.cards} != ${official.cards}`);
  // `tables` 是数据表口径（含 thead/th）；`tablesAll` 只写进报告用于诊断，不参与比较。
  for (const key of ['headings', 'images', 'tables', 'codeBlocks', 'links']) {
    const base = official[key];
    const value = ours[key];
    if (base === value) continue;
    const threshold = Math.max(2, Math.ceil(base * 0.2));
    if (Math.abs(base - value) > threshold) out.push(`${key} ${value} vs ${official[key]}`);
  }
  return out;
}

const random = mulberry32(seedFrom(SEED));
const pages = samplePages(COUNT, random);
const results = [];
for (const page of pages) {
  const meta = pageMeta(page.file);
  const [official, ours] = await Promise.all([fetchHtml(meta.officialUrl), fetchHtml(meta.ourUrl)]);
  const officialMetrics = metrics(official.html);
  const ourMetrics = metrics(ours.html);
  results.push({
    file: meta.file,
    officialUrl: meta.officialUrl,
    ourUrl: meta.ourUrl,
    officialStatus: official.status,
    ourStatus: ours.status,
    official: officialMetrics,
    ours: ourMetrics,
    differences: diff(officialMetrics, ourMetrics),
  });
}

const differing = results.filter((row) => row.differences.length);
const payload = {
  schema: 1,
  checked_at: new Date().toISOString(),
  seed: SEED,
  origin: ORIGIN,
  sampled: results.length,
  differing: differing.length,
  results,
};

if (JSON_OUT) {
  console.log(JSON.stringify(payload, null, 2));
} else {
  console.log(`fidelity-sample: seed=${SEED} sampled=${results.length} differing=${differing.length}`);
  console.log(`  ${'page'.padEnd(46)} ${'ours'.padStart(5)} ${'diff'.padStart(5)}  notes`);
  for (const row of results) {
    const ours = row.ours ? `${row.ourStatus}` : 'ERR';
    const note = row.differences.slice(0, 3).join('; ') || 'ok';
    console.log(`  ${row.file.slice(0, 46).padEnd(46)} ${ours.padStart(5)} ${String(row.differences.length).padStart(5)}  ${note}`);
  }
  if (differing.length) {
    console.log('');
    console.log('差异页面（官方 vs 我们）：');
    for (const row of differing.slice(0, 10)) {
      console.log(`  - ${row.file}`);
      console.log(`      官方 ${JSON.stringify(row.official)}`);
      console.log(`      我们 ${JSON.stringify(row.ours)}`);
    }
  }
}

fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, `${JSON.stringify(payload, null, 2)}\n`);
if (!JSON_OUT) console.log(`\n报告已写入 ${path.relative(REPO, OUT)}`);

process.exitCode = STRICT && differing.length ? 1 : 0;
