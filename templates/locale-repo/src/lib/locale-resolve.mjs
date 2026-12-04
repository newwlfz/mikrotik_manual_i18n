/**
 * 浏览器语言 → 我们实际提供的规范语种（纯函数，无 DOM、无副作用）。
 *
 * 为什么需要它：用户浏览器里的语言标签远比我们构建的语种多。`zh-TW`、
 * `zh-HK`、`zh-MO` 都是繁体，`zh-CN`/`zh-SG` 都是简体；`pt-PT` 的用户要的是
 * 葡萄牙葡语，而我们只提供 `pt-BR`；`de-AT`/`de-CH` 要的是德语，我们只提供
 * `de-DE`。没有这层映射，`navigator.languages` 的第二个、第三个候选就全部
 * 落空，最终把所有人送到英文站。
 *
 * 表在 `config/locales/aliases.yml`（单一真源），构建期由
 * `docusaurus.config.ts` 注入 `<meta name="docusaurus-locale-aliases">`，
 * 客户端模块 `src/clientModules/locale-redirect.js` 消费同一份数据；
 * `npm run verify:locales` 负责校验表本身的一致性。
 *
 * 纯 ESM、零依赖，所以 `node` 可以直接 import 做单测。
 */

/** `zh_TW` / `ZH-tw` → `zh-TW`：语言小写、4 位 script 首字母大写、2–3 位地区大写。 */
export function normalizeTag(tag) {
  const raw = String(tag ?? '').trim().replace(/_/g, '-');
  if (!raw) return '';
  const parts = raw.split('-').filter(Boolean);
  if (!parts.length) return '';
  const out = [parts[0].toLowerCase()];
  for (const part of parts.slice(1)) {
    if (part.length === 4) out.push(part[0].toUpperCase() + part.slice(1).toLowerCase());
    else if (part.length === 2 || part.length === 3) {
      // 2 位字母地区（`TW`）与 3 位数字地区（`419`）都大写。
      out.push(part.toUpperCase());
    } else out.push(part.toLowerCase());
  }
  return out.join('-');
}

/** `zh-Hant-HK` → `{language: 'zh', script: 'Hant', region: 'HK'}`。 */
export function parseTag(tag) {
  const parts = normalizeTag(tag).split('-').filter(Boolean);
  const parsed = {language: parts[0] || '', script: '', region: ''};
  for (const part of parts.slice(1)) {
    if (part.length === 4 && /^[A-Z][a-z]{3}$/.test(part)) parsed.script = part;
    else if (!parsed.region && (part.length === 2 || part.length === 3)) parsed.region = part;
  }
  return parsed;
}

/**
 * 把别名表编译成查找结构。`aliases` 可以是 `[{from, to}]` 或 `{from: to}`。
 */
export function buildIndex({canonical = [], aliases = [], defaultLocale = 'en'} = {}) {
  const canonicalList = canonical.map(normalizeTag).filter(Boolean);
  const canonicalSet = new Set(canonicalList);
  const byAlias = new Map();
  const entries = Array.isArray(aliases)
    ? aliases.map((entry) => [entry.from, entry.to])
    : Object.entries(aliases);
  for (const [from, to] of entries) {
    const key = normalizeTag(from);
    const value = normalizeTag(to);
    if (!key || !value) continue;
    byAlias.set(key, value);
  }
  return {canonical: canonicalList, canonicalSet, byAlias, defaultLocale: normalizeTag(defaultLocale)};
}

/**
 * 解析一个浏览器语言列表。
 *
 * 顺序：**逐条**尝试 `navigator.languages`，对每个 tag 按 `fallbackOrder`
 * 依次匹配；第一个命中即返回。这样 `['fr-CA', 'en-US']` 会得到 `fr-FR`，
 * 而 `['xx-YY', 'de-AT']` 会得到 `de-DE`（跳过无法识别的，而不是直接回默认）。
 *
 * @param {string[]|string} browserTags
 * @param {{canonical: string[], aliases?: any[], defaultLocale?: string, fallbackOrder?: string[]}} table
 * @returns {{locale: string, matchedBy: string, sourceTag: string|null}}
 */
export function resolveLocale(browserTags, table) {
  const index = table && table.canonicalSet ? table : buildIndex(table || {});
  const order = (table && table.fallbackOrder) || [
    'exact',
    'alias',
    'language-script',
    'language-region',
    'language',
    'default',
  ];
  const list = (Array.isArray(browserTags) ? browserTags : [browserTags])
    .map((tag) => String(tag ?? '').trim())
    .filter(Boolean);

  for (const raw of list) {
    const tag = normalizeTag(raw);
    if (!tag) continue;
    const parsed = parseTag(tag);

    for (const rule of order) {
      if (rule === 'default') break;
      const hit = matchRule(rule, tag, parsed, index);
      if (hit) return {locale: hit, matchedBy: rule, sourceTag: raw};
    }
  }

  return {locale: index.defaultLocale, matchedBy: 'default', sourceTag: null};
}

function matchRule(rule, tag, parsed, index) {
  if (rule === 'exact') return index.canonicalSet.has(tag) ? tag : null;

  if (rule === 'alias') {
    const mapped = index.byAlias.get(tag);
    return mapped && index.canonicalSet.has(mapped) ? mapped : null;
  }

  if (rule === 'language-script') {
    if (!parsed.script) return null;
    const hit = index.canonical.find((locale) => {
      const candidate = parseTag(locale);
      return candidate.language === parsed.language && candidate.script === parsed.script;
    });
    return hit || null;
  }

  if (rule === 'language-region') {
    if (!parsed.region) return null;
    const hit = index.canonical.find((locale) => {
      const candidate = parseTag(locale);
      return candidate.language === parsed.language && candidate.region === parsed.region;
    });
    return hit || null;
  }

  if (rule === 'language') {
    // 别名表里 `ja → ja-JP` 这类"语言级"条目优先，其次找同语言的规范语种。
    const mapped = index.byAlias.get(parsed.language);
    if (mapped && index.canonicalSet.has(mapped)) return mapped;
    const hit = index.canonical.find((locale) => parseTag(locale).language === parsed.language);
    return hit || null;
  }

  return null;
}

/** 该语种是否与默认语种不同（决定"要不要跳"）。 */
export function shouldRedirect(resolution, currentLocale) {
  if (!resolution || !resolution.locale) return false;
  return resolution.locale !== currentLocale;
}
