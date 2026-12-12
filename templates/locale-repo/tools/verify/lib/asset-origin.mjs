/**
 * Shared-asset-origin assertions for a localized build.
 *
 * A locale repository does not ship `static/` (`staticDirectories: []` when
 * `ASSET_ORIGIN` is set), so every `/img/…`, `/assets/images/…`,
 * `/assets/files/…` (PDFs), `/videos/…`, `/official/…` and `/cli/…` reference
 * must resolve to the hub's asset origin. Two independent mistakes are caught
 * here:
 *
 *   1. the configured origin has the wrong path — the incident where
 *      `ASSET_ORIGIN` was rendered as `https://host` instead of
 *      `https://host/<hub base>` and every image/PDF 404ed;
 *   2. a page still points at a locale-local static path (or an origin that is
 *      not the configured one), which cannot exist in the locale build.
 *
 * The path assertion compares against `locales.json`'s default (hub) entry, so
 * it is generic across locales and still allows a future CDN host: only the
 * path part has to match the hub's deployment base.
 */
import localeRegistry from '../../content/locales.js';

/** The `static/` sub-trees a locale repository no longer publishes. */
const STATIC_MARKERS = ['img/', 'assets/images/', 'assets/files/', 'videos/', 'official/', 'cli/'];
const MARKER_RE = new RegExp(`(?:${STATIC_MARKERS.map((m) => m.replace(/[/.]/g, '\\$&')).join('|')})`, 'g');

/**
 * Characters kept in a URL token when expanding around a static marker.
 * Quotes, whitespace, angle brackets, backslashes, parentheses, commas,
 * semicolons and square brackets end a URL in HTML/Markdown/JSON.
 */
const URL_CHAR = /[0-9A-Za-z._~%!$&'*+=:@?#/-]/;

function expandToken(text, start, end) {
  let from = start;
  let to = end;
  while (from > 0 && URL_CHAR.test(text[from - 1])) from -= 1;
  while (to < text.length && URL_CHAR.test(text[to])) to += 1;
  return text.slice(from, to);
}

/** Every URL token in `content` that names a file under the hub's `static/`. */
export function extractStaticAssetUrls(content) {
  const text = String(content ?? '');
  const urls = [];
  for (const match of text.matchAll(MARKER_RE)) {
    const marker = match[0];
    const index = match.index ?? 0;
    // Only a path segment: `img/` must be preceded by `/` (or start), so
    // prose like "img/logo" is still treated as a path, while `myimg/` is not.
    if (index > 0 && text[index - 1] !== '/') continue;
    const token = expandToken(text, index, index + marker.length);
    if (token && !urls.includes(token)) urls.push(token);
  }
  return urls;
}

/** Path part of an accepted `ASSET_ORIGIN` (full URL or root-absolute path). */
function assetOriginPath(assetOrigin) {
  if (assetOrigin.startsWith('/')) return assetOrigin.replace(/\/+$/, '');
  try {
    return new URL(assetOrigin).pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Assert that `ASSET_ORIGIN` carries the hub's deployment path.
 *
 * `https://host` (origin only) is the regression this pins: the hub is a
 * GitHub Pages project site under `hub.baseUrl`, so its assets live under
 * `/mikrotik_manual_i18n/`. A different host (a CDN) is allowed; a different
 * path is not, because the asset tree is published under that path.
 */
export function checkAssetOriginPath(assetOrigin) {
  if (!assetOrigin) {
    return {enabled: false, ok: true, assetOrigin: null, expectedPath: null, actualPath: null};
  }
  const registry = localeRegistry.readRegistry();
  const hub = registry.locales[registry.default];
  if (!hub) {
    return {
      enabled: true,
      ok: false,
      assetOrigin,
      expectedPath: null,
      actualPath: assetOriginPath(assetOrigin),
      reason: `locales.json has no default locale entry "${registry.default}"`,
    };
  }
  const expectedPath = localeRegistry
    .normalizeBaseUrl(hub.baseUrl)
    .replace(/\/+$/, '');
  const actualPath = assetOriginPath(assetOrigin);
  if (actualPath === null) {
    return {
      enabled: true,
      ok: false,
      assetOrigin,
      expectedPath,
      actualPath,
      reason: 'ASSET_ORIGIN is neither a root-absolute path nor an absolute URL',
    };
  }
  return {
    enabled: true,
    ok: actualPath === expectedPath,
    assetOrigin,
    expectedPath: expectedPath || '/',
    actualPath: actualPath || '/',
    hubSite: localeRegistry.normalizeSiteUrl(hub.site),
  };
}

/**
 * Static-asset URLs in one page that do not resolve under `ASSET_ORIGIN`.
 *
 * `siteOrigin` is this site's origin (`https://host`); an absolute asset URL
 * on any other origin is an ordinary external link and is ignored. A URL on
 * this origin, or a root-absolute one, is ours and must start with the
 * configured asset origin.
 */
export function sharedAssetViolations({content, source, assetOrigin, siteOrigin}) {
  if (!assetOrigin) return [];
  const origin = String(siteOrigin ?? '').replace(/\/+$/, '');
  const pathOnly = assetOrigin.startsWith('/');
  const expectedPrefix = pathOnly ? `${origin}${assetOrigin}` : assetOrigin;
  const violations = [];
  for (const url of extractStaticAssetUrls(content)) {
    let reason = null;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        continue;
      }
      if (parsed.origin !== origin) continue; // another site's /img/…
      if (!url.startsWith(`${expectedPrefix}/`)) reason = 'not under ASSET_ORIGIN';
    } else if (url.startsWith('//')) {
      reason = 'protocol-relative URL escapes ASSET_ORIGIN';
    } else if (url.startsWith('/')) {
      if (!pathOnly) reason = 'root-absolute static path; this build ships no static/';
      else if (!url.startsWith(`${assetOrigin}/`)) reason = 'not under ASSET_ORIGIN';
    }
    if (reason) violations.push({source, url, reason});
  }
  return violations;
}
