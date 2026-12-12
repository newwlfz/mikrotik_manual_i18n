#!/usr/bin/env node
/**
 * `npm run translate:readme` — localise this repository's own root README.md, in place.
 *
 * The source is `README.md` itself: the English document the scaffold rendered
 * from the template. It is *this repository's* README (site identity, what this
 * repository owns, how to change wording, how translation runs), not the hub's
 * operations manual, so translating it produces a document that is actually
 * useful here. The hub's `hub-docs/README.md` is a different thing: it is
 * published content, not this file.
 *
 * Safety properties:
 *
 *   1. Prose only. Every fenced block, inline code span, command, path,
 *      environment-variable name, Markdown link target and URL must survive the
 *      answer byte for byte, the number of fences and headings must not change,
 *      and no `{{PLACEHOLDER}}` may appear in the result. A mismatch keeps the
 *      existing README and reports `verification_failed`.
 *   2. Already localized. If the current README already reads as the target
 *      language (script check, plus stopwords for Latin-script locales), the
 *      tool skips: it never re-translates its own output.
 *   3. Idempotent. `state/readme-translate.json` records the sha256 of the
 *      English text that was translated and of the result; an unchanged README
 *      makes the next run exit immediately without a request.
 *   4. Scaffold-safe. A source that still contains `{{...}}` tokens is never
 *      sent to the model.
 *   5. Incremental. This is an enhancement to the translate chain, not a gate:
 *      a missing file, a configuration problem, an LLM error or a verification
 *      failure prints a warning, leaves README.md untouched and exits 0.
 *
 * `--dry-run` performs the source/state checks and prints a report without any
 * write or LLM request. `--json` prints the machine-readable report on stdout.
 *
 * Exit codes: 0 done or safely skipped/failed, 2 bad usage.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  DEFAULT_TARGET_LOCALE,
  REPO,
  assertTranslationLocale,
  writeFileAtomic,
} from './lib/paths.mjs';
import {Client, loadConfig} from './lib/provider.mjs';
import {explainLLMError} from './lib/llm-config.mjs';

const USAGE = `Usage: npm run translate:readme -- [--locale=<tag>] [--dry-run] [--json]

  --locale=<tag>  translation target (default: this repository's locale)
  --dry-run       check source/state, print a report; no write and no LLM call
  --json          print the report as JSON on stdout (human output on stderr)
`;

const SOURCE_REL = 'README.md';
const TARGET_REL = 'README.md';
// `work/translate/*` is gitignored; `state/` is committed by the translate job,
// so the source hash survives to the next scheduled batch. The source and the
// target are the same file, so the state remembers *both* hashes: `sourceSha`
// is the English text that was translated, `translatedSha` is what was written.
const STATE_REL = 'state/readme-translate.json';

const SOURCE = path.join(REPO, SOURCE_REL);
const TARGET = path.join(REPO, TARGET_REL);
const STATE = path.join(REPO, STATE_REL);

/** README-specific contract, appended to `client.system()` (which already has
 * the generic rules, locale profile and the Taiwan/mainland script guards). */
const README_RULES = [
  'You are localizing a repository root README.md, one whole Markdown document.',
  'Input: the complete English README.md. Output: the complete README.md in the target language.',
  'Translate natural-language prose only: headings, sentences, table prose and list items.',
  'Copy byte for byte: every fenced code block (including its fence lines and language tag),',
  'inline code span, shell command, file path, environment variable name, Markdown link target,',
  'URL (also inside <...>), table pipes/separators and list markers.',
  'Never change or translate a {{PLACEHOLDER}} token; leave it exactly as written.',
  'Keep the same section order, the same number of sections and the same tables. Do not add',
  'a preface, a translation note or an outer code fence around the answer.',
].join('\n');

/**
 * Writing system of a locale tag.
 *
 * `locale-profile.mjs`'s `scriptOf()` only knows `zh`, which is enough for the
 * prompt but not for "is this text already in the target language". This is the
 * wide table the README check needs; a locale outside it falls back to Latin.
 */
function scriptForLocale(locale) {
  const tag = String(locale || '').toLowerCase();
  if (tag.startsWith('zh-hant') || /-(tw|hk|mo)$/.test(tag)) return 'Hant';
  if (tag.startsWith('zh')) return 'Hans';
  if (tag.startsWith('ja')) return 'Jpan';
  if (tag.startsWith('ko')) return 'Kore';
  if (/^(ru|uk|bg|sr|mk|be)\b/.test(tag)) return 'Cyrl';
  if (/^(ar|fa|ur)\b/.test(tag)) return 'Arab';
  if (tag.startsWith('th')) return 'Thai';
  if (/^(hi|mr|ne)\b/.test(tag)) return 'Deva';
  if (tag.startsWith('he')) return 'Hebr';
  if (tag.startsWith('el')) return 'Grek';
  return 'Latn';
}

const SCRIPT_PATTERN = {
  Hans: /[\u4e00-\u9fff]/g,
  Hant: /[\u4e00-\u9fff]/g,
  Jpan: /[\u3040-\u30ff\u4e00-\u9fff]/g,
  Kore: /[\uac00-\ud7af]/g,
  Cyrl: /[\u0400-\u04ff]/g,
  Arab: /[\u0600-\u06ff]/g,
  Thai: /[\u0e00-\u0e7f]/g,
  Deva: /[\u0900-\u097f]/g,
  Hebr: /[\u0590-\u05ff]/g,
  Grek: /[\u0370-\u03ff]/g,
};

/** Three distinct function words are enough to tell German from English. */
const LATIN_STOPWORDS = {
  de: ['der', 'die', 'das', 'und', 'ist', 'nicht', 'werden', 'wird', 'ein', 'eine'],
  fr: ['les', 'des', 'est', 'une', 'pour', 'dans', 'qui', 'pas', 'sur', 'avec'],
  es: ['los', 'las', 'que', 'una', 'para', 'con', 'por', 'del', 'esta', 'son'],
  pt: ['que', 'para', 'com', 'uma', 'não', 'dos', 'das', 'este', 'são', 'pelo'],
  it: ['che', 'per', 'con', 'una', 'del', 'della', 'sono', 'non', 'gli', 'questo'],
  nl: ['het', 'een', 'van', 'niet', 'zijn', 'wordt', 'voor', 'met', 'deze', 'dat'],
  sv: ['och', 'att', 'det', 'som', 'inte', 'är', 'för', 'med', 'den', 'till'],
  pl: ['nie', 'jest', 'się', 'oraz', 'dla', 'tego', 'które', 'przez', 'jako', 'być'],
  tr: ['bir', 've', 'için', 'ile', 'olarak', 'bu', 'daha', 'gibi', 'kadar', 'değil'],
  id: ['yang', 'dan', 'untuk', 'dengan', 'tidak', 'dari', 'ini', 'adalah', 'pada', 'akan'],
  vi: ['của', 'và', 'các', 'được', 'trong', 'không', 'này', 'cho', 'với', 'những'],
};

/**
 * Does this text already read as the target language?
 *
 * For a non-Latin script the answer is a character count: an English README has
 * none of them, a localized one has hundreds. Latin-script locales cannot be
 * told apart by script, so the check counts distinct function words instead —
 * a translated README contains several, the English original none.
 */
function looksLocalized(text, locale) {
  const body = String(text ?? '');
  const script = scriptForLocale(locale);
  const pattern = SCRIPT_PATTERN[script];
  if (pattern) {
    const count = (body.match(pattern) || []).length;
    return count >= 20;
  }
  const words = ` ${body.toLowerCase().replace(/[^a-z\u00c0-\u024f]+/g, ' ')} `;
  const stops = LATIN_STOPWORDS[String(locale || '').slice(0, 2).toLowerCase()] || [];
  return stops.filter((word) => words.includes(` ${word} `)).length >= 3;
}

function option(name) {
  const argv = process.argv.slice(2);
  const inline = argv.find((arg) => arg.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const at = argv.indexOf(`--${name}`);
  if (at !== -1 && argv[at + 1] && !argv[at + 1].startsWith('--')) return argv[at + 1];
  return undefined;
}

function flag(name) {
  return process.argv.slice(2).includes(`--${name}`);
}

if (flag('help') || flag('h')) {
  process.stdout.write(USAGE);
  process.exit(0);
}

const JSON_OUTPUT = flag('json');
const DRY_RUN = flag('dry-run');

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

const report = {
  tool: 'translate:readme',
  locale: option('locale') || DEFAULT_TARGET_LOCALE,
  source: SOURCE_REL,
  target: TARGET_REL,
  state: STATE_REL,
  dryRun: DRY_RUN,
  status: 'pending',
  sourceSha: null,
  calls: 0,
  warnings: [],
};

/** Print the report and finish. Failures are warnings: this tool never gates. */
function finish(status, extra = {}) {
  Object.assign(report, extra, {status});
  if (JSON_OUTPUT) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    const line = (key, value) => process.stderr.write(`  ${key.padEnd(12)} ${value}\n`);
    process.stderr.write(`translate:readme: ${status}\n`);
    line('locale', report.locale);
    line('sourceSha', report.sourceSha || '(none)');
    if (report.model) line('model', report.model);
    if (report.reason) line('reason', String(report.reason).split('\n')[0]);
    for (const warning of report.warnings) process.stderr.write(`warning: ${warning}\n`);
  }
  const reason = report.reason ? `: ${String(report.reason).split('\n')[0]}` : '';
  if (['failed', 'verification_failed', 'skipped_no_source', 'skipped_placeholders'].includes(status)) {
    process.stderr.write(`warning: repository README localization did not run${reason}; the existing README.md is unchanged.\n`);
  }
  process.exit(0);
}

/**
 * Every byte-level token that must survive translation verbatim.
 *
 * Fenced blocks are matched whole; inline code and URLs are matched as tokens.
 * Standalone env-var names are included as well, in case a name appears outside
 * backticks in a table cell.
 */
function protectedTokens(text) {
  const tokens = new Set();
  for (const match of text.matchAll(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm)) {
    tokens.add(match[0].trimEnd());
  }
  for (const match of text.matchAll(/`[^`\n]+`/g)) tokens.add(match[0]);
  for (const match of text.matchAll(/https?:\/\/[^\s<>()\]}]+/g)) tokens.add(match[0]);
  for (const match of text.matchAll(/\b(?:LLM|SITE|BASE|ASSET|CROSS|BUILD)_[A-Z0-9_]+\b/g)) {
    tokens.add(match[0]);
  }
  return tokens;
}

/** Count fence/heading lines: structure must not be added or dropped. */
function structure(text) {
  const lines = text.split('\n');
  return {
    fences: lines.filter((line) => /^[ \t]*```/.test(line)).length,
    headings: lines.filter((line) => /^#{1,6}\s/.test(line)).length,
  };
}

/** Every `](target)` in the document: link targets must never be rewritten. */
function linkTargets(text) {
  return new Set([...String(text).matchAll(/\]\(([^)\s]+)/g)].map((match) => match[1]));
}

/** A model that wrapped the whole answer in a markdown fence: unwrap it. */
function unwrapAnswer(text) {
  const lines = String(text ?? '').trimEnd().split('\n');
  if (lines.length >= 2 && /^```[A-Za-z0-9_+-]*$/.test(lines[0]) && lines.at(-1) === '```') {
    return lines.slice(1, -1).join('\n');
  }
  return String(text ?? '');
}

function readState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(STATE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

async function main() {
  let locale;
  try {
    locale = assertTranslationLocale(report.locale, {readOnly: DRY_RUN});
  } catch (error) {
    return finish('failed', {reason: error.message, model: null});
  }
  report.locale = locale;

  if (!fs.existsSync(SOURCE)) {
    return finish('skipped_no_source', {reason: `${SOURCE_REL} is not present in this repository`});
  }
  const source = fs.readFileSync(SOURCE, 'utf8');
  // Safe path for a scaffold-era source: never send template tokens to the LLM.
  const placeholders = [...new Set(source.match(/\{\{[^{}]+\}\}/g) || [])];
  if (placeholders.length) {
    return finish('skipped_placeholders', {
      sourceSha: sha256(source),
      reason: `source still has ${placeholders.length} scaffold placeholder(s): ${placeholders.join(', ')}`,
    });
  }
  const sourceSha = sha256(source);
  report.sourceSha = sourceSha;

  const state = readState();
  // The source and the target are the same file: after a successful run the
  // README holds the translation, so "unchanged" means "still the bytes we
  // wrote", and `sourceSha` covers the case where a re-scaffold restored the
  // English text that was already translated.
  if (state?.locale === locale && fs.existsSync(TARGET) &&
      (state?.translatedSha === sourceSha || state?.sourceSha === sourceSha)) {
    return finish('unchanged', {
      model: state.model || null,
      translatedSha: state.translatedSha || null,
      reason: 'README.md is unchanged since the last translation',
    });
  }
  // A README that already reads as the target language is a finished product or
  // a human edit: never translate it again.
  if (looksLocalized(source, locale)) {
    return finish('skipped_already_localized', {
      reason: `README.md already reads as ${locale}; nothing to translate`,
    });
  }
  // A read-only probe stops here: it has checked the source and the state but
  // neither calls the provider nor writes README/state.
  if (DRY_RUN) {
    return finish('dry_run', {
      model: state?.model || null,
      reason: 'source changed or not translated yet; a real run would request one translation',
    });
  }

  let config;
  try {
    config = loadConfig(locale);
  } catch (error) {
    return finish('failed', {reason: explainLLMError(error) || error.message});
  }
  report.model = config.model;
  // A whole README is larger than one content block; give this single request
  // room for the complete answer without touching config/translation.yml.
  const client = new Client(config);
  client.maxTokens = Math.max(client.maxTokens || 0, 8192);

  const expected = protectedTokens(source);
  const expectedStructure = structure(source);

  let translated;
  try {
    const system = `${client.system(source)}\n\n${README_RULES}`;
    translated = unwrapAnswer(await client.chat(source, {system}));
  } catch (error) {
    return finish('failed', {
      reason: explainLLMError(error) || error?.message || String(error),
      calls: client.usage.calls,
    });
  }
  report.calls = client.usage.calls;
  translated = `${translated.trim()}\n`;

  const missing = [...expected].filter((token) => !translated.includes(token));
  const actualStructure = structure(translated);
  const missingLinks = [...linkTargets(source)].filter((target) => !linkTargets(translated).has(target));
  const strayPlaceholders = [...new Set(translated.match(/\{\{[^{}]+\}\}/g) || [])];
  if (missing.length || translated === source ||
      actualStructure.fences !== expectedStructure.fences ||
      actualStructure.headings !== expectedStructure.headings ||
      missingLinks.length || strayPlaceholders.length ||
      !looksLocalized(translated, locale)) {
    const reasons = [];
    if (missing.length) reasons.push(`${missing.length} protected token(s) missing (e.g. ${missing.slice(0, 3).join(' ')})`);
    if (translated === source) reasons.push('answer is byte-identical to the English source');
    if (actualStructure.fences !== expectedStructure.fences) {
      reasons.push(`fence lines ${expectedStructure.fences} -> ${actualStructure.fences}`);
    }
    if (actualStructure.headings !== expectedStructure.headings) {
      reasons.push(`headings ${expectedStructure.headings} -> ${actualStructure.headings}`);
    }
    if (missingLinks.length) reasons.push(`${missingLinks.length} link target(s) missing (e.g. ${missingLinks.slice(0, 3).join(' ')})`);
    if (strayPlaceholders.length) reasons.push(`answer contains scaffold placeholder(s): ${strayPlaceholders.slice(0, 3).join(', ')}`);
    if (!looksLocalized(translated, locale)) reasons.push(`answer does not read as ${locale}`);
    return finish('verification_failed', {
      reason: reasons.join('; '),
      translatedSha: sha256(translated),
    });
  }

  const translatedSha = sha256(translated);
  report.translatedSha = translatedSha;

  try {
    writeFileAtomic(TARGET, translated);
    writeFileAtomic(
      STATE,
      `${JSON.stringify(
        {
          version: 1,
          locale,
          source: SOURCE_REL,
          sourceSha,
          translatedSha,
          model: config.model,
          at: new Date().toISOString(),
        },
        null,
        2,
      )}\n`,
    );
  } catch (error) {
    return finish('failed', {reason: `write failed: ${error.message}`, translatedSha});
  }
  return finish('translated', {translatedSha});
}

await main();
