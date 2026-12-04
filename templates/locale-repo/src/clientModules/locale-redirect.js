/**
 * 浏览器语言 → 我们提供的规范语种，并在必要时整页跳转。
 *
 * 与 `locale-detect.js` 的分工：
 *   - `locale-detect.js` 只处理中文（zh-TW/zh-HK/zh-MO → 繁体站，zh-CN/zh-SG
 *     → 简体站），规则由 `tools/content/locales.js` 注入；
 *   - 本模块处理**其余语种**（pt-PT→pt-BR、de-AT→de-DE、fr-CA→fr-FR…），
 *     规则来自 `config/locales/aliases.yml`（构建期注入 meta），
 *     解析算法是 `src/lib/locale-resolve.mjs` 的纯函数。
 *
 * 中文目标一律交给 `locale-detect.js`：两个模块都跳同一个中文站会互相打架，
 * 而且旧模块还要维护版权框的 `locale-settled` / `locale-redirecting` 事件。
 * 目标为中文时本模块直接让路。
 *
 * 跳转条件（全部满足才跳）：
 *   1. 本站是默认语种（`SITE_LOCALE` 为 en）——语种站自己绝不跨站跳；
 *   2. 用户没有显式选择过（cookie/localStorage 的 `docusaurus_locale`）；
 *   3. 本次会话还没自动跳过（sessionStorage 标记，防环）；
 *   4. 浏览器语言解析出**非默认**语种，且该语种在 `locales.json` 里 available；
 *   5. 目标站有登记地址（`docusaurus-locale-homes`）。
 */

import {buildIndex, resolveLocale} from '../lib/locale-resolve.mjs';

const CHOICE_KEY = 'docusaurus_locale';
const SESSION_KEY = 'locale_auto_redirect';
const SETTLED_EVENT = 'locale-settled';
const REDIRECTING_EVENT = 'locale-redirecting';

function readMeta(name) {
  if (typeof document === 'undefined') return null;
  const meta = document.querySelector(`meta[name="${name}"]`);
  return meta?.getAttribute('content')?.trim() || null;
}

function readMetaJson(name) {
  const value = readMeta(name);
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const entry = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return null;
  const value = entry.slice(prefix.length);
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 去掉本站 baseUrl，得到站内相对路径（用于拼到目标站）。 */
export function relativePath(pathname, baseUrl) {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (base === '/') return path;
  if (path === base.slice(0, -1)) return '/';
  return path.startsWith(base) ? path.slice(base.length - 1) : path;
}

/**
 * 纯决策函数（导出给 `work/locale-detection/` 的单测）。
 *
 * 不读 DOM、不写存储：所有状态由参数传入，返回 `{redirect, target, reason}`。
 */
export function decideRedirect({
  pathname = '/',
  baseUrl = '/',
  browserTags = [],
  table = null,
  homes = {},
  available = null,
  siteLocale = 'en',
  storedChoice = null,
  sessionDone = false,
  defaultLocale = 'en',
} = {}) {
  const base = {redirect: false, target: null};
  if (siteLocale && siteLocale !== defaultLocale) return {...base, reason: 'not-default-site'};
  if (storedChoice) return {...base, reason: 'explicit-choice'};
  if (sessionDone) return {...base, reason: 'already-redirected'};
  if (pathname.endsWith('/404.html') || pathname.endsWith('404.html')) {
    return {...base, reason: 'not-found-page'};
  }
  if (!table) return {...base, reason: 'no-table'};

  const index = buildIndex({...table, defaultLocale});
  const resolution = resolveLocale(browserTags, {...table, ...index, fallbackOrder: table.fallbackOrder});
  const locale = resolution.locale;
  if (!locale || locale === defaultLocale) return {...base, reason: 'default-locale', resolution};
  if (locale.startsWith('zh')) return {...base, reason: 'deferred-to-legacy-zh', resolution};
  if (available && !available.includes(locale)) return {...base, reason: 'locale-not-available', resolution};

  const home = String(homes[locale] || '').replace(/\/+$/, '');
  if (!home) return {...base, reason: 'no-home', resolution};
  if (!/^https?:\/\//i.test(home) && !(home.startsWith('/') && !home.startsWith('//'))) {
    return {...base, reason: 'bad-home', resolution};
  }

  const rest = relativePath(pathname, baseUrl);
  return {redirect: true, target: `${home}${rest.startsWith('/') ? '' : '/'}${rest}`, reason: 'matched', resolution};
}

function browserLanguages() {
  if (typeof navigator === 'undefined') return [];
  const list = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language];
  return list.filter(Boolean);
}

function announce(name, flag) {
  if (typeof window === 'undefined') return;
  if (window[flag] === true) return;
  window[flag] = true;
  try {
    window.dispatchEvent(new Event(name));
  } catch {
    // 事件只是加速；标记才是事实来源。
  }
}

let done = false;

/** 执行一次决策；幂等。 */
export function run() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || done) return;
  done = true;

  const siteLocale = readMeta('docusaurus-site-locale') || 'en';
  const table = readMetaJson('docusaurus-locale-aliases');
  const homes = readMetaJson('docusaurus-locale-homes') || {};
  const available = (() => {
    const raw = readMeta('docusaurus-available-locales');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  })();

  let storedChoice = null;
  try {
    storedChoice = readCookie(CHOICE_KEY) || window.localStorage.getItem(CHOICE_KEY);
  } catch {
    storedChoice = readCookie(CHOICE_KEY);
  }
  let sessionDone = false;
  try {
    sessionDone = window.sessionStorage.getItem(SESSION_KEY) !== null;
  } catch {
    sessionDone = false;
  }

  const decision = decideRedirect({
    pathname: window.location.pathname,
    baseUrl: readMeta('docusaurus-base-url') || '/',
    browserTags: browserLanguages(),
    table,
    homes,
    available,
    siteLocale,
    storedChoice,
    sessionDone,
    defaultLocale: table?.defaultLocale || 'en',
  });

  if (!decision.redirect) {
    announce(SETTLED_EVENT, '__LOCALE_SETTLED__');
    return;
  }

  try {
    window.sessionStorage.setItem(SESSION_KEY, decision.target);
  } catch {
    // 私有模式下 sessionStorage 可能不可用；跳转本身仍然只发生一次（done）。
  }
  announce(REDIRECTING_EVENT, '__LOCALE_REDIRECTING__');
  window.location.replace(`${decision.target}${window.location.search}${window.location.hash}`);
}

export function onRouteUpdate() {
  run();
}

export function onRouteDidUpdate() {
  run();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', run, {once: true});
  } else {
    run();
  }
}
