#!/usr/bin/env node
/**
 * `npm run export:base` / `npm run verify:base` — the single source of truth for
 * "what a fresh English repository needs".
 *
 * The failure this prevents: a rebuild that silently drops the files which make
 * the site autonomous (the heartbeat workflow and its lease file, the locale
 * kick workflow, the locale chain state, the drift gate). Those are small, easy
 * to miss in a hand-written copy, and their absence only shows up days later as
 * "the chain stopped and nobody restarted it".
 *
 * Two lists live here and nowhere else:
 *   * what is copied (toolchain, templates, config, workflows, root files);
 *   * what is generated instead (content roots, versions, sidebar, locale list).
 *
 * Usage:
 *   node tools/content/export-base.mjs --out ../base
 *   node tools/content/export-base.mjs --out ../base --from origin/main
 *   node tools/content/export-base.mjs --verify ../base
 *   node tools/content/export-base.mjs --verify --json
 *
 * Exit 0 = ok, 1 = verification failure, 2 = usage error.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');

// ---------------------------------------------------------------------------
// The manifest. Anything not listed here is NOT part of the base.
// ---------------------------------------------------------------------------

/** Directories copied in full (every file underneath, minus EXCLUDE). */
const MANIFEST_DIRS = [
  'templates/locale-repo', // the locale skeleton; bootstrap packages this tree
  'tools', // sync / translate / content / verify / ci
  'config', // upstream, translation, glossaries, locale profiles
  'src', // Docusaurus theme
  'guides', // operator documentation
  'corrections', // reviewed translation corrections (input to the overlays)
  'hub-docs', // hub-owned documentation pages
];

/**
 * 目录**按现有文件全量展开**（不写死文件名）。
 *
 * 硬编码文件名必然漏：`.github/workflows/` 曾经只列了 5 个，于是
 * `sync-locale-code.yml` 与 `sync-llm-config.yml` 从来没进过 base —— 重建后的
 * hub 会少掉整条代码同步与 LLM 配置传播链路，而且没有任何测试会报错。
 *
 * 规则：新增一个 workflow 不需要改这里，导出自动包含；`--verify` 会拿导出结果
 * 和 git ref 里的实际集合比对，少一个就 FAIL。
 *
 * 只放**目录**：`state/` 这类运行期状态不放进来（见下方 `MANIFEST_FILES` 的说明）。
 */
const MANIFEST_DIR_EXPANSIONS = ['.github/workflows'];

/**
 * 校验用：这些 workflow 少了任何一个，base 都是坏的。
 *
 * 它只用于 `--verify`（和导出后的自检），**不参与文件枚举** —— 枚举靠目录展开，
 * 所以这里漏列不会导致漏导，只会导致漏检查。
 */
const REQUIRED_WORKFLOWS = [
  'sync.yml',
  'pages.yml',
  'bootstrap-locales.yml',
  'release-skeleton.yml',
  'heartbeat.yml',
  'sync-locale-code.yml',
  'sync-llm-config.yml',
];


/**
 * `state/heartbeat.json` 的**重置态**。
 *
 * 直接照搬旧仓的文件会把活跃租约带进新仓：`lease_until` 在未来、`owner` 指向一个
 * 早已结束的 run。新仓第一次心跳读到"租约被他人持有"就 `return`，最长 35 分钟
 * 不自启 —— 而且每轮都可能再看到，看起来像"心跳坏了"。
 *
 * 字段来自 `.github/workflows/heartbeat.yml` 实际读写的那些（`schema`、`owner`、
 * `owner_generation`、`lease_until`、`acquired_at`、`updated_at`、`resumed`、
 * `handed_off_by`、`dispatches`、`rounds`、`generation`、`last_run_id`、
 * `handed_off_at`、`last_llm_sync`、`last_llm_dispatch`），一个不多一个不少。
 */
const HEARTBEAT_RESET = {
  schema: 1,
  owner: null,
  owner_generation: 0,
  lease_until: 0,
  acquired_at: null,
  updated_at: null,
  resumed: false,
  handed_off_by: null,
  dispatches: {},
  rounds: 0,
  generation: 0,
  last_run_id: null,
  handed_off_at: null,
  last_llm_sync: null,
  // 上一次 LLM 配置同步**派发**的时刻（尝试节流用）；成功时间另记 last_llm_sync。
  last_llm_dispatch: null,
  // 心跳每天派发一次 `sync.yml`，这里记上次的时间戳（缺失时心跳回退查最近一次 run）。
  last_upstream_sync: null,
  // 每轮结束写一次（`heartbeat.yml`）；重置态给 null，而不是留空字段。
  last_round: null,
};

/**
 * `state/fidelity.json` 的**重置态**。
 *
 * 这个文件记录"最近一次抽样"，字段由 `tools/verify/fidelity-sample.mjs` 写入、
 * `heartbeat.yml` 读取（`checked_at` 为 null 表示从未抽样 → 心跳立即派发一次）。
 * 照搬旧仓的值会让新仓以为"刚抽过"，于是头 24 小时不巡检。
 */
const FIDELITY_RESET = {
  schema: 1,
  checked_at: null,
  seed: null,
  origin: null,
  sampled: 0,
  differing: 0,
  results: [],
};

/**
 * `state/llm-config.json` 的**重置态**。
 *
 * `heartbeat.yml` 用 `readPublicJson()` 读它（缺失/损坏 → null），再交给
 * `shouldSyncLlm()`：空指纹走 `if (!stored) return {dispatch: true, reason: 'no-state'}`，
 * `updated_at: null` 走 `no-updated-at`。所以"从未同步过"的形状就是指纹与时间都为
 * null；照搬旧仓的指纹会让新仓以为"配置已经推过"，24 小时内不再传播 hub 的配置。
 */
const LLM_CONFIG_RESET = {
  schema: 1,
  fingerprint: null,
  updated_at: null,
  repos: {},
  dry_run: false,
  last_failure: null,
};

/**
 * `state/locale-code.json` 的**重置态**。
 *
 * `sync-locale-code.yml` 只在推送失败时回退读 `previous.hub_sha` / `previous.updated_at`，
 * 成功时整体重写；两者为 null 即"从未同步过"，不会让新仓误以为代码已对齐到某个 hub 提交。
 */
const LOCALE_CODE_RESET = {
  schema: 1,
  hub_sha: null,
  updated_at: null,
  repos: {},
  last_failure: null,
};

/** `state/` 下需要导出、并且必须写成重置态的文件。 */
const STATE_FILES = {
  'state/heartbeat.json': HEARTBEAT_RESET,
  'state/fidelity.json': FIDELITY_RESET,
  'state/llm-config.json': LLM_CONFIG_RESET,
  'state/locale-code.json': LOCALE_CODE_RESET,
};


/**
 * Files copied verbatim.
 *
 * 这里只放**单文件**。`state/` 下的运行态文件由 `STATE_FILES` 白名单统一写成
 * **重置态**（心跳租约必须重置，否则新仓第一次运行会误判"有人持锁"；指纹与
 * 同步提交同理，照搬只会带来过期状态）。
 */
const MANIFEST_FILES = [
  ...Object.keys(STATE_FILES),
  'package.json',
  'package-lock.json',
  'docusaurus.config.ts',
  'tsconfig.json',
  '.gitignore',
  '.gitattributes',
  '.npmrc',
  '.env.local.example',
  'README.md',
  'ARCHITECTURE.md',
  'TRANSLATION.md',
];

/** Copied when present, but not required: operator-facing extras. */
const OPTIONAL_FILES = ['AGENTS.md', 'CHANGELOG.md', 'LICENSE'];

/** 判断一个 heartbeat 状态是不是重置态（供 `--verify` 与单测用）。 */
function isHeartbeatReset(value) {
  if (!value || typeof value !== 'object') return false;
  const checks = [
    ['owner', (v) => v === null],
    ['lease_until', (v) => Number(v) === 0],
    ['generation', (v) => Number(v) === 0],
    ['rounds', (v) => Number(v) === 0],
    ['last_run_id', (v) => v === null],
    ['last_llm_sync', (v) => v === null || v === undefined],
    ['last_llm_dispatch', (v) => v === null || v === undefined],
    ['dispatches', (v) => v && typeof v === 'object' && Object.keys(v).length === 0],
  ];
  return checks.every(([key, ok]) => ok(value[key]));
}

/** Files written as skeletons instead of copied (see SKELETONS). */
const SKELETON_PATHS = ['locales.json', 'sidebars.ts', 'sidebars-hardware.ts', 'versions.json'];

/**
 * Never copied: regenerated by `npm run sync` / `npm run sidebar:crawl`, or
 * local state. Copying them would either bloat the base or leak a machine's
 * state into a new repository.
 */
const EXCLUDE_PREFIXES = [
  'docs/',
  'versioned_docs/',
  'static/',
  'upstream/',
  'data/',
  'blog/',
  'changelog/',
  'hardware/',
  'i18n/',
  'versioned_sidebars/', // paired with versioned_docs; the skeleton ships versions.json = []
  'reports/',
  'build/',
  '.docusaurus/',
  '.generated/',
  'node_modules/',
  'work/',
  '.git/',
  '.env.local',
  'state/', // 运行态目录；`STATE_FILES` 白名单里的文件例外（导出为重置态）
];

const SKELETON_MARKER = 'BASE-SKELETON';

// ---------------------------------------------------------------------------
// Skeletons
// ---------------------------------------------------------------------------

/**
 * The en-only skeleton `locales.json`.
 *
 * It must name the real repository: a fresh repository copies this file and the
 * Docusaurus config derives `baseUrl`/`site` from it, so a literal `OWNER/...`
 * would publish at `https://OWNER.github.io/...`. The identity comes from the
 * git remote, or from `--owner`/`--repo`.
 */
function localesSkeleton({owner, repo}) {
  const baseUrl = `/${repo}/`;
  const document = {
    default: 'en',
    locales: {
      en: {
        label: 'English',
        available: true,
        repo: `${owner}/${repo}`,
        baseUrl,
        site: `https://${owner}.github.io${baseUrl}`,
        siteTitle: 'RouterOS Manual',
        tagline: 'MikroTik RouterOS documentation, hardware guides, news and CLI reference',
      },
    },
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

/**
 * `owner/repo` of this checkout, from `git remote get-url origin`.
 *
 * `--owner` and `--repo` win when both are given (a worktree or a CI checkout
 * whose remote is not the publishing repository). Without a usable remote the
 * export fails on purpose: a placeholder repository produces a site that cannot
 * publish, and the failure is far cheaper here than after a release.
 */
function remoteIdentity({owner = null, repo = null} = {}) {
  if (owner && repo) return {owner, repo};
  let url = '';
  try {
    url = execFileSync('git', ['-C', REPO, 'remote', 'get-url', 'origin'], {encoding: 'utf8'}).trim();
  } catch (error) {
    throw new Error(`cannot read the git remote (${error.message}); pass --owner and --repo`);
  }
  const match = /^(?:https?:\/\/[^/]*github\.com\/|git@[^:]*github\.com:)([^/]+)\/([^/]+?)(?:\.git)?\/?$/i.exec(url);
  if (!match) {
    throw new Error(`cannot derive owner/repo from origin remote "${url}"; pass --owner and --repo`);
  }
  return {owner: owner || match[1], repo: repo || match[2]};
}

const SIDEBARS_SKELETON = `// ${SKELETON_MARKER}: written by tools/content/export-base.mjs.
//
// A fresh repository has no content yet, and a generated sidebar would point at
// doc ids that do not exist, which fails the build. This empty config builds;
// the first \`npm run sync\` brings the docs and \`npm run sidebar:crawl\`
// regenerates the real sidebar from the live navigation.
import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {};

export default sidebars;
`;

/**
 * `versions.json` 的默认内容是 `[]`：基础数据里没有 `versioned_docs/`，
 * 列出版本会让首次构建找不到目录而失败。
 *
 * 代价是**归档版本不会自动出现**：`sync` 的 `archivedVersions()` 只读这个文件，
 * 空数组意味着冷启动不会抓取 `versioned_docs/version-7.24`，
 * 站点会静默地变成"只有当前版本"。
 *
 * 想保留归档，用 `--archives 7.24` 显式声明；此时必须**先跑 sync 再构建**，
 * 否则 `pages.yml` 会因为 `versioned_docs/version-7.24` 不存在而失败。
 */
/**
 * Hardware sidebar —— **生成**，不从 tree 复制。
 *
 * 旧版是"按旧内容树写出的具体 doc id 列表"：内容一刷新（每个分类多出
 * `<category>/<category>.md` 概览页），列表里没有这些 id，Docusaurus 就在
 * `/hardware/<category>` 上报 `cant find current sidebar in context`，整站构建失败。
 * `hardware/<category>/_category_.json` 已带 label/position/link，autogenerated
 * 足够用，而且与页面清单解耦。
 */
const HARDWARE_SIDEBARS_SKELETON = `// ${SKELETON_MARKER}: written by tools/content/export-base.mjs.
//
// Autogenerated from the hardware docs tree: _category_.json supplies labels,
// positions and category links, so this file never depends on a page inventory.
import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  hardware: [{type: 'autogenerated', dirName: '.'}],
};

export default sidebars;
`;

function versionsSkeleton(archives) {
  return `${JSON.stringify(archives, null, 2)}\n`;
}

function skeletonsFor(identity, archives = []) {
  return {
    'locales.json': localesSkeleton(identity),
    'sidebars.ts': SIDEBARS_SKELETON,
    'sidebars-hardware.ts': HARDWARE_SIDEBARS_SKELETON,
    'versions.json': versionsSkeleton(archives),
  };
}

// ---------------------------------------------------------------------------
// Sources: working tree or a git ref
// ---------------------------------------------------------------------------

function listFromWorktree() {
  const files = new Set();
  for (const dir of MANIFEST_DIRS) {
    const abs = path.join(REPO, dir);
    if (!fs.existsSync(abs)) continue;
    const walk = (relative) => {
      for (const entry of fs.readdirSync(path.join(REPO, relative), {withFileTypes: true})) {
        const rel = `${relative}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.isFile()) files.add(rel);
      }
    };
    walk(dir);
  }
  for (const dir of MANIFEST_DIR_EXPANSIONS) {
    const abs = path.join(REPO, dir);
    if (!fs.existsSync(abs)) continue;
    for (const entry of fs.readdirSync(abs, {withFileTypes: true})) {
      if (entry.isFile()) files.add(`${dir}/${entry.name}`);
    }
  }
  for (const file of [...MANIFEST_FILES, ...OPTIONAL_FILES]) {
    if (fs.existsSync(path.join(REPO, file))) files.add(file);
  }
  return files;
}

function listFromRef(ref) {
  const out = execFileSync('git', ['-C', REPO, 'ls-tree', '-r', '--name-only', ref], {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  const all = out.split('\n').filter(Boolean);
  const files = new Set();
  for (const file of all) {
    if (MANIFEST_FILES.includes(file) || OPTIONAL_FILES.includes(file)) {
      files.add(file);
      continue;
    }
    if (MANIFEST_DIRS.some((dir) => file.startsWith(`${dir}/`))) files.add(file);
    else if (MANIFEST_DIR_EXPANSIONS.some((dir) => file.startsWith(`${dir}/`))) files.add(file);
  }
  return files;
}

function readFromRef(ref, file) {
  return execFileSync('git', ['-C', REPO, 'show', `${ref}:${file}`], {
    maxBuffer: 256 * 1024 * 1024,
  });
}

const isExcluded = (file) =>
  EXCLUDE_PREFIXES.some((prefix) => (prefix.endsWith('/') ? file.startsWith(prefix) : file === prefix)) &&
  // `state/` 整体排除，但白名单里的运行态文件要带上（导出时写重置态）。
  !Object.hasOwn(STATE_FILES, file);

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function exportBase({out, ref, identity, archives: archivesArg = ''}) {
  // `--archives 7.25,7.24` 与 `--archives 7.25 --archives 7.24` 等价；
  // 去重后按版本号**降序**写，较新的在前（与项目既有 versions.json 一致）。
  const requested = String(archivesArg ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  for (const version of requested) {
    if (!/^\d+\.\d+$/.test(version)) {
      console.error(`--archives: "${version}" is not a version number like 7.24`);
      process.exit(2);
    }
  }
  const archives = [...new Set(requested)].sort((a, b) =>
    b.localeCompare(a, undefined, {numeric: true}),
  );
  if (archives.length !== requested.length) {
    console.error(`--archives: duplicates removed (${requested.join(',')} -> ${archives.join(',')})`);
  }
  const skeletons = skeletonsFor(identity, archives);
  const files = ref ? listFromRef(ref) : listFromWorktree();
  const kept = [...files].filter((file) => !isExcluded(file)).sort();
  fs.mkdirSync(out, {recursive: true});
  let bytes = 0;
  for (const file of kept) {
    // `state/heartbeat.json` 写成**重置态**，不照搬旧仓的活跃租约：
    // 照搬会让新仓第一次心跳以为"租约被他人持有"而直接退出。
    // `state/` 下的文件写**重置态**，不照搬运行值：heartbeat 的活跃租约会让新仓
    // 心跳直接退出，fidelity 的旧时间戳会让新仓 24 小时内不巡检。
    const buffer = STATE_FILES[file]
      ? Buffer.from(`${JSON.stringify(STATE_FILES[file], null, 2)}\n`, 'utf8')
      : ref
        ? readFromRef(ref, file)
        : fs.readFileSync(path.join(REPO, file));
    const target = path.join(out, file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, buffer);
    bytes += buffer.length;
  }
  for (const [file, content] of Object.entries(skeletons)) {
    const target = path.join(out, file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, content);
    bytes += Buffer.byteLength(content);
  }
  return {files: kept.length + Object.keys(skeletons).length, bytes, copied: kept.length, skeletons: Object.keys(skeletons)};
}

function verifyBase(dir, {ref = 'origin/main'} = {}) {
  const missing = [];
  const skeletonProblems = [];
  for (const file of [...MANIFEST_FILES, ...SKELETON_PATHS]) {
    if (!fs.existsSync(path.join(dir, file))) missing.push(file);
  }
  // Directories: require at least one file and the files the flow actually needs.
  const requiredDirs = {
    'templates/locale-repo': [
      'templates/locale-repo/.github/workflows/pages.yml',
      'templates/locale-repo/.github/workflows/kick.yml',
      'templates/locale-repo/state/chain.json',
      'templates/locale-repo/tools/bootstrap/from-release.mjs',
      'templates/locale-repo/tools/translate/lib/provider.mjs',
    ],
    tools: ['tools/content/publish.mjs', 'tools/sync/index.mjs', 'tools/verify/tools-drift.mjs'],
    config: ['config/upstream.yml', 'config/translation.yml'],
  };
  for (const [name, files] of Object.entries(requiredDirs)) {
    if (!fs.existsSync(path.join(dir, name))) {
      missing.push(`${name}/ (directory)`);
      continue;
    }
    for (const file of files) if (!fs.existsSync(path.join(dir, file))) missing.push(file);
  }

  const localesPath = path.join(dir, 'locales.json');
  if (fs.existsSync(localesPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(localesPath, 'utf8'));
      const slugs = Object.keys(data.locales || {});
      if (data.default !== 'en' || slugs.length !== 1 || slugs[0] !== 'en') {
        skeletonProblems.push(`locales.json is not the en-only skeleton (default=${data.default}, locales=${slugs.join(',')})`);
      }
      const en = (data.locales || {}).en || {};
      if (/OWNER/i.test(String(en.repo || '')) || /OWNER/i.test(String(en.site || ''))) {
        skeletonProblems.push(`locales.json still carries the OWNER placeholder (repo=${en.repo}, site=${en.site})`);
      }
    } catch (error) {
      skeletonProblems.push(`locales.json is not valid JSON: ${error.message}`);
    }
  }

  const hardwareSidebarPath = path.join(dir, 'sidebars-hardware.ts');
  if (!fs.existsSync(hardwareSidebarPath)) {
    skeletonProblems.push('sidebars-hardware.ts is missing (docusaurus.config.ts points at it)');
  } else {
    const text = fs.readFileSync(hardwareSidebarPath, 'utf8');
    if (!/type:\s*'autogenerated'/.test(text) || !/dirName:\s*'\.'/.test(text)) {
      skeletonProblems.push('sidebars-hardware.ts is not autogenerated: a doc-id list drifts from the hardware tree and breaks /hardware/<category>');
    }
    if (/"[a-z0-9-]+\/[a-z0-9-]+"/.test(text)) {
      skeletonProblems.push('sidebars-hardware.ts still lists concrete doc ids; export it as the autogenerated skeleton');
    }
  }

  const sidebarsPath = path.join(dir, 'sidebars.ts');
  if (fs.existsSync(sidebarsPath)) {
    const text = fs.readFileSync(sidebarsPath, 'utf8');
    if (!text.includes(SKELETON_MARKER) || !/SidebarsConfig\s*=\s*\{\s*\}/.test(text)) {
      skeletonProblems.push('sidebars.ts is not the skeleton (expected the BASE-SKELETON marker and an empty config)');
    }
  }

  const versionsFile = path.join(dir, 'versions.json');
  let declaredArchives = [];
  try { declaredArchives = JSON.parse(fs.readFileSync(versionsFile, 'utf8')); } catch { declaredArchives = []; }
  if (fs.existsSync(path.join(dir, 'versioned_sidebars')) && !(Array.isArray(declaredArchives) && declaredArchives.length)) {
    skeletonProblems.push('versioned_sidebars/ is present but versions.json is empty; exclude it (it is paired with versioned_docs)');
  }
  // 归档版本文档目录同样由 sync 生成；base 里出现它们说明导出混入了本地状态。

  const versionsPath = path.join(dir, 'versions.json');
  if (fs.existsSync(versionsPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(versionsPath, 'utf8'));
      // `[]` 是默认骨架；`--archives 7.24` 显式声明归档时允许列出版本，
      // 但那种 base 必须先跑 sync 再构建（versioned_docs 由 sync 生成）。
      if (!Array.isArray(data) || data.some((version) => !/^\d+\.\d+$/.test(String(version)))) {
        skeletonProblems.push('versions.json is neither [] nor a list of versions like ["7.25","7.24"]');
      } else if (new Set(data).size !== data.length) {
        skeletonProblems.push('versions.json has duplicate versions');
      } else {
        // 归档目录由 `sync` 生成（`materialize --all` / `snapshot-version`），
        // base 里没有它们是对的；但如果调用方已经放了 `versioned_sidebars/`，
        // 每个声明的版本都必须有对应文件，否则站点会因为缺 sidebar 而失败。
        const sidebarDir = path.join(dir, 'versioned_sidebars');
        if (fs.existsSync(sidebarDir)) {
          for (const version of data) {
            const file = path.join(sidebarDir, `version-${version}-sidebars.json`);
            if (!fs.existsSync(file)) {
              skeletonProblems.push(`versions.json lists ${version} but versioned_sidebars/version-${version}-sidebars.json is missing`);
            }
          }
          const expected = new Set(data.map((version) => `version-${version}-sidebars.json`));
          for (const name of fs.readdirSync(sidebarDir)) {
            if (name.endsWith('.json') && !expected.has(name)) {
              skeletonProblems.push(`versioned_sidebars/${name} has no entry in versions.json`);
            }
          }
        }
      }
      const declared = Array.isArray(data) ? data : [];
      if (declared.length) {
        const currentFile = path.join(dir, 'data/manifests/current-version.json');
        if (fs.existsSync(currentFile)) {
          try {
            const current = JSON.parse(fs.readFileSync(currentFile, 'utf8')).version;
            if (current && declared.includes(String(current))) {
              skeletonProblems.push(`versions.json must not list the current version ${current} (it is docs/, not an archive)`);
            }
          } catch {
            // 读不出来就交给 sync 报错。
          }
        }
      }
    } catch (error) {
      skeletonProblems.push(`versions.json is not valid JSON: ${error.message}`);
    }
  }

  // Workflows: 导出集合必须与 ref 里的实际集合完全一致。
  // 这是上面"目录全量展开"的对照检查 —— 少一个就指名，多一个也说出来。
  const exportedWorkflows = fs.existsSync(path.join(dir, '.github/workflows'))
    ? fs.readdirSync(path.join(dir, '.github/workflows')).filter((name) => name.endsWith('.yml')).sort()
    : [];
  const missingRequired = REQUIRED_WORKFLOWS.filter((name) => !exportedWorkflows.includes(name));
  if (missingRequired.length) {
    skeletonProblems.push(`workflows missing from the base: ${missingRequired.join(', ')}`);
  }
  let refWorkflows = [];
  try {
    refWorkflows = execFileSync('git', ['-C', REPO, 'ls-tree', '-r', '--name-only', ref, '--', '.github/workflows'], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    })
      .split('\n')
      .filter((line) => line.endsWith('.yml'))
      .map((line) => line.replace('.github/workflows/', ''))
      .sort();
  } catch {
    // 没有 git 或没有该 ref 时跳过对照，只保留必需清单检查。
    refWorkflows = [];
  }
  if (refWorkflows.length) {
    const missing = refWorkflows.filter((name) => !exportedWorkflows.includes(name));
    const extra = exportedWorkflows.filter((name) => !refWorkflows.includes(name));
    if (missing.length) skeletonProblems.push(`${ref}: workflows not exported: ${missing.join(', ')}`);
    if (extra.length) skeletonProblems.push(`workflows exported but absent from ${ref}: ${extra.join(', ')}`);
  }

  // heartbeat 必须是重置态：活跃租约会被新仓读成"别人持锁"，直接退出。
  const heartbeatPath = path.join(dir, 'state/heartbeat.json');
  if (!fs.existsSync(heartbeatPath)) {
    skeletonProblems.push('state/heartbeat.json is missing (the heartbeat needs a state file to acquire the lease)');
  } else {
    try {
      const heartbeat = JSON.parse(fs.readFileSync(heartbeatPath, 'utf8'));
      if (!isHeartbeatReset(heartbeat)) {
        skeletonProblems.push(
          'state/heartbeat.json is not the reset state: a live lease (owner/lease_until in the future) ' +
            'makes the new repository wait for a run that no longer exists; export with this tool instead of copying the file',
        );
      }
    } catch (error) {
      skeletonProblems.push(`state/heartbeat.json is not valid JSON: ${error.message}`);
    }
  }

  // fidelity 也必须是重置态：旧的 `checked_at` 会让新仓以为"刚抽过"而 24 小时不巡检。
  const fidelityPath = path.join(dir, 'state/fidelity.json');
  if (!fs.existsSync(fidelityPath)) {
    skeletonProblems.push('state/fidelity.json is missing (the sampler and the heartbeat expect it)');
  } else {
    try {
      const fidelity = JSON.parse(fs.readFileSync(fidelityPath, 'utf8'));
      if (fidelity.checked_at !== null || Number(fidelity.sampled) !== 0 || Number(fidelity.differing) !== 0) {
        skeletonProblems.push(
          'state/fidelity.json is not the reset state: an old checked_at keeps the new repository from sampling ' +
            'for 24 hours; export with this tool instead of copying the file',
        );
      }
    } catch (error) {
      skeletonProblems.push(`state/fidelity.json is not valid JSON: ${error.message}`);
    }
  }

  // `state/` 的文件集合必须与 ref 一致：新增一个运行态文件却忘了登记，会静默丢文件。
  let refStateFiles = [];
  try {
    refStateFiles = execFileSync('git', ['-C', REPO, 'ls-tree', '-r', '--name-only', ref, '--', 'state'], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    })
      .split('\n')
      .filter((line) => line.endsWith('.json'))
      .sort();
  } catch {
    refStateFiles = [];
  }
  if (refStateFiles.length) {
    const exportedState = Object.keys(STATE_FILES).filter((file) => fs.existsSync(path.join(dir, file))).sort();
    const missingState = refStateFiles.filter((file) => !exportedState.includes(file));
    const extraState = exportedState.filter((file) => !refStateFiles.includes(file));
    if (missingState.length) {
      skeletonProblems.push(
        `${ref} has state files the base does not export: ${missingState.join(', ')} ` +
          '(register them in STATE_FILES so they are written as reset state)',
      );
    }
    if (extraState.length) {
      skeletonProblems.push(`state files exported but absent from ${ref}: ${extraState.join(', ')}`);
    }
  }

  // Excluded content must not sneak in: it is regenerated, and copying it makes
  // the base drift from the sync pipeline.
  const presentExcluded = EXCLUDE_PREFIXES.filter((prefix) => {
    if (!prefix.endsWith('/')) return false;
    const abs = path.join(dir, prefix);
    return fs.existsSync(abs) && fs.readdirSync(abs).length > 0;
  }).filter((prefix) => !['state/'].includes(prefix));

  return {missing, skeletonProblems, presentExcluded};
}

function stats(dir) {
  let files = 0;
  let bytes = 0;
  const byTop = {};
  const walk = (relative) => {
    for (const entry of fs.readdirSync(path.join(dir, relative), {withFileTypes: true})) {
      const rel = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(rel);
      else if (entry.isFile()) {
        files += 1;
        const size = fs.statSync(path.join(dir, rel)).size;
        bytes += size;
        const top = rel.split('/')[0];
        byTop[top] = (byTop[top] || 0) + 1;
      }
    }
  };
  walk('');
  return {files, bytes, byTop};
}

function main() {
  const argv = process.argv.slice(2);
  const options = {out: null, verify: null, ref: null, json: false, owner: null, repo: null, archivesList: []};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') options.out = path.resolve(argv[++i] || '');
    else if (arg === '--verify') {
      const next = argv[i + 1];
      options.verify = next && !next.startsWith('--') ? path.resolve(argv[++i]) : path.resolve(REPO, '../base');
    } else if (arg === '--from') options.ref = argv[++i];
    else if (arg === '--owner') options.owner = argv[++i] || null;
    else if (arg === '--repo') options.repo = argv[++i] || null;
    else if (arg === '--archives') (options.archivesList ||= []).push(argv[++i] || '');
    else if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') {
      process.stdout.write('Usage: node tools/content/export-base.mjs --out <dir> [--from <ref>] [--owner <login> --repo <name>] [--json] | --verify [dir]\n');
      process.exit(0);
    } else {
      process.stderr.write(`export-base: unknown argument ${arg}\n`);
      process.exit(2);
    }
  }

  if (options.verify) {
    const {missing, skeletonProblems, presentExcluded} = verifyBase(options.verify, {ref: options.ref || 'origin/main'});
    const report = {ok: missing.length === 0 && skeletonProblems.length === 0, dir: options.verify, missing, skeletonProblems, presentExcluded, ...stats(options.verify)};
    if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    else {
      process.stdout.write(`verify:base  ${path.relative(REPO, options.verify) || '.'}\n\n`);
      process.stdout.write(`  files   ${report.files}\n  bytes   ${report.bytes}\n`);
      if (missing.length) process.stdout.write(`\n  MISSING (${missing.length}):\n${missing.map((f) => `    - ${f}`).join('\n')}\n`);
      if (skeletonProblems.length) process.stdout.write(`\n  BAD SKELETON (${skeletonProblems.length}):\n${skeletonProblems.map((f) => `    - ${f}`).join('\n')}\n`);
      if (presentExcluded.length) process.stdout.write(`\n  UNEXPECTED CONTENT (regenerated, should not be copied): ${presentExcluded.join(', ')}\n`);
      process.stdout.write(`\nverify:base: ${report.ok ? 'PASS' : 'FAIL'}\n`);
    }
    process.exit(report.ok ? 0 : 1);
  }

  const out = options.out;
  if (!out) {
    process.stderr.write('export-base: --out <dir> is required (or use --verify)\n');
    process.exit(2);
  }
  let identity;
  try {
    identity = remoteIdentity({owner: options.owner, repo: options.repo});
  } catch (error) {
    process.stderr.write(`export-base: ${error.message}\n`);
    process.exit(3);
  }
  const result = exportBase({out, ref: options.ref, identity, archives: (options.archivesList || []).join(',')});
  const report = {out, ref: options.ref || 'worktree', identity, ...result, ...stats(out)};
  if (options.json) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  else {
    process.stdout.write(`export:base -> ${path.relative(REPO, out) || out}\n`);
    process.stdout.write(`  source    ${report.ref}\n`);
    process.stdout.write(`  repo      ${identity.owner}/${identity.repo}\n`);
    process.stdout.write(`  copied    ${result.copied} files\n`);
    process.stdout.write(`  skeletons ${result.skeletons.join(', ')}\n`);
    process.stdout.write(`  total     ${report.files} files, ${report.bytes} bytes\n`);
  }
  process.exit(0);
}

main();
