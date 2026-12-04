/**
 * Per-locale translation profiles.
 *
 * The prompt used to hard-code "Simplified Chinese": every target language got
 * the same rules and the same target, so a new locale could only be produced by
 * converting an existing one (which is how `zh-Hant` started, as an OpenCC
 * `s2twp` derivation). A profile is the missing input: one Markdown file per
 * locale under `config/locale-profiles/` that states the writing system, the
 * register, the punctuation, what stays verbatim and — most importantly — the
 * preferred wording, with one bad/good example pair per recurring mistake.
 *
 * The file format is deliberately the same for every locale (see the files in
 * that directory):
 *
 *   # <language name>
 *   - script: Hans|Hant|Latn
 *   - register: ...
 *   - punctuation: ...
 *   - keep-verbatim: ...
 *   - preferred terms: term→wording；term→wording
 *   - examples:
 *     - bad: ...
 *       good: ...
 *
 * `profileFor(locale)` is the only reader. A missing profile is a warning, not
 * a crash: the pipeline still runs on the generic template, because refusing to
 * translate is worse than translating with the default register. The warning is
 * what tells the operator to add the file.
 */

import fs from 'node:fs';
import path from 'node:path';
import {REPO} from './paths.mjs';

/**
 * Appended to `register` for right-to-left locales.
 *
 * `profileSection()` renders the structured fields, so a rule that must reach the
 * system prompt has to live in one of them; `register` is the natural host until
 * the prompt renders `direction` explicitly (see `directionRule()` in prompts.mjs).
 */
export const RTL_RULE =
  'Output is written right to left: keep Latin fragments, code, numbers and URLs in their natural ' +
  'left-to-right order, do not mirror brackets or punctuation, and never place ASCII punctuation ' +
  'where the locale uses its own marks (، ؛ ؟).';

/** `config/locale-profiles/`. */
export const PROFILE_DIR = path.join(REPO, 'config/locale-profiles');

const cache = new Map();
const warned = new Set();

/**
 * Writing system of one locale tag.
 *
 * The profile is the authority: every locale that ships a
 * `config/locale-profiles/<tag>.md` states its own `script`, and that is the
 * only place a new writing system has to be declared. Reading just that one
 * line keeps this free of the `profileFor()` -> `parseProfile()` -> `scriptOf()`
 * cycle, and a missing/corrupt profile falls back to the table below.
 *
 * The table is deliberately minimal: it exists so an unmapped locale gets a
 * plausible script instead of the old blanket "everything is Latin" (which
 * reported Arabic or Thai as `Latn` and produced ASCII punctuation rules for
 * them). `zh-Hans` / `zh-Hant` keep their historical answers either way.
 */
export function scriptOf(locale) {
  const tag = String(locale ?? '').trim();
  const declared = scriptFromProfile(tag);
  if (declared) return declared;
  return builtinScript(tag);
}

/** The `- script:` line of a profile, without parsing the whole file. */
function scriptFromProfile(tag) {
  if (!tag || !/^[A-Za-z0-9_-]+$/.test(tag)) return null;
  const file = path.join(PROFILE_DIR, `${tag}.md`);
  try {
    if (!fs.existsSync(file)) return null;
    const match = /^\s*-\s*script:\s*(\S+)\s*$/m.exec(fs.readFileSync(file, 'utf8'));
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Minimal language-subtag table for locales without a profile.
 *
 * Only the writing systems that matter for punctuation and for the "is this
 * text already translated" check: everything else is Latin, which is right for
 * the remaining candidates (de, fr, es, pt, it, nl, sv, pl, tr, id, vi, …).
 */
export function builtinScript(locale) {
  const tag = String(locale ?? '').trim().toLowerCase();
  if (!tag) return 'Latn';
  if (/^(zh-hant|zh-tw|zh-hk|zh-mo)\b/.test(tag)) return 'Hant';
  if (/^zh\b/.test(tag)) return 'Hans';
  const language = tag.split('-')[0];
  const table = {
    ja: 'Jpan',
    ko: 'Kore',
    ru: 'Cyrl',
    uk: 'Cyrl',
    bg: 'Cyrl',
    sr: 'Cyrl',
    mk: 'Cyrl',
    be: 'Cyrl',
    ar: 'Arab',
    fa: 'Arab',
    ur: 'Arab',
    he: 'Hebr',
    yi: 'Hebr',
    hi: 'Deva',
    mr: 'Deva',
    ne: 'Deva',
    th: 'Thai',
    el: 'Grek',
  };
  return table[language] || 'Latn';
}

/** `ja-jp` / `ja_JP` / `JA-JP` → `ja-JP` (language lower, script title, region upper). */
export function normalizeLocaleTag(tag) {
  const raw = String(tag ?? '').trim().replace(/_/g, '-');
  if (!raw) return '';
  const parts = raw.split('-').filter(Boolean);
  if (!parts.length) return '';
  const out = [parts[0].toLowerCase()];
  for (const part of parts.slice(1)) {
    if (part.length === 4) out.push(part[0].toUpperCase() + part.slice(1).toLowerCase());
    else if (part.length === 2 || part.length === 3) out.push(part.toUpperCase());
    else out.push(part.toLowerCase());
  }
  return out.join('-');
}

/** `config/locale-profiles/<locale>.md`. */
export function profilePath(locale) {
  return path.join(PROFILE_DIR, `${locale}.md`);
}

/** Split `preferred terms` on the separators the profiles use. */
function splitTerms(value) {
  return String(value ?? '')
    .split(/[；;]/)
    .map((term) => term.trim())
    .filter(Boolean);
}

/** Parse one profile file. Exported for the selftest; `profileFor` caches it. */
export function parseProfile(text, {locale, file} = {}) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const fields = {};
  const examples = [];
  let pendingBad = null;

  for (const line of lines) {
    if (!line.trim()) continue;
    const heading = /^#\s+(.+?)\s*$/.exec(line);
    if (heading) {
      fields.label = heading[1];
      continue;
    }
    const bullet = /^-\s+([A-Za-z][A-Za-z -]*):\s*(.*)$/.exec(line);
    if (bullet) {
      const key = bullet[1].trim().toLowerCase().replace(/\s+/g, '-');
      if (key === 'examples') continue;
      fields[key] = bullet[2].trim();
      continue;
    }
    // `  - bad: …` / `    good: …` under `examples:`.
    const example = /^\s+-?\s*(bad|good):\s*(.*)$/.exec(line);
    if (example) {
      if (example[1] === 'bad') {
        pendingBad = {bad: example[2].trim(), good: ''};
        examples.push(pendingBad);
      } else if (pendingBad) {
        pendingBad.good = example[2].trim();
      }
    }
  }

  const script = (fields.script || scriptOf(locale)).trim();
  const direction = String(fields.direction || (script === 'Arab' ? 'rtl' : 'ltr'))
    .trim()
    .toLowerCase();
  const register = [fields.register || '', direction === 'rtl' ? RTL_RULE : '']
    .filter(Boolean)
    .join(' ');

  return {
    locale,
    file,
    exists: true,
    label: fields.label || locale,
    script,
    direction,
    register,
    punctuation: fields.punctuation || '',
    // `keep-verbatim` is the documented spelling; accept the joined variant too.
    keepVerbatim: fields['keep-verbatim'] || fields.keepverbatim || '',
    preferredTerms: splitTerms(fields['preferred-terms']),
    examples: examples.filter((example) => example.bad || example.good),
    raw: String(text ?? '').trim(),
    warnings: [],
  };
}

/**
 * The generic template used when a locale has no profile.
 *
 * It is intentionally minimal: the prompt still names the target language and
 * the rules still say "follow this locale's conventions", but there is no
 * terminology list to get wrong. The warning is the actionable part.
 */
function fallbackProfile(locale, file, message) {
  return {
    locale,
    file,
    exists: false,
    label: locale,
    script: scriptOf(locale),
    direction: scriptOf(locale) === 'Arab' ? 'rtl' : 'ltr',
    register: 'technical documentation, concise, second person',
    punctuation: scriptOf(locale) === 'Latn' ? 'ASCII' : 'full-width',
    keepVerbatim: 'code, commands, menu paths, parameter names, paths, anchors, URLs, product names',
    preferredTerms: [],
    examples: [],
    raw: '',
    warnings: [message],
  };
}

/**
 * The profile of one locale.
 *
 * A missing file warns once per locale (a batch run calls this per page, and a
 * warning per call would bury the batch log) and returns the generic template
 * with `exists: false`, so callers can tell "documented locale" from "guess".
 */
export function profileFor(locale) {
  const tag = String(locale ?? '').trim();
  const key = normalizeLocaleTag(tag) || tag;
  if (cache.has(key)) return cache.get(key);

  const resolved = resolveProfileFile(tag);
  let profile;
  if (resolved.via !== 'missing') {
    profile = parseProfile(fs.readFileSync(resolved.file, 'utf8'), {
      locale: resolved.resolved,
      file: resolved.file,
    });
    profile.resolvedVia = resolved.via;
  } else {
    const message =
      `no locale profile for "${tag}" (normalized "${key}", expected ` +
      `${path.relative(REPO, resolved.file)}); using the generic template — add the file to ` +
      'describe register, punctuation and terminology';
    profile = fallbackProfile(resolved.resolved || tag, resolved.file, message);
    if (!warned.has(key)) {
      warned.add(key);
      process.stderr.write(`warning: ${message}\n`);
    }
  }
  cache.set(key, profile);
  return profile;
}

/**
 * Where a tag's profile lives, trying the exact name first and then the
 * normalized and case-insensitive spellings (`ja_JP`, `ja-jp`, `JA-JP`).
 */
function resolveProfileFile(tag) {
  const exact = profilePath(tag);
  if (tag && fs.existsSync(exact)) return {file: exact, resolved: tag, via: 'exact'};

  const normalized = normalizeLocaleTag(tag);
  if (normalized && normalized !== tag) {
    const candidate = profilePath(normalized);
    if (fs.existsSync(candidate)) return {file: candidate, resolved: normalized, via: 'normalized'};
  }

  try {
    const wanted = `${(normalized || tag).toLowerCase()}.md`;
    const hit = fs.readdirSync(PROFILE_DIR).find((name) => name.toLowerCase() === wanted);
    if (hit) {
      return {file: path.join(PROFILE_DIR, hit), resolved: hit.replace(/\.md$/, ''), via: 'case-insensitive'};
    }
  } catch (error) {
    // A missing directory is reported by the caller as "no profile".
  }

  return {file: profilePath(normalized || tag), resolved: normalized || tag, via: 'missing'};
}

/**
 * Audit a list of locale tags before a repository is created.
 *
 * `bootstrap` should call this with the locales it is about to enable and refuse
 * to continue when a profile is missing: the runtime falls back to a generic
 * Latin template, which silently produces the wrong writing system for Arabic,
 * Thai, Devanagari or CJK.
 */
export function profileAudit(tags) {
  const list = Array.isArray(tags) ? tags : String(tags ?? '').split(',');
  return list
    .map((tag) => String(tag ?? '').trim())
    .filter(Boolean)
    .map((tag) => {
      const resolved = resolveProfileFile(tag);
      const found = resolved.via !== 'missing';
      let script = scriptOf(resolved.resolved || tag);
      let direction = script === 'Arab' ? 'rtl' : 'ltr';
      if (found) {
        const parsed = parseProfile(fs.readFileSync(resolved.file, 'utf8'), {
          locale: resolved.resolved,
          file: resolved.file,
        });
        script = parsed.script;
        direction = parsed.direction;
      }
      return {
        tag,
        normalized: normalizeLocaleTag(tag) || tag,
        file: resolved.file,
        found,
        via: resolved.via,
        script,
        direction,
      };
    });
}

/** Drop the cache; the selftest uses it after changing a profile on disk. */
export function clearProfileCache() {
  cache.clear();
  warned.clear();
}
