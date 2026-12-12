#!/usr/bin/env node
/**
 * 组件等价性校验：内容里用到的每个 MDX/JSX 组件，本仓是否真的会渲染它。
 *
 * 背景：官方 md 里的私有组件（例如 `/hardware/` 的 `SectionCardList`）如果没有
 * 本地实现，构建会直接失败；如果被"为了避免失败"悄悄剥掉，页面会静默丢视觉。
 * 这个检查把三种情况分开：
 *
 *   OK    - Docusaurus/Infima/MDX 内置，或有本地实现（`src/theme/MDXComponents.tsx`）
 *   FAIL  - 在剥离登记表里且**没有**替代实现（视觉必然丢失）
 *   FAIL  - 未登记、也没有本地实现，但确实是 JSX 组件（会构建失败或静默丢失）
 *   WARN  - 未知名字（`--strict` 下升级为 FAIL）
 *
 * 用法：
 *   node tools/verify/component-parity.mjs [--json] [--strict]
 *        [--allow Name[,Name]] [--baseline tools/verify/component-parity.baseline.json]
 *        [--roots docs,versioned_docs,hardware]
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pathToFileURL} from 'node:url';
import {isSyncedPath, explainPath} from '../content/render-locale-tree.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');

const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(name);
const option = (name, fallback) => {
  const index = argv.indexOf(name);
  return index >= 0 && argv[index + 1] ? argv[index + 1] : fallback;
};

const JSON_OUT = hasFlag('--json');
const STRICT = hasFlag('--strict');
const ALLOW = new Set(
  String(option('--allow', ''))
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean),
);
const BASELINE_FILE = option('--baseline', path.join(HERE, 'component-parity.baseline.json'));
const REGISTRY_FILE = path.resolve(option('--registry', path.join(HERE, '../sync/stripped-components.mjs')));
const ROOTS = String(option('--roots', 'docs,versioned_docs,hardware'))
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean);

/**
 * 内置组件：Docusaurus / MDX / 浏览器原生里由主题或 MDX provider 提供的名字。
 * 只登记**确实会渲染**的；新增条目要说明来源，避免变成"什么都放行"。
 */
const BUILTIN = new Set([
  // @docusaurus/theme-classic 的 MDX provider
  'Tabs',
  'TabItem',
  'DocCardList',
  'Admonition',
  'CodeBlock',
  'Head',
  'details',
  'summary',
  // MDX 允许的 HTML 内联标签（大写形式偶尔出现在官方 md 里）
  'br',
  'hr',
  'img',
  'kbd',
  'sup',
  'sub',
  'wbr',
]);

/** `src/theme/MDXComponents.tsx` 里注册的名字 + `src/components/*` 的目录名。 */
/**
 * 组件名 -> 实现文件（仓库相对路径）的集合。
 *
 * 只有"名字"是不够的：组件可能实现于 `src/pages/` 或其它**不会同步到语种仓**的
 * 目录，那样 hub 构建正常、语种仓却会因"组件未定义"直接失败。所以这里记录路径，
 * 交给 `isSyncedPath()` 判断是否随代码下发。
 */
function localComponents() {
  const impl = new Map();
  const add = (name, file) => {
    if (!impl.has(name)) impl.set(name, new Set());
    if (file) impl.get(name).add(file);
  };
  const mdx = path.join(REPO, 'src/theme/MDXComponents.tsx');
  if (fs.existsSync(mdx)) {
    const text = fs.readFileSync(mdx, 'utf8');
    const mdxRel = 'src/theme/MDXComponents.tsx';
    // `import X from '<specifier>'` —— 这才是**实现**所在
    const imported = new Set();
    for (const match of text.matchAll(/^import\s+([A-Z][A-Za-z0-9]*)\s+from\s+['"]([^'"]+)['"]/gm)) {
      add(match[1], resolveSpecifier(match[2]));
      imported.add(match[1]);
    }
    // 导出对象里的裸 key（`  ArgTable,`）：没有 import 说明就定义在 MDXComponents 里
    for (const match of text.matchAll(/^\s{2}([A-Z][A-Za-z0-9]*),$/gm)) {
      if (!imported.has(match[1])) add(match[1], mdxRel);
    }
  }
  const componentsDir = path.join(REPO, 'src/components');
  if (fs.existsSync(componentsDir)) {
    for (const entry of fs.readdirSync(componentsDir, {withFileTypes: true})) {
      if (entry.isDirectory()) add(entry.name, `src/components/${entry.name}/index.tsx`);
    }
  }
  return impl;
}

/** 把 `@site/src/...`／`../components/...` 归一成 `src/...` 形式的仓库相对路径。 */
function resolveSpecifier(spec) {
  let rel = String(spec).trim();
  if (rel.startsWith('@site/')) rel = rel.slice('@site/'.length);
  rel = rel.replace(/^\.\//, '');
  if (rel.startsWith('../')) rel = `src/${rel.replace(/^(\.\.\/)+/, '')}`;
  if (!rel.startsWith('src/')) rel = `src/${rel.replace(/^\.\//, '')}`;
  if (!/\.(tsx?|jsx?|css)$/.test(rel)) rel = `${rel}/index.tsx`;
  return rel;
}

function walkMarkdown(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'img', 'assets'].includes(entry.name)) continue;
      walkMarkdown(full, out);
    } else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) {
      out.push(full);
    }
  }
  return out;
}

/**
 * 真正的 JSX 组件标签：
 *   - 自闭合 `<Name ... />`
 *   - 有成对闭合标签 `<Name ...>` … `</Name>`
 * `<MAC>`、`<DIR>` 这类**占位符**（无属性、无闭合）是正文内容，不算组件。
 */
function extractComponents(text) {
  // 行内代码里的 `<MAC>`、`<Office1-public-key>` 是占位符，不是组件。
  const clean = text.replace(/`[^`\n]*`/g, '');
  const found = new Map();
  const add = (name) => found.set(name, (found.get(name) || 0) + 1);
  for (const match of clean.matchAll(/<([A-Z][A-Za-z0-9]*)\b[^>]*?\/>/g)) add(match[1]);
  // 非自闭合：只有存在**真正的闭合标签**才算组件；`<MAC>`、`<PE ASN>` 这类是占位符。
  for (const match of clean.matchAll(/<([A-Z][A-Za-z0-9]*)\b[^>]*>/g)) {
    if (new RegExp(`</${match[1]}\\s*>`).test(clean)) add(match[1]);
  }
  return found;
}

const {STRIPPED_COMPONENTS} = await import(pathToFileURL(REGISTRY_FILE).href);
const stripped = new Map(STRIPPED_COMPONENTS.map((entry) => [entry.name, entry]));
const local = localComponents();
const rows = new Map();

for (const root of ROOTS) {
  for (const file of walkMarkdown(path.join(REPO, root))) {
    const text = fs.readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const [name, count] of extractComponents(text)) {
      const row = rows.get(name) || {name, count: 0, files: []};
      row.count += count;
      if (row.files.length < 5) row.files.push(path.relative(REPO, file));
      rows.set(name, row);
    }
  }
}

function classify(name) {
  if (stripped.has(name)) {
    const entry = stripped.get(name);
    if (entry.replacement && (local.has(entry.replacement) || BUILTIN.has(entry.replacement))) {
      return {status: 'OK', why: `剥离后由 ${entry.replacement} 渲染`};
    }
    if (entry.noVisualImpact) {
      return {status: 'WARN', why: '已登记为"无可见影响"，请人工确认'};
    }
    return {status: 'FAIL', why: '被剥离且没有替代实现（视觉会丢失）'};
  }
  if (BUILTIN.has(name)) return {status: 'OK', why: 'Docusaurus/MDX 内置'};
  if (local.has(name)) {
    const paths = [...local.get(name)];
    const synced = paths.filter((rel) => isSyncedPath(rel));
    if (synced.length) return {status: 'OK', why: `本仓有实现（随代码下发：${synced[0]}）`};
    const why = paths.map((rel) => `${rel}（${explainPath(rel).reason}）`).join('、');
    return {
      status: 'FAIL',
      why: `实现位于不会同步到语种仓的路径：${why}；内容引用它会让语种仓构建失败（组件未定义）`,
    };
  }
  if (ALLOW.has(name)) return {status: 'OK', why: '--allow 放行'};
  return {status: STRICT ? 'FAIL' : 'WARN', why: '未知组件：本仓没有实现'};
}

let baseline = new Set();
if (fs.existsSync(BASELINE_FILE)) {
  try {
    baseline = new Set(JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')).allow || []);
  } catch {
    baseline = new Set();
  }
}

const table = [...rows.values()]
  .map((row) => ({...row, ...classify(row.name)}))
  .map((row) => (row.status === 'FAIL' && baseline.has(row.name) ? {...row, status: 'WARN', why: row.why + '（baseline 抑制）'} : row))
  .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const counts = table.reduce((acc, row) => ({...acc, [row.status]: (acc[row.status] || 0) + 1}), {});

if (JSON_OUT) {
  console.log(JSON.stringify({roots: ROOTS, total: table.length, counts, components: table}, null, 2));
} else {
  console.log(`component-parity: roots=${ROOTS.join(',')} components=${table.length}`);
  console.log(`  ${'component'.padEnd(24)} ${'count'.padStart(6)}  status  reason`);
  for (const row of table) {
    console.log(`  ${row.name.padEnd(24)} ${String(row.count).padStart(6)}  ${row.status.padEnd(6)}  ${row.why}`);
  }
  const failures = table.filter((row) => row.status === 'FAIL');
  if (failures.length) {
    console.log('');
    console.log('FAIL: 以下组件不会渲染，页面会缺内容或直接构建失败：');
    for (const row of failures) {
      console.log(`  - ${row.name} (${row.count} 次，例如 ${row.files[0] || '?'})：${row.why}`);
    }
    console.log('修法：在 src/components/ 提供同名实现并注册到 src/theme/MDXComponents.tsx；');
    console.log('      若确认无视觉影响，登记到 tools/sync/stripped-components.mjs 并写清理由。');
  }
  console.log('');
  console.log(`component-parity: ${counts.OK || 0} ok, ${counts.WARN || 0} warn, ${counts.FAIL || 0} fail`);
}

process.exitCode = (counts.FAIL || 0) > 0 ? 1 : 0;
