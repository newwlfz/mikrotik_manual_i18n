#!/usr/bin/env node
/**
 * 把 `templates/locale-repo/` 渲染成某个语种仓应有的文件内容。
 *
 * 为什么需要它：模板只在 bootstrap 时用一次（`tools/bootstrap/from-release.mjs`），
 * 之后 hub 改 `tools/**`、`pages.yml`、共享 `config/`，语种仓永远收不到。
 * `npm run sync:tools` 能复制 tools，但它是"人工在本地跑"的：没有白名单、
 * 不覆盖 docusaurus.config.ts、不处理 package.json，也不能在 CI 里自动跑。
 *
 * 这里是**同一套占位符语义**的第二个消费者：token 名字、取值规则、路径占位符
 * 都与 `from-release.mjs` 保持一致（那边是发布包渲染器，这边是工作树渲染器），
 * 新增 token 时两处必须一起改 —— `work/sync-locale-code/` 的夹具会用真实
 * 语种仓的文件逐字节比对来兜底。
 *
 * 纯函数、无网络、无文件系统副作用（除了读模板），所以 node 可以直接 import 做单测。
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import YAML from 'yaml';
import localeRegistry from './locales.js';

/** 与 `from-release.mjs#NAMES` 相同的 token 集合。 */
export const TOKEN_NAMES = [
  'LOCALE',
  'LOCALE_LABEL',
  'SLUG',
  'REPO',
  'BASE_URL',
  'SITE',
  'SITE_ORIGIN',
  'HUB_REPO',
  'HUB_BASE_URL',
  'ASSET_ORIGIN',
  'LOCALE_ENV',
];

const PLACEHOLDER = /\{\{[A-Za-z0-9_]+\}\}/;
/** GitHub Actions 表达式 `${{ ... }}` 与模板里的字面量 `{{PLACEHOLDER}}` 都不是 token。 */
const GH_EXPR_RE = /\$\{\{[\s\S]*?\}\}/g;
const LOOKALIKE_LITERALS = ['{{' + 'PLACEHOLDER' + '}}'];

/**
 * 任意层级都不参与同步的目录：依赖与 VCS 元数据。
 *
 * 注意 `build/` 与 `.docusaurus/` **只在模板根**被忽略（见 `walk`）：`tools/build/`
 * 是合法源码，早期把它当任意层级的产物目录跳过，导致 6 个文件永远不同步，
 * 在两个语种仓里表现为 orphan。`tools/bootstrap/from-release.mjs` 的注释本来就写着
 * "build/.docusaurus 只看仓库根"，这里对齐。
 */
const IGNORED_ANYWHERE = new Set(['node_modules', '.git']);
/** 只在**模板根**忽略的构建产物目录。 */
const IGNORED_AT_ROOT = new Set(['build', '.docusaurus']);

/**
 * **同步白名单**：只有命中的路径才会被写到语种仓。
 *
 * 这里的取舍是"谁该由 hub 统一维护"：
 *   - `tools/**`            工具链，所有语种必须同版本，否则行为分叉；
 *   - `pages.yml`/`kick.yml` 流水线定义（语种差异全部走 `{{...}}` 与 `locales.json`）；
 *   - `config/` 的共享部分  翻译策略、术语策略、profile、语言变体表；
 *   - `src/lib`、`src/clientModules`、`docusaurus.config.ts`、`tsconfig.json`
 *                          站点代码；
 *   - `package.json`        只合并 dependencies/scripts（见 `mergePackageJson`）。
 */
export const INCLUDE_RULES = [
  {test: (rel) => rel.startsWith('tools/'), reason: 'toolchain'},
  {test: (rel) => rel === '.github/workflows/pages.yml', reason: 'pipeline'},
  {test: (rel) => rel === '.github/workflows/kick.yml', reason: 'pipeline'},
  {test: (rel) => rel.startsWith('config/locale-profiles/'), reason: 'locale profiles'},
  {test: (rel) => rel === 'config/locales/aliases.yml', reason: 'variant table'},
  {test: (rel) => rel.startsWith('config/translation-patches/'), reason: 'translation patches'},
  {
    test: (rel) =>
      [
        'config/cli-labels.yml',
        'config/code-fence-languages.yml',
        'config/compliance-headings.yml',
        'config/english-only-blocks.yml',
        'config/dead-asset-refs.yml',
        'config/force-translate.yml',
        'config/known-translations.yml',
        'config/policy-blocks.yml',
        'config/table-headers.yml',
        'config/technical-headings.yml',
        'config/translation.yml',
        'config/translation-exclusions.yml',
      ].includes(rel),
    reason: 'shared config',
  },
  // 组件与主题是**渲染能力**，不是本地化定制：内容里出现 `<SectionCardList />`
  // 而语种仓没有这份实现时，语种仓构建会直接失败（组件未定义）。所以它们必须
  // 随代码同步下发，而不是留在 hub。
  {test: (rel) => rel.startsWith('src/components/'), reason: 'site code (renders content)'},
  {test: (rel) => rel.startsWith('src/theme/'), reason: 'site code (renders content)'},
  {test: (rel) => rel.startsWith('src/lib/'), reason: 'site code'},
  {test: (rel) => rel.startsWith('src/clientModules/'), reason: 'site code'},
  {test: (rel) => rel === 'docusaurus.config.ts', reason: 'site config'},
  {test: (rel) => rel === 'tsconfig.json', reason: 'site config'},
  {test: (rel) => rel === 'package.json', reason: 'dependencies + scripts (merged)'},
];

/**
 * **绝不同步**：命中即跳过，即使它在模板里存在、即使上面某条规则也命中。
 * 这些路径要么是语种仓自己的数据，要么是本地产物。
 */
export const EXCLUDE_RULES = [
  {test: (rel) => rel.startsWith('i18n/'), reason: '翻译产物归语种仓'},
  {test: (rel) => rel.startsWith('state/'), reason: '运行期状态归语种仓'},
  {test: (rel) => rel.startsWith('docs/'), reason: '内容是语种仓的产出'},
  {test: (rel) => rel.startsWith('versioned_docs/'), reason: '内容是语种仓的产出'},
  {test: (rel) => rel.startsWith('versioned_sidebars/'), reason: '内容是语种仓的产出'},
  {test: (rel) => rel.startsWith('config/glossary/'), reason: '术语表按语种维护'},
  {test: (rel) => rel === 'locales.json', reason: '登记表属于 hub'},
  {test: (rel) => rel === 'README.md' || rel === 'TRANSLATION.md', reason: '本地化文档'},
  {test: (rel) => rel === 'sidebars.ts' || rel === 'sidebars-hardware.ts', reason: '站点结构由语种仓决定'},
  {test: (rel) => rel === 'versions.json', reason: '版本由内容同步决定'},
  {test: (rel) => rel.startsWith('src/pages/'), reason: '页面含本地文案'},
  {test: (rel) => rel.startsWith('src/css/'), reason: '样式含本地化字体与配色'},
  {test: (rel) => rel.startsWith('src/remark/') || rel.startsWith('src/prism/'), reason: '插件随内容走'},
  {test: (rel) => rel.startsWith('work/'), reason: '本地工作目录'},
];

/**
 * `true` 表示这个 hub 相对路径应当同步。
 *
 * 导出规则本身（`INCLUDE_RULES`/`EXCLUDE_RULES`）与 `isSyncedPath`，是为了让
 * `tools/verify/component-parity.mjs` 复用**同一份**白名单，而不是各自维护一套
 * 正则：组件实现只要不在同步范围内，就必须在验证阶段被拦下。
 */
export function shouldSync(rel) {
  const normalized = String(rel).replace(/\\/g, '/');
  for (const rule of EXCLUDE_RULES) if (rule.test(normalized)) return false;
  return INCLUDE_RULES.some((rule) => rule.test(normalized));
}

/** `shouldSync` 的同义函数名：判断某路径是否会下发到语种仓。 */
export const isSyncedPath = shouldSync;

/** 解释某条路径的去留，用于 fixture 与 summary。 */
export function explainPath(rel) {
  const normalized = String(rel).replace(/\\/g, '/');
  const excluded = EXCLUDE_RULES.find((rule) => rule.test(normalized));
  if (excluded) return {sync: false, reason: excluded.reason};
  const included = INCLUDE_RULES.find((rule) => rule.test(normalized));
  if (included) return {sync: true, reason: included.reason};
  return {sync: false, reason: 'not whitelisted'};
}

/**
 * 由 `locales.json` 的一个条目推导 token。
 *
 * `hub` 取默认语种（en）那一条：它的 `repo`/`baseUrl`/`site` 就是 hub 自己的地址，
 * 所以不需要在 `locales.json` 里再抄一份。
 */
export function resolveTokens({locale, entry, hubEntry}) {
  const site = new URL(entry.site);
  const tokens = {
    LOCALE: locale,
    LOCALE_LABEL: entry.label,
    SLUG: entry.slug || locale.toLowerCase().replace(/-/g, '_'),
    REPO: entry.repo,
    BASE_URL: entry.baseUrl,
    SITE: entry.site,
    SITE_ORIGIN: site.origin,
    HUB_REPO: hubEntry.repo,
    HUB_BASE_URL: hubEntry.baseUrl,
    // The shared asset origin is the hub's **base address**, not its origin:
    // the hub is a project site under `hubEntry.baseUrl`, so `https://host`
    // alone makes every `/img/…` and `/assets/files/…` URL 404. One normalizer
    // with `release-skeleton.mjs` / `add-locale.mjs` (trailing slash only).
    ASSET_ORIGIN: localeRegistry.normalizeSiteUrl(hubEntry.site),
    LOCALE_ENV: locale.split('-')[0].toUpperCase().replace(/[^A-Z0-9]+/g, '_'),
  };
  for (const name of TOKEN_NAMES) {
    if (!tokens[name] || /\s/.test(String(tokens[name]))) {
      throw new Error(`placeholder ${name} has an empty or whitespace-containing value`);
    }
  }
  return tokens;
}

/**
 * 先把"长得像 token 但其实不是"的东西屏蔽掉：
 *   - `${{ ... }}`（GitHub Actions 表达式，页面与 workflow 里大量存在）；
 *   - 模板自带的自测字面量 `{{PLACEHOLDER}}`（`tools/translate/readme.mjs` 用它
 *     验证渲染器会不会误伤）。
 * 与 `from-release.mjs#shieldLiterals` 同一套做法：占位替换 → 还原。
 */
function shieldLiterals(text) {
  const saved = [];
  const shield = (match) => {
    const token = `@@SYNC_LITERAL_${saved.length}@@`;
    saved.push(match);
    return token;
  };
  let shielded = text.replace(GH_EXPR_RE, shield);
  for (const literal of LOOKALIKE_LITERALS) {
    if (shielded.includes(literal)) shielded = shielded.split(literal).join(shield(literal));
  }
  return {
    text: shielded,
    restore: (rendered) => {
      let result = rendered;
      saved.forEach((original, index) => {
        const token = `@@SYNC_LITERAL_${index}@@`;
        if (result.includes(token)) result = result.split(token).join(original);
      });
      return result;
    },
  };
}

/** 替换 `text` 里的双花括号 token；未知名字直接报错（与 from-release 一致）。 */
export function renderText(text, tokens, where = 'template') {
  const shielded = shieldLiterals(text);
  const replaced = shielded.text.replace(/\{\{([A-Za-z0-9_]+)\}\}/g, (match, name) => {
    if (!Object.prototype.hasOwnProperty.call(tokens, name)) {
      throw new Error(`${where} uses the unknown placeholder ${match}`);
    }
    return String(tokens[name]);
  });
  const leftover = PLACEHOLDER.exec(replaced);
  if (leftover) throw new Error(`${where} left ${leftover[0]} unexpanded`);
  return shielded.restore(replaced);
}

function walk(dir, base = dir, out = []) {
  const atRoot = path.resolve(dir) === path.resolve(base);
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (IGNORED_ANYWHERE.has(entry.name)) continue;
    if (atRoot && IGNORED_AT_ROOT.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, base, out);
    } else if (entry.isFile()) {
      out.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out;
}

/**
 * 渲染整棵树。
 *
 * @returns {{files: Array<{path: string, content: Buffer}>, skipped: Array<{path: string, reason: string}>}}
 */
export function renderTree(templateDir, tokens) {
  const files = [];
  const skipped = [];
  for (const rel of walk(templateDir).sort()) {
    const decision = explainPath(rel);
    if (!decision.sync) {
      skipped.push({path: rel, reason: decision.reason});
      continue;
    }
    const renderedPath = renderText(rel, tokens, rel);
    const raw = fs.readFileSync(path.join(templateDir, rel));
    // 二进制文件原样拷贝；文本才做占位符替换。
    if (raw.includes(0)) {
      files.push({path: renderedPath, content: raw});
      continue;
    }
    files.push({path: renderedPath, content: Buffer.from(renderText(raw.toString('utf8'), tokens, rel), 'utf8')});
  }
  return {files, skipped};
}

/**
 * `package.json` 的确定性合并规则：
 *   - `dependencies` / `devDependencies` / `scripts` / `engines`：**hub 赢**；
 *   - 其它顶层字段：**本地赢**（语种仓可以加自己的字段，不会被抹掉）；
 *   - 本地独有的依赖/脚本键保留（本地补丁不会丢）。
 */
export function mergePackageJson(localText, renderedText) {
  const local = JSON.parse(localText);
  const rendered = JSON.parse(renderedText);
  const merged = {...local};
  for (const section of ['dependencies', 'devDependencies', 'scripts', 'engines']) {
    if (!rendered[section] && !local[section]) continue;
    merged[section] = {...(local[section] || {}), ...(rendered[section] || {})};
  }
  return `${JSON.stringify(merged, null, 2)}\n`;
}

/**
 * `config/translation-exclusions.yml` 的确定性合并规则：
 *   - 规则、source/overlay 前缀与 reason 以 hub 模板为准（上游结构变化会下发）；
 *   - `preserved_labels[].expected` 是语种自己的译文，**本地非空值优先**。
 *
 * 这样共享的排除规则能随 sync-locale-code 更新，而各语种已填好的侧边栏标签
 * 不会被模板里的空值覆盖；注释与模板格式由 yaml Document 保留。
 */
export function mergeTranslationExclusions(localText, renderedText) {
  const local = YAML.parse(localText) || {};
  const templateDoc = YAML.parseDocument(renderedText);
  if (templateDoc.errors.length) return renderedText;
  const expected = new Map();
  for (const rule of Array.isArray(local.exclusions) ? local.exclusions : []) {
    for (const label of Array.isArray(rule?.preserved_labels) ? rule.preserved_labels : []) {
      if (!rule?.id || !label?.key || typeof label.expected !== 'string' || !label.expected.trim()) continue;
      expected.set(`${rule.id}\u0000${label.key}`, label.expected);
    }
  }
  const exclusions = templateDoc.get('exclusions');
  if (YAML.isSeq(exclusions)) {
    for (const rule of exclusions.items) {
      if (!YAML.isMap(rule)) continue;
      const id = rule.get('id');
      const labels = rule.get('preserved_labels');
      if (!YAML.isSeq(labels)) continue;
      for (const label of labels.items) {
        if (!YAML.isMap(label)) continue;
        const key = label.get('key');
        const value = expected.get(`${id}\u0000${key}`);
        if (value) label.set('expected', value);
      }
    }
  }
  return templateDoc.toString({lineWidth: 0});
}

/** CLI：给一次渲染结果做自检（不写任何目标仓）。 */
function main(argv) {
  const args = argv.slice(2);
  const flag = (name, fallback = null) => {
    const at = args.indexOf(`--${name}`);
    return at === -1 ? fallback : args[at + 1];
  };
  const templateDir = path.resolve(flag('template', path.join(path.dirname(fileURLToPath(import.meta.url)), '../../templates/locale-repo')));
  const localesFile = path.resolve(flag('locales', path.join(path.dirname(fileURLToPath(import.meta.url)), '../../locales.json')));
  const locale = flag('locale');
  if (!locale) {
    console.error('usage: render-locale-tree.mjs --locale zh-Hans [--template DIR] [--locales FILE] [--json]');
    process.exit(2);
  }
  const registry = JSON.parse(fs.readFileSync(localesFile, 'utf8'));
  const entry = registry.locales[locale];
  if (!entry) {
    console.error(`unknown locale: ${locale}`);
    process.exit(2);
  }
  const hubEntry = registry.locales[registry.default || 'en'];
  const tokens = resolveTokens({locale, entry, hubEntry});
  const {files, skipped} = renderTree(templateDir, tokens);
  if (args.includes('--json')) {
    process.stdout.write(`${JSON.stringify({locale, tokens, files: files.map((f) => f.path), skipped}, null, 2)}\n`);
    return;
  }
  console.log(`[render] ${locale}: ${files.length} files, ${skipped.length} skipped`);
  for (const file of files.slice(0, 5)) console.log(`  sync ${file.path}`);
  console.log('  ...');
  for (const entrySkipped of skipped.slice(0, 5)) console.log(`  skip ${entrySkipped.path} (${entrySkipped.reason})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main(process.argv);
}
