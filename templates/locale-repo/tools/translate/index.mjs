#!/usr/bin/env node
/**
 * zh-Hans translation pipeline for the mirror.
 *
 *   node tools/translate/index.mjs import-legacy [--legacy-root=DIR]
 *       Build the translation memory and legacy index from the read-only
 *       legacy projects. No network, no model.
 *
 *   node tools/translate/index.mjs apply [--dry-run] [--section=NAME] [--allow-cjk-loss]
 *       Write i18n/zh-Hans overlays. Offline: exact legacy pages are reused
 *       verbatim (with the dropped horizontal rules restored) and changed pages
 *       are assembled block by block from the translation memory. A page that
 *       would end up with fewer Chinese characters than its current overlay is
 *       kept as is (`preserved`), unless `--allow-cjk-loss` says the loss is
 *       intended.
 *
 *   node tools/translate/index.mjs verify [--no-compile] [--locale=TAG] [--all-locales]
 *       Check file parity, code fences, images, front matter and MDX. Without
 *       arguments it checks the default locale (`zh-Hans`), byte for byte as
 *       before; `--locale` checks one target, `--all-locales` every configured
 *       target that has resources, and one failing locale fails the run.
 *
 *   node tools/translate/index.mjs comments [--dry-run] [--limit=N] [--section=NAME]
 *       Translate the line-leading `#` comments of allowed code fences and store
 *       them in the comment memory. Only comment text is sent, never code.
 *
 *   node tools/translate/index.mjs tm [--dry-run]
 *       Merge the legacy, model and comment memories into one global memory
 *       keyed by "kind + normalised English", and write a dry-run report of what
 *       switching to it would change. `--dry-run` skips writing the TM file.
 *
 *   node tools/translate/index.mjs status
 *       Print coverage from state/translation-state.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import {
  SECTIONS,
  DEFAULT_TARGET_LOCALE,
  LocaleError,
  assertTranslationLocale,
  localeHasResources,
  sectionsFor,
  glossaryFile,
  localeRoot,
  patchDir,
  tmFile,
  REPO,
  WORKSPACE,
  WORK_DIR,
  walkMarkdown,
  relative,
  ensureDir,
  writeFileAtomic,
} from './lib/paths.mjs';
import {buildLegacy, buildTitleIndex, CJK} from './lib/legacy.mjs';
import {applySection, cleanupOverlay, alignImages, imageAlignment, images, isPreservedOverlay, rewriteLinks, rebaseImages, isTranslationExcluded, sidebarItemLabel} from './lib/apply.mjs';
import {resourceLocales, verify, englishOnlyPrefixes} from './lib/verify.mjs';
import {
  headingText,
  isPlannableHeading,
  isExemptHeadingBlock,
  splitTranslatableHeadingParts,
} from './lib/headings.mjs';
import {needsDescriptionTranslation} from './lib/desc-rules.mjs';
import {
  normalize,
  isTranslatableProse,
  fenceMask,
  splitBlocks,
  splitBlockSpans,
  codeParagraphs,
  mdxTagSequence,
  repairInlineCode,
  repairMdxTags,
  repairTableRows,
  stripMdxHtmlComments,
  isNotationEcho,
  isNotationOnly,
  needsIdentityRetry,
  retargetLinks,
  tableRowsUntranslated,
} from './lib/blocks.mjs';
import {validateMdxDocument} from './lib/mdx-validation.mjs';
import {assessTranslation} from './lib/assess-translation.mjs';
import {reconcileJsxProps, jsxVisibleText} from './lib/jsx-props.mjs';
import {overlayHealth, planOverlay} from './lib/overlay-health.mjs';
import {languageText} from './lib/prose.mjs';
import {planSalvage} from './lib/page-salvage.mjs';
import {
  splitAdmonitions,
  renderAdmonition,
  bodyParagraphs,
  isTranslatableAdmonition,
  parseAdmonitionOpener,
  parseAdmonitionCloser,
} from './lib/admonitions.mjs';
import {splitFrontMatter, readField, withFields, renderDocument} from './lib/frontmatter.mjs';
import {needsSidebarLabelTranslation} from './lib/labels.mjs';
import {buildWhitelist} from './lib/ui-copy.mjs';
import {translationProvenance} from './lib/provenance.mjs';
import {annotateDocumentTerms} from './lib/term-annotate.mjs';
import {addHeadingAnchors} from './lib/anchors.mjs';
import {normaliseMdxAnchors} from '../sync/lib/mdx-normalise.mjs';
import {Client, loadConfig, USAGE_FILE} from './lib/provider.mjs';
import {
  assessmentRetryPrompt,
  commentRules,
  descriptionPrompt,
  paragraphRetryPrompt,
  sidebarLabelPrompt,
  targetLanguage,
  titlePrompt,
} from './lib/prompts.mjs';
import {guardScript} from './lib/script-guard.mjs';
import {feedbackFor, issueSummary, scriptIssues} from './lib/script-check.mjs';
import {loadPatch, applyReplacements} from './lib/patches.mjs';
import {loadModelMemory, readModelMemory, saveModelMemory} from './lib/model-memory.mjs';
import {
  CHECKPOINT_SCHEMA,
  newCheckpoint,
  newRunId,
  previousRunOf,
  readCheckpoint,
  recordPage,
  recordStop,
  tmCounts,
  writeCheckpoint,
} from './lib/checkpoint.mjs';
import {loadCommentMemory, saveCommentMemory} from './lib/comment-memory.mjs';
import {
  buildGlobalTm,
  compareSectionPriority,
  createGlobalTm,
  lookupBlock,
  lookupBlockLines,
  lookupTitle,
  serializeTm,
  saveTm,
} from './lib/tm.mjs';
import {
  deliberatelyEnglishReason,
  forcedBlocks,
  isFencedAdmonition,
  pendingSegments,
  planParts,
  policyNames,
  targetScriptPresent,
} from './lib/units.mjs';
import {repairTableWithModel} from './lib/table-repair.mjs';
import {
  matchPolicyBlock,
  policyPrompt,
  policyRetryPrompt,
  policySatisfiedBlock,
} from './lib/policy-blocks.mjs';
import {isLegal} from './lib/legal.mjs';
import {LLMRequestError} from './lib/llm-config.mjs';
import {
  LOCKS_FILE,
  loadLocks,
  saveLocks,
  canonicalProductName,
  titleIsPolicyEnglish,
} from './lib/keep-english.mjs';
import {
  blockHashes,
  encodeBlockHashes,
  formatRefreshSummary,
  loadRefreshTm,
  refreshChanged,
  rulesFingerprint,
  refreshEnabled,
  refreshJournal,
} from './lib/refresh.mjs';
import {sha256Hex} from './lib/digest.mjs';
import {
  INTENTIONAL_FILE,
  intentionalSummary,
  loadIntentionalLedger,
  recordIntentional,
  saveIntentionalLedger,
} from './lib/intentional-english.mjs';
import {
  commentLines,
  classifyComment,
  commentKey,
  translateCodeComments,
} from './lib/code-comments.mjs';
import {createPageClock, pageMaxMs} from './lib/page-cap.mjs';
import {comparePages, failureCountFor} from './lib/page-order.mjs';
import {
  blockHash,
  countQuarantined,
  entryOf,
  isQuarantined,
  llmFingerprint,
  loadQuarantine,
  quarantineSettings,
  recordFailure,
  recordSuccess,
  saveQuarantine,
} from './lib/quarantine.mjs';
import {
  applyPageDelta,
  createPendingTracker,
  pendingEntryFromItems,
  pendingEntryOf,
  recountPending,
} from './lib/pending-tracker.mjs';
import {translationPolicy} from './lib/translation-policy.mjs';

const STATE_FILE = path.join(REPO, 'state/translation-state.json');
/** Journal of the last batch run: what it did, how it stopped, what is left. */
const RUN_FILE = path.join(WORK_DIR, 'run.json');
/** Explicit checkpoint: start / per-page / stop record (see lib/checkpoint.mjs). */
const CHECKPOINT_FILE = path.join(WORK_DIR, 'checkpoint.json');

/**
 * How early a wall-clock guard commits a budget stop.
 *
 * `room()` is only consulted between batches/pages. On a slow provider the last
 * request can finish *after* the deadline, so the first check afterwards used
 * to record `stopped_ms` late (headroom -8409 ms / -8971 ms in the 30 s
 * reproduction). The guard below fires on the clock, independently of in-flight
 * work, and `room()` then refuses every further request. The in-flight page is
 * still allowed to finish and flush — only *new* work is cut off.
 *
 * 60 s is also the "do not open a new request with less than this left" rule:
 * preprocessing (refresh + planning) is synchronous and cannot be interrupted
 * by a timer, so a budget shorter than the lead is stopped *before* preprocessing
 * rather than recording a stop from inside an overrun. A 90-minute CI budget is
 * unaffected; a 0.2-minute probe stops immediately with a positive headroom.
 */
const BUDGET_STOP_LEAD_MS = 60_000;
/**
 * Provider answers one block may cost: the first answer plus one stricter
 * retry. A block that still fails is kept in English and reported, never
 * appended to the overlay again.
 */
const MAX_BLOCK_ATTEMPTS = 2;

/**
 * Output the script check could not fix after its one retry.
 *
 * A hit is not an error: the translation is kept (the alternative is English
 * prose on the page), but it is named in `run.json`, the JSON batch summary and
 * the CI job summary, so a reviewer sees that `zh-Hant` still came back with
 * `软件` instead of `軟體`. Silence is what made the OpenCC-derived tree look
 * intentional.
 */
function recordScriptWarning(run, {file, kind, issues, text}) {
  if (!run) return;
  run.recordScriptWarning({file, kind, issues, text});
}

/** Print the run's script warnings (the CLI commands that have no summary). */
function reportScriptWarnings(run, stream = process.stdout) {
  if (!run?.scriptWarnings?.length) return;
  stream.write(`script_warning: ${run.scriptWarnings.length}\n`);
  for (const warning of run.scriptWarnings.slice(0, 20)) {
    stream.write(
      `  script_warning ${warning.kind} ${warning.file ?? '?'}: ` +
        `${warning.forms.join('；')} — ${warning.sample}\n`,
    );
  }
}

/** True for the versioned RouterOS docs sections (`docs`, `docs-7.24`, ...). */
function isDocsSection(section) {
  return section.source === 'docs' || section.source.startsWith('versioned_docs/version-');
}

/** Options whose value must be attached with `=`, as in `--section=hardware`. */
const VALUE_OPTIONS = new Set([
  'section',
  'limit',
  'legacy-root',
  'file',
  'files',
  'kinds',
  'concurrency',
  'budget-minutes',
  'max-blocks',
  'locale',
]);

/** Options that are booleans when they carry no `=VALUE`. */
const FLAG_OPTIONS = new Set([
  'dry-run',
  'adopt',
  'allow-cjk-loss',
  'all-locales',
  'no-compile',
  'json',
  'apply',
  // `pending --json --pages`: also list the pages behind the count, so CI can
  // name them instead of only printing a number.
  'pages',
  // `translate --refresh-changed`: rebuild the pages whose English source
  // changed from the translation memory before this batch runs (see
  // `lib/refresh.mjs`). `--no-refresh-changed` overrides the batch script when
  // the refresh itself is what a run must not do.
  'refresh-changed',
  'no-refresh-changed',
]);

/** Commands that translate into a target locale (and therefore validate it). */
const LOCALE_COMMANDS = new Set([
  'import-legacy',
  'apply',
  'translate',
  'align',
  'descriptions',
  'comments',
  'admonitions',
  'tm',
  'pending',
]);

/** A user error in the command line (unknown/bad option); exits 2, not 1. */
class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

const USAGE =
  'usage: node tools/translate/index.mjs <import-legacy|apply|verify|translate|align|pending|descriptions|comments|tm|admonitions|status> [options]\n' +
  '       [--section=NAME] [--locale=NAME] [--all-locales] [--dry-run] [--adopt] [--allow-cjk-loss] [--limit=N] ...\n' +
  '       translate: [--apply] [--budget-minutes=0.5] [--max-blocks=N]\n' +
  '                  [--kinds=blocks,titles,labels,comments,images,descriptions] [--json]\n' +
  '       translate: [--refresh-changed] [--no-refresh-changed]  (rebuild pages whose English source changed)\n' +
  '       align: [--dry-run] [--section=NAME] [--file=REL]  (image references + orphan overlays)\n' +
  'note: an option value must be attached with "=" (--section=hardware); a space is not accepted.\n' +
  `note: --locale defaults to ${DEFAULT_TARGET_LOCALE} and must not be the source locale (en).\n` +
  'note: verify --all-locales and verify --locale are mutually exclusive.\n' +
  'note: `translate --json` writes progress to stderr so stdout carries exactly one JSON summary.\n' +
  'note: --refresh-changed is on in `npm run translate:batch`; config/translation.yml#refresh_changed\n' +
  '      or TRANSLATE_REFRESH_CHANGED=0 turns it off, and --no-refresh-changed overrides one run.\n' +
  'note: --refresh-changed --dry-run reports the refresh only: nothing is written or translated.\n' +
  'note: --help prints this text and exits 0; an unknown option exits 2.\n' +
  'note: `pending --json --pages` adds a per-page list of what is still English.\n' +
  'note: a front-matter `sidebar_label` is planned and counted as `sidebar_labels`; a\n' +
  '      `cli-reference/` command name and a proper noun stay English by policy.';

function parseArgs(argv) {
  const args = {_: []};
  for (const arg of argv) {
    const match = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    if (match) {
      const name = match[1];
      if (match[2] === undefined) {
        if (VALUE_OPTIONS.has(name)) {
          throw new UsageError(`option --${name} needs a value written with "=" (--${name}=VALUE)\n${USAGE}`);
        }
        if (!FLAG_OPTIONS.has(name)) {
          // An unknown option used to be stored and ignored, so a typo ran the
          // command with its default scope instead of failing.
          throw new UsageError(`unknown option: --${name}\n${USAGE}`);
        }
        args[name] = true;
      } else if (match[2] === '' && VALUE_OPTIONS.has(name)) {
        // `--section=` used to read as a falsy value, so `apply` silently ran
        // every section instead of none.
        throw new UsageError(`option --${name} needs a non-empty value (--${name}=VALUE)\n${USAGE}`);
      } else if (!VALUE_OPTIONS.has(name) && !FLAG_OPTIONS.has(name)) {
        throw new UsageError(`unknown option: --${name}\n${USAGE}`);
      } else {
        args[name] = match[2];
      }
      continue;
    }
    // The first bare word is the command. Any further bare word used to be
    // swallowed silently: `apply --section hardware` read `section` as boolean
    // `true`, selected zero sections and printed nothing while exiting 0.
    if (args._.length === 0) {
      args._.push(arg);
      continue;
    }
    throw new UsageError(`unexpected argument: ${arg}; option values must use "--name=value"\n${USAGE}`);
  }
  return args;
}

function readState() {
  if (!fs.existsSync(STATE_FILE)) return {schema: 1, sections: {}, files: {}};
  return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}

function writeState(state) {
  state.generated_at = new Date().toISOString().replace(/\.\d+Z$/, '+00:00');
  writeFileAtomic(STATE_FILE, `${JSON.stringify(state, null, 1)}\n`);
}

/**
 * Parse a numeric option that may be absent.
 *
 * `--budget-minutes=0` is a legitimate request ("check the plan, translate
 * nothing"), so zero is accepted; a negative or non-numeric value is a user
 * error and stops the command before any request is sent.
 */
function optionalNumber(raw, name) {
  if (raw === undefined || raw === true) return null;
  const value = Number(raw);
  if (String(raw).trim() === '' || !Number.isFinite(value) || value < 0) {
    throw new Error(`--${name} must be a non-negative number (got "${raw}")\n${USAGE}`);
  }
  return value;
}

/**
 * What the last batch did, next to the state it changed.
 *
 * `work/translate/run.json` is committed by the workflow, so the next run (and a
 * human reading the repository) can see whether the previous batch stopped on
 * the time budget, on `--max-blocks`, or on an error — instead of guessing from
 * a commit message.
 */
function writeRunJournal({run, pending, client, pendingComments = null}) {
  const journal = {
    schema: 1,
    started_at: run.startedAt.toISOString(),
    finished_at: new Date().toISOString(),
    stopped: run.error ? 'error' : run.stopped ? 'budget' : 'done',
    limit: run.limit,
    budget_minutes: run.budgetMinutes,
    max_blocks: run.maxBlocks,
    // Canonical total, spelled exactly like `checkpoint.counts.translated`:
    // llm_translated + tm_reused. The verifier reads this name; an older
    // journal only carried `translated_blocks`, which is the model-written
    // part (kept below for compatibility).
    translated: run.blocks + run.tmReused,
    translated_blocks: run.blocks,
    translated_titles: run.titles,
    translated_sidebar_labels: run.labels,
    translated_comments: run.comments,
    // Split of what this run wrote: the model (`llm_translated`, also
    // `translated_blocks`) and the memory (`tm_reused`). The pair is what tells a
    // reviewer whether the version trees are duplicating each other.
    llm_translated: run.blocks,
    tm_reused: run.tmReused,
    pages: run.pages,
    block_errors: run.blockErrors,
    // Accepted bilingual notices by policy id (`policy_bilingual=<id>` in the
    // log): proof that a block cleared because of the policy, not a looser
    // language test.
    policy_bilingual: Object.fromEntries(run.policyBilingual),
    // Headings that stayed English after both allowed answers. The page stays
    // pending; this list is what a human (or the next batch) reads by name.
    heading_untranslated: run.headingErrors,
    // Image alignment is structural; a warning here means the page kept an
    // image the source no longer carries (or dropped one it could not place).
    image_alignment_warning: run.imageWarnings.length,
    image_alignment_warnings: run.imageWarnings,
    script_warnings: run.scriptWarnings,
    // What the pre-batch refresh did (null when it did not run): stale pages
    // found, pages rebuilt from the memory, blocks left English for this batch.
    refresh: run.refresh ?? null,
    pending,
    pending_comments: pendingComments,
    // Why blocks were skipped as deliberately English: per-rule counts plus the
    // busiest files. The full per-block record is the committed ledger
    // (`work/translate/intentional-english.json`); this is the summary a CI log
    // and the next run read. `unidentified > 0` fails the run.
    intentional_english: planIntentional ? intentionalSummary(planIntentional) : null,
    tokens: client
      ? {prompt: client.usage.prompt, completion: client.usage.completion, calls: client.usage.calls}
      : null,
    model: client?.config?.model ?? null,
    // `status` is the HTTP status when the run stopped on a provider response
    // (401/402/403/429/...), so a reader does not have to map the code name back
    // to a number. `null` means "not an HTTP failure" (config, timeout, crash).
    error: run.error
      ? {code: run.error.code ?? null, status: run.error.status ?? null, message: run.error.message}
      : null,
  };
  writeFileAtomic(RUN_FILE, `${JSON.stringify(journal, null, 1)}\n`);
  return journal;
}

/**
 * The machine-readable batch summary.
 *
 * The first three keys are the CI contract — `translated` blocks written,
 * `pending` units left, and `stopped` one of `budget|done|error`; the rest is
 * additive context. `limit` names which cap produced `budget`
 * (`budget-minutes`, `max-blocks` or `signal`), because "stopped for the time
 * budget" and "stopped after two test blocks" are very different runs.
 *
 * `translated` is every block this run wrote; `tm_reused` + `llm_translated`
 * split it into the part the memory answered and the part the model answered.
 * They add up to `translated`, and only `llm_translated` was paid for.
 */
function emitTranslateSummary({run, pending, client, json, pendingComments = null}) {
  const stopped = run.error ? 'error' : run.stopped ? 'budget' : 'done';
  // A comment line is prose waiting for translation too: the deploy gate reads
  // `pending`, so it must not reach zero while an English comment is still on
  // the page.
  const pendingUnits = pending.units + (pendingComments ?? 0);
  const payload = {
    translated: run.blocks + run.tmReused,
    tm_reused: run.tmReused,
    llm_translated: run.blocks,
    pending: pendingUnits,
    stopped,
    titles: run.titles,
    sidebar_labels: run.labels,
    comments: run.comments,
    pending_blocks: pending.blocks,
    pending_titles: pending.titles,
    pending_sidebar_labels: pending.labels,
    pending_descriptions: pending.descriptions,
    pending_comments: pendingComments,
    pages: run.pages,
    limit: run.limit,
    intentional_english: planIntentional ? intentionalSummary(planIntentional) : null,
    block_errors: run.blockErrors,
    policy_bilingual: Object.fromEntries(run.policyBilingual),
    heading_untranslated: run.headingErrors.map((entry) => `${entry.file}:${entry.heading}`),
    image_alignment_warning: run.imageWarnings.length,
    image_alignment_warnings: run.imageWarnings,
    script_warning: run.scriptWarnings.length,
    script_warnings: run.scriptWarnings,
    tokens: client ? {prompt: client.usage.prompt, completion: client.usage.completion} : null,
    error: run.error
      ? {code: run.error.code ?? null, status: run.error.status ?? null, message: run.error.message}
      : null,
  };
  if (json) {
    process.stdout.write(`${JSON.stringify(payload)}\n`);
    return payload;
  }
  progress.write(
    `translated blocks=${payload.translated} (llm=${payload.llm_translated} ` +
      `tm=${payload.tm_reused}) titles=${payload.titles} ` +
      `sidebar_labels=${payload.sidebar_labels} comments=${payload.comments} ` +
      `pending_descriptions=${payload.pending_descriptions} ` +
      `pages=${payload.pages} pending=${payload.pending} stopped=${stopped}` +
      `${run.limit ? ` limit=${run.limit}` : ''}` +
      ` script_warning=${payload.script_warning}` +
      `${payload.tokens ? ` tokens(prompt/completion)=${payload.tokens.prompt}/${payload.tokens.completion}` : ''}\n`,
  );
  // One line per policy id, so a CI log says why a block cleared instead of
  // only that the pending number moved.
  for (const [id, count] of Object.entries(payload.policy_bilingual)) {
    progress.write(`policy_bilingual=${id} blocks=${count}\n`);
  }
  if (payload.intentional_english) {
    const rules = Object.entries(payload.intentional_english.rules)
      .map(([rule, count]) => `${rule}=${count}`)
      .join(' ');
    progress.write(
      `intentional_english blocks=${payload.intentional_english.blocks} ` +
        `files=${payload.intentional_english.files} ` +
        `unidentified=${payload.intentional_english.unidentified}` +
        `${rules ? ` rules(${rules})` : ''}\n`,
    );
  }
  for (const warning of run.scriptWarnings.slice(0, 20)) {
    progress.write(
      `  script_warning ${warning.kind} ${warning.file ?? '?'}: ` +
        `${warning.forms.join('；')} — ${warning.sample}\n`,
    );
  }
  for (const heading of payload.heading_untranslated.slice(0, 20)) {
    progress.write(`heading_untranslated=${heading}\n`);
  }
  return payload;
}


/**
 * Does this block contain natural language a translator must render?
 *
 * This is `lib/blocks.mjs#isTranslatableProse`, the same definition the planner,
 * `verify` and the write-back path use. Keeping a second, looser regex here was
 * the bug: `dst-port`, `OFPC_FLOW_STATS`, `MIKROTIK-MIB` and a quoted RouterOS
 * script line all counted as "prose", so an identity answer for notation was
 * retried twice, reported as `model-kept-english-after-retry`, and never
 * entered `keep-english.json` (the page then repeated it every batch). An
 * identity reply for real prose is still a failed translation and is retried.
 */
function hasTranslatableProse(block) {
  return isTranslatableProse(block);
}

/** A block whose first line is an ATX heading (the planner sends it whole). */
function isHeadingBlock(block) {
  return /^\s{0,3}#{1,6}[ \t]+\S/.test(String(block));
}

/**
 * Record one block that could not be translated.
 *
 * Headings get their own line in the summary (`heading_untranslated=…`): they
 * are the visible structure of a page, and silently leaving two headings English
 * was exactly how a page could look done while its sections were not.
 */
function recordFailedBlock(run, {file, block, reason}) {
  run.recordBlockError({file, block, reason});
  // Cross-batch memory of stubborn blocks: the same English block that keeps
  // failing is quarantined after a few batches instead of being paid for again
  // and again. It stays pending (the overlay keeps the English), so this never
  // pretends the work is done.
  if (run.quarantine && block && block !== 'overlay') {
    const hash = blockHash(block);
    const {entry, added} = recordFailure(run.quarantine, {
      file,
      blockHash: hash,
      reason,
      threshold: run.quarantineThreshold,
      cooldownMs: run.quarantineCooldownMs,
    });
    run.quarantineDirty = true;
    if (added) {
      progress.write(
        `quarantine_added=${file}:${hash} failures=${entry.failures} ` +
          `until=${new Date(entry.until).toISOString()}\n`,
      );
    }
  }
  if (isHeadingBlock(block)) {
    run.recordHeadingError({
      file,
      heading: headingText(block) || String(block).split('\n')[0].trim(),
      reason,
    });
  }
}

/**
 * Text segments of a body, with every complete admonition kept as one part.
 *
 * The unit is `splitBlockSpans`, the same one `apply` and `verify` use. This
 * function used to re-implement the split on blank lines and to *skip* any part
 * that contained a fence line, so a paragraph the 7.25 capture glued directly
 * above a fence ("Example `connection-tracking-mode` configuration:" followed by
 * ``` with no blank line) was never queued, and a fence with a blank line inside
 * it produced two half-fence parts that were both skipped. Both shapes are now
 * ordinary blocks: the fence is one code block, the prose around it is prose.
 *
 * Every part is byte-addressable: the separators between blocks are their own
 * parts, so re-joining reproduces the body and a translated part can be swapped
 * back in without touching a single fence byte.
 */



let planTm = null;
/**
 * Blocks that stay English on purpose, shared with CI through
 * `work/translate/keep-english.json` (see `lib/keep-english.mjs`).
 *
 * Without this ledger a standalone checkout (no 26 MB model memory, no 19 MB
 * legacy TM) would re-send every identity block on every batch, so those pages
 * would stay `partial` forever and `pending` could never reach zero.
 */
let planLocks = new Set();
/** Page titles the model answered with the English title (proper nouns). */
let planTitleLocks = new Set();
/** Sidebar labels the model answered with the English label (proper nouns). */
let planLabelLocks = new Set();
/**
 * Blocks skipped as deliberately English, with the rule that decided it.
 *
 * Loaded once per process and saved by the batch command (see
 * `lib/intentional-english.mjs`). Keeping it in memory across the several
 * `planSection` passes of one run is deliberate: the final recount must not
 * drop what the opening plan recorded.
 */
let planIntentional = null;
/** Where progress lines go: stdout, or stderr under `--json`. */
let progress = process.stdout;


/**
 * The deliberately-English prefixes, read once like `forcedSet()`.
 *
 * `translate verify` already skips blocks matching these prefixes; the planner
 * must use the same list or a regulatory paragraph written in French/Russian by
 * the manufacturer stays "pending" forever. One cache per process: planning
 * visits thousands of blocks, so re-reading the YAML per block is wasteful.
 */
let englishOnlyCache = null;
function englishOnlySet() {
  englishOnlyCache = englishOnlyCache || englishOnlyPrefixes();
  return englishOnlyCache;
}

/**
 * Load what the planner needs to decide "is this block still work?".
 *
 * The legacy TM is optional: a fresh CI checkout commits only the small state
 * (locks, run journal, comment memory, `state/translation-state.json`) and keeps
 * the 26 MB model memory and 19 MB legacy TM out of the repository, because the
 * overlays under `i18n/` are the source of truth. A missing TM is therefore a
 * warning, never a failure.
 *
 * A locale repo such as zh-Hant commits no `translation-memory.json` at all but
 * DOES commit `shards/*.json`; those now build a usable global memory. Only a
 * repo with no legacy AND no shards/model/comment memory has a truly empty TM,
 * and even then planning continues from the overlays and locks.
 */
function preparePlan({locale, modelMemory = null} = {}) {
  const legacyFile = path.join(WORK_DIR, 'translation-memory.json');
  planTm = createGlobalTm({workDir: WORK_DIR, locale});
  if (planTm.entries.size === 0) {
    process.stderr.write(
      `note: no translation memory for ${locale} (no legacy, model, shards or comment memory); ` +
        `planning from the overlays and ${relative(WORKSPACE, LOCKS_FILE)} only\n`,
    );
  } else if (!fs.existsSync(legacyFile)) {
    process.stderr.write(
      `note: ${relative(WORKSPACE, legacyFile)} is absent; built a global memory from ` +
        `shards + comment memory for ${locale} (${planTm.entries.size} entries)\n`,
    );
  }
  // Only pay for the 26 MB model memory when the small ledger has to be seeded.
  const seedFrom = fs.existsSync(LOCKS_FILE)
    ? null
    : modelMemory || (fs.existsSync(path.join(WORK_DIR, 'model-memory.json'))
      ? loadModelMemory()
      : null);
  const locks = loadLocks({
    seedFrom,
    warn: (message) => process.stderr.write(`note: ${message}\n`),
  });
  planLocks = locks.blocks;
  planTitleLocks = locks.titles;
  planLabelLocks = locks.labels || new Set();
  planIntentional =
    planIntentional ||
    loadIntentionalLedger({
      warn: (message) => process.stderr.write(`warning: ${message}\n`),
    });
  return {
    tm: planTm,
    locks: planLocks,
    titleLocks: planTitleLocks,
    labelLocks: planLabelLocks,
  };
}

/**
 * Is this block deliberately English?
 *
 * `config/force-translate.yml` can force a block back into the queue; a page
 * patch can pin its wording; the `config/english-only-blocks.yml` prefixes, the
 * keep-English ledger and the TM identity entries say the model has nothing
 * better to offer. The prefix list is shared with `translate verify`, so both
 * gates agree on what is intentionally non-English.
 */
function keepEnglishBlock(block, patch, section = '', locale = DEFAULT_TARGET_LOCALE) {
  return deliberatelyEnglishReason(block, {
    forced: forcedBlocks(),
    englishOnly: englishOnlySet(),
    locks: planLocks,
    tm: planTm,
    patch,
    section,
    locale,
  });
}

/**
 * Record a deliberate skip and return its reason.
 *
 * `file` is the source page (section root + relative path), so the ledger is
 * readable without the planner's section table. A reason-less skip is recorded
 * as `unidentified`; the batch summary reports it and the run fails closed.
 */
function noteSkip(file, block, reason) {
  if (!reason) return reason;
  if (planIntentional) recordIntentional(planIntentional, {file, block, rule: reason});
  return reason;
}

/**
 * The translation memory's answer for one planned block, or null.
 *
 * This is the lookup `apply` and `derive` already use (`lookupBlockLines`): the
 * key is `normalize(english)`, so link targets, image paths and the
 * `/docs/7.25/`-style version prefix a capture leaves in a table cell are
 * blanked before the comparison. That is what lets one version tree answer for
 * the others — the same paragraph in `docs` and in every `docs-<version>` tree
 * differs only in those targets, so a block translated once is reused instead of
 * being sent to the model again and coming back with different wording.
 *
 * An identity entry ("the translation is the English") is *not* a reuse: that is
 * the keep-English decision `keepEnglishBlock` owns, and writing it here would
 * mark prose as translated. A block pinned by `config/force-translate.yml` must
 * reach the model for the same reason, so identity stays null.
 *
 * The wording must also already be in this locale's writing system. The merged
 * store is per locale, but an entry can still come from a page that was copied
 * between branches, and a reuse writes bytes no retry can correct (the block is
 * no longer English, so nothing looks at it again). A wrong-script answer is
 * therefore skipped and the block goes to the model, exactly as if the memory
 * had missed.
 */
function tmBlockTranslation(block, locale = DEFAULT_TARGET_LOCALE) {
  if (!planTm) return null;
  const value = lookupBlockLines(planTm, block);
  if (value === null) return null;
  // The memory keeps the link targets of the page it was captured from
  // (`/docs/7.24/...`). The block being rebuilt carries this page's targets, so
  // judging the raw memory value compared different spellings of the same route
  // and rejected a perfectly good translation as `structure`; `apply` would
  // have retargeted it anyway. Do it before the acceptance test, exactly as
  // the writer will.
  let text;
  try {
    text = String(retargetLinks(String(value).trim(), block)).trim();
  } catch {
    return null;
  }
  if (!text) return null;
  // Re-wrap identifiers the memory left as plain text (`key-id`, not
  // `` `key-id` ``): the assessment measures inline code, so this is the
  // difference between a reusable entry and paying the model again.
  text = repairInlineCode(block, text).text;
  // The memory value was written once and is replayed as if the model had just
  // produced it. Repair its MDX skeleton (restored escapes, dropped tags) before
  // judging it: a value whose only sin is a bare `<REASON>` where the source has
  // `\<REASON\>` is a good translation, and rejecting it only buys the same
  // sentence again from the model.
  if (mdxTagSequence(text).join('\u0000') !== mdxTagSequence(block).join('\u0000')) {
    const repaired = repairMdxTags(block, text);
    if (repaired.unfixable) return null;
    text = repaired.text;
  }
  if (normalize(text) === normalize(block)) return null;
  if (scriptIssues(text, locale).length) return null;
  // A memory entry is written to the overlay as if the model had produced it,
  // so it passes the same acceptance test. A meta reply or a half-copied
  // paragraph stored once would otherwise be replayed on every batch; a bad
  // entry is simply a miss and the block is translated again.
  if (!assessTranslation({source: block, output: text, locale, kind: 'tm'}).ok) return null;
  // The answer must also *finish* the block. A memory value can pass the
  // language test and still leave English behind - a heading copied back with
  // a translated paragraph glued on is the real case that stalled a page for
  // six batches: every run wrote the same value, the heading stayed English,
  // and the planner queued the very block that had just been written. The
  // planner's own unit test is authoritative here, and a value that grew a
  // second block would corrupt the page even if both blocks are Chinese.
  if (splitBlockSpans(text).length !== 1) return null;
  if (pendingSegments(text).blocks.length > 0) return null;
  return text;
}

/**
 * Which units one run may send: `blocks`, `title`, or both.
 *
 * A full run used to mean every pending unit in every section, which is the
 * right default for a fresh release but the wrong tool for a targeted repair:
 * a page whose title is still English and a page whose warning is still English
 * are different jobs with different costs. `--kinds` narrows the plan without
 * touching what `apply` / `derive` read.
 */
function parseKinds(raw) {
  // `comments` and `images` default on: a batch is supposed to leave the
  // overlay structurally aligned, and comment lines are prose too. `--kinds`
  // is for narrowing a targeted repair (for example `--kinds=blocks`), so an
  // explicit list only enables what it names.
  if (!raw || raw === true) {
    return {blocks: true, title: true, labels: true, comments: true, images: true, descriptions: true};
  }
  const names = String(raw)
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) {
    return {blocks: true, title: true, labels: true, comments: true, images: true, descriptions: true};
  }
  const has = (name, alias = null) =>
    names.includes(name) || (alias !== null && names.includes(alias));
  return {
    blocks: has('blocks'),
    title: has('title', 'titles'),
    // `sidebar_label` is a front-matter unit next to the title; the CLI knows it
    // as `labels` and as the explicit `sidebar-labels`.
    labels: has('labels', 'sidebar-labels'),
    comments: has('comments'),
    images: has('images'),
    descriptions: has('descriptions'),
  };
}

/**
 * The proper-noun whitelist of one locale, built once per process.
 *
 * `buildWhitelist` reads `config/glossary/<locale>.yml`; planning visits every
 * page of every section, so the file is read once and reused.
 */
const whitelistByLocale = new Map();
function whitelistFor(locale) {
  const key = locale || DEFAULT_TARGET_LOCALE;
  if (!whitelistByLocale.has(key)) whitelistByLocale.set(key, buildWhitelist(key));
  return whitelistByLocale.get(key);
}

function planSection(
  section,
  {
    limit,
    only,
    files,
    kinds = {blocks: true, title: true, labels: true},
    locale = section.locale || DEFAULT_TARGET_LOCALE,
    // Pre-walked source list (the incremental checkpoint re-plans one page and
    // must not re-walk the whole tree for it) and the batch order (applied
    // before `limit`, so a capped repair run selects the cheapest pages).
    sourceFiles = null,
    order = null,
  },
) {
  const sourceBase = path.join(REPO, section.source);
  const overlayBase = path.join(REPO, section.overlay);
  // The gate (`verify`) and this planner must use one description verdict; the
  // English-only console prefixes are read once for the whole section.
  const descriptionEnglishOnly = englishOnlySet();
  const items = [];
  for (const sourcePath of sourceFiles || walkMarkdown(sourceBase)) {
    const rel = relative(sourceBase, sourcePath);
    if (only && rel !== only) continue;
    if (files && files.size && !files.has(rel)) continue;
    // Whole-page exclusions never become work: no block/title/label/description
    // reaches the model, and no Chinese TM entry is consulted for this page.
    if (isTranslationExcluded(section, rel)) continue;
    const overlayPath = path.join(overlayBase, rel);
    const source = fs.readFileSync(sourcePath, 'utf8');
    const {frontMatter: sourceFm, body: sourceBody} = splitFrontMatter(source);
    const overlay = fs.existsSync(overlayPath)
      ? fs.readFileSync(overlayPath, 'utf8')
      : renderDocument(sourceFm, sourceBody);
    const overlayDoc = splitFrontMatter(overlay);
    // A polluted overlay (a model meta reply copied in round after round, or a
    // page that grew far past its source) must not be translated *from*: the
    // next batch would keep the junk and add one more block to it. Planning
    // from the English source makes the page fully pending again, and the
    // atomic page write below replaces the file with the rebuilt document.
    const plannedOverlay = planOverlay({
      sourceFm,
      sourceBody,
      overlayFm: overlayDoc.frontMatter,
      overlayBody: overlayDoc.body,
    });
    const overlayFm = plannedOverlay.frontMatter;
    const overlayBody = plannedOverlay.body;
    const patch = loadPatch(locale, section.name, rel);
    const planned = pendingSegments(overlayBody);
    const parts = planned.parts;
    const indices = planned.indices;
    // Every heading verify counts as debt reaches the model: `must_translate`
    // still outranks keep-english.json, page patches and TM identity entries,
    // and the structural (unconfigured) case now does too. A heading-only block
    // verify exempts is skipped outright, so a technical title can never re-enter
    // the queue through the general prose test. Non-heading blocks keep the old
    // keep-English behaviour unchanged.
    // The English source blocks are only split when a policy block actually
    // occurs: `policySatisfiedBlock` needs them to prove that a bilingual
    // overlay still keeps the legal original, and most pages have no policy.
    let sourceBlockTexts = null;
    const sourceTexts = () => {
      sourceBlockTexts ??= splitBlockSpans(sourceBody).map((span) => span.text);
      return sourceBlockTexts;
    };
    const ledgerFile = path.posix.join(section.source, rel.replace(/\\/g, '/'));
    const skippedBlocks = new Set();
    const skip = (block) => {
      if (isPlannableHeading(block)) return null;
      if (isExemptHeadingBlock(block)) {
        skippedBlocks.add(normalize(block));
        return noteSkip(ledgerFile, block, 'heading-exempt');
      }
      // A bilingual legal notice that already satisfies its policy is done:
      // its original-language half would otherwise look like English debt
      // forever. `policySatisfiedBlock` still requires target-language text, so
      // an untouched English notice stays pending.
      if (policySatisfiedBlock(block, {section: section.name, locale, sourceBlocks: sourceTexts})) {
        skippedBlocks.add(normalize(block));
        return noteSkip(ledgerFile, block, 'policy-satisfied');
      }
      const reason = keepEnglishBlock(block, patch, section.name, locale);
      if (reason) skippedBlocks.add(normalize(block));
      return noteSkip(ledgerFile, block, reason);
    };
    const blocks = kinds.blocks ? planned.blocks.filter((block) => !skip(block)) : [];
    const admonitionBlocks = blocks.filter((block) => isTranslatableAdmonition(block));
    // Reported apart: these are the warnings that used to be invisible because
    // the whole block was classified as code.
    const fencedAdmonitions = blocks.filter((block) => isFencedAdmonition(block)).length;
    if (planned.blocks.length !== blocks.length || (patch && patch.keepEnglish.size)) {
      // keep the indices aligned with the filtered block list
      const kept = [];
      for (const index of planned.indices) {
        if (!skip(parts[index].value)) kept.push(index);
      }
      indices.length = 0;
      indices.push(...kept);
    }
    // No silent structural skip: a JSX block that renders natural-language text
    // but did not become a unit (a future policy, an unsupported expression) is
    // recorded in the audit ledger with a rule id. `verify` counts the same
    // text as debt, so the entry is a trail, not a permission.
    {
      const plannedIndices = new Set(indices);
      for (let index = 0; index < parts.length; index++) {
        if (parts[index].kind !== 'text' || parts[index].code) continue;
        if (plannedIndices.has(index)) continue;
        const block = parts[index].value;
        if (skippedBlocks.has(normalize(block))) continue;
        // Already translated (or already carrying target-script policy text):
        // nothing is being skipped silently.
        if (targetScriptPresent(block, locale)) continue;
        if (!jsxVisibleText(block)) continue;
        noteSkip(ledgerFile, block, 'jsx-structural-text');
      }
    }
    const cliPage = isDocsSection(section) && rel.startsWith('cli-reference/');
    const title = readField(overlayFm, 'title');
    // A hardware model in `config/glossary` / `config/technical-headings.yml` is
    // data, not prose: the planner never sends it to the model, and a previous
    // run's Chinese wording is repaired back to the configured spelling on the
    // next pass. The English source, not the possibly polluted overlay, decides.
    const sourceTitle = readField(sourceFm, 'title');
    const canonicalTitle = canonicalProductName(sourceTitle || title, locale);
    const productTitleRepair =
      canonicalTitle && normalize(title || '') !== normalize(canonicalTitle) ? canonicalTitle : null;
    // A lock or the CLI-page exclusion only silences a title that is policy
    // English (a product, protocol, model or command). English prose stays a
    // pending unit: a model that answers it with the English title must not be
    // able to freeze it (the lock is recorded only for policy titles below).
    const titlePolicyEnglish = titleIsPolicyEnglish(title, {locale, section: section.name});
    const needsTitle = Boolean(
      kinds.title &&
        !canonicalTitle &&
        !(patch && patch.title) &&
        !(planTitleLocks.has(normalize(title || '')) && titlePolicyEnglish) &&
        !(cliPage && titlePolicyEnglish) &&
        title &&
        !CJK.test(title) &&
        !/^[a-z0-9/._-]+$/.test(title),
    );
    // `sidebar_label` is the text the sidebar renders, and Docusaurus prefers it
    // over the translated catalogue, so an English label is an English sidebar
    // entry even on a fully translated page. It is planned like the title: a
    // command name (`cli-reference/`) and a proper noun are policy, not work.
    const labelEnglish = readField(overlayFm, 'sidebar_label') ?? readField(sourceFm, 'sidebar_label') ?? sidebarItemLabel(section, rel);
    const canonicalLabel = canonicalProductName(
      readField(sourceFm, 'sidebar_label') || labelEnglish,
      locale,
    );
    const productLabelRepair =
      canonicalLabel && normalize(labelEnglish || '') !== normalize(canonicalLabel)
        ? canonicalLabel
        : null;
    const needsLabel = Boolean(
      kinds.labels &&
        !canonicalLabel &&
        !cliPage &&
        labelEnglish &&
        !(patch && patch.sidebar_label) &&
        !planLabelLocks.has(normalize(labelEnglish)) &&
        needsSidebarLabelTranslation(labelEnglish, {
          rel,
          whitelist: whitelistFor(locale),
        }),
    );
    // A description copied from the English front matter (or left blank) is a
    // pending unit too. Counting it here — not in `verify` — makes the gate see
    // a page whose body is fully translated but whose metadata is still English.
    const sourceDescription = readField(sourceFm, 'description');
    const overlayDescription = readField(overlayFm, 'description');
    // One shared verdict with `verify.descriptionVerdict`: blank, copied or
    // still-English prose is pending; model-dense values and the English-only
    // console prefixes are intentional and must not be queued or counted.
    const needsDescription = Boolean(
      kinds.descriptions &&
        needsDescriptionTranslation(sourceDescription, overlayDescription, descriptionEnglishOnly),
    );
    if (
      blocks.length === 0 &&
      !needsTitle &&
      !needsLabel &&
      !needsDescription &&
      !productTitleRepair &&
      !productLabelRepair &&
      // A polluted overlay has to be rewritten even when its English source has
      // no translatable unit left: the batch is the only writer that can
      // replace the file with the rebuilt document.
      !plannedOverlay.rebuilt
    ) {
      continue;
    }
    items.push({
      rel,
      overlayPath,
      sourceBody,
      // Kept so `processItem` can record the page's source fingerprint and its
      // block fingerprints in the state; the refresh pass compares them.
      sourceRaw: source,
      sourceSha: sha256Hex(source),
      // `processItem` reads `item.sourceFm` for the front-matter `description`
      // (see the description branch there). Without it `readField(undefined,
      // 'description')` returns null and that branch can never fire, so a run
      // with `--kinds=descriptions` planned the page but sent no request.
      sourceFm,
      overlayFm,
      overlayBody,
      // The overlay was discarded and the page planned from English again.
      // `processItem` writes the rebuilt document (English for every block it
      // does not translate), so the polluted bytes cannot survive.
      rebuilt: plannedOverlay.rebuilt,
      rebuildReason: plannedOverlay.health.reason,
      parts,
      indices,
      blocks,
      admonitions: admonitionBlocks.length,
      fencedAdmonitions,
      admonitionSamples: admonitionBlocks.slice(0, 2).map((block) => block.split('\n')[0].trim()),
      needsTitle,
      title,
      productTitleRepair,
      needsLabel,
      label: labelEnglish,
      productLabelRepair,
      needsDescription,
      description: overlayDescription,
    });
    // With an order the selection happens after sorting, so every page is
    // planned first; without one this keeps the original early exit.
    if (!order && limit && items.length >= limit) break;
  }
  if (order) {
    items.sort(order);
    if (limit && items.length > limit) items.length = limit;
  }
  return items;
}

/**
 * How much translation work is left, over every section of one locale.
 *
 * This is the number the deploy gate reads, and it is deliberately the *same*
 * plan `translate` would execute: pending blocks (`item.blocks`, already
 * filtered by the keep-English locks and the TM) plus pages whose title is still
 * English. `verify` answers a different question — it reports
 * `untranslatedBlocks` / `untranslatedAdmonitions` over *prose paragraphs and
 * admonitions* only, skipping lines that start with `#`, `<` or `|` — so it
 * under-counts (headings and tables never appear), so `pending` and
 * `verify` are complementary gates: `verify` now also fails on the prose
 * blocks it does see, while `pending` covers the units it cannot see.
 *
 * `pageList` names the pages behind the count (`section`, `path`, `blocks`,
 * `title`) so CI can say *which* pages are still English. It is capped at
 * `PAGE_LIST_LIMIT` rows; `pageListTruncated` says whether the cap was hit.
 * `state/translation-state.json` is **not** a substitute: its `pendingBlocks`
 * also counts blocks kept in English on purpose and does not go to zero.
 */
const PAGE_LIST_LIMIT = 5000;

function countPending(sections) {
  const bySection = {};
  const pageList = [];
  let pageListTruncated = false;
  let blocks = 0;
  let titles = 0;
  let labels = 0;
  let descriptions = 0;
  let pages = 0;
  for (const section of sections) {
    const items = planSection(section, {
      limit: 0,
      kinds: {blocks: true, title: true, labels: true, descriptions: true},
    });
    let sectionBlocks = 0;
    let sectionTitles = 0;
    let sectionLabels = 0;
    let sectionDescriptions = 0;
    for (const item of items) {
      sectionBlocks += item.blocks.length;
      if (item.needsTitle) sectionTitles += 1;
      if (item.needsLabel) sectionLabels += 1;
      if (item.needsDescription) sectionDescriptions += 1;
      if (item.blocks.length > 0 || item.needsTitle || item.needsLabel || item.needsDescription) {
        pages += 1;
        if (pageList.length < PAGE_LIST_LIMIT) {
          pageList.push({
            section: section.name,
            path: item.rel,
            blocks: item.blocks.length,
            title: item.needsTitle,
            sidebar_label: item.needsLabel,
            description: item.needsDescription,
          });
        } else {
          pageListTruncated = true;
        }
      }
    }
    blocks += sectionBlocks;
    titles += sectionTitles;
    labels += sectionLabels;
    descriptions += sectionDescriptions;
    if (sectionBlocks > 0 || sectionTitles > 0 || sectionLabels > 0 || sectionDescriptions > 0) {
      bySection[section.name] = {
        blocks: sectionBlocks,
        titles: sectionTitles,
        sidebar_labels: sectionLabels,
        descriptions: sectionDescriptions,
      };
    }
  }
  return {
    blocks,
    titles,
    labels,
    descriptions,
    pages,
    units: blocks + titles + labels + descriptions,
    bySection,
    pageList,
    pageListTruncated,
  };
}

/**
 * Align every overlay's image references with its English source.
 *
 * This is the pass that fixes a page whose *only* change was an image: the
 * translation batch never plans such a page (there is no English left in the
 * overlay), so without this it would keep a stale picture set until some text
 * changed. Only image Markdown is touched; prose and fences stay byte-identical.
 * It also removes overlay files whose source page was deleted, because a
 * leftover page renders at a route the English site no longer has.
 */
function alignOverlayImages(sections, {dryRun = false, only = null, files = null, run = null, progress = process.stdout} = {}) {
  const summary = {pages: 0, changed: 0, added: 0, removed: 0, replaced: 0, warnings: 0, orphans: 0, orphansRemoved: 0};
  for (const section of sections) {
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    const sourceRels = new Set(walkMarkdown(sourceBase).map((file) => relative(sourceBase, file)));
    for (const rel of sourceRels) {
      if (only && rel !== only) continue;
      if (files && files.size && !files.has(rel)) continue;
      const overlayPath = path.join(overlayBase, rel);
      if (!fs.existsSync(overlayPath)) continue;
      if (isPreservedOverlay(rel, section.name)) continue;
      summary.pages += 1;
      const source = fs.readFileSync(path.join(sourceBase, rel), 'utf8');
      const target = fs.readFileSync(overlayPath, 'utf8');
      const {body: sourceBody} = splitFrontMatter(source);
      const {frontMatter, body} = splitFrontMatter(target);
      // A page-relative source URL must be rebased onto the overlay's location;
      // passing both directories also lets the aligner recognise the already
      // rebased form of the same asset instead of rewriting it every run.
      const aligned = imageAlignment(sourceBody, body, {
        sourceDir: path.posix.dirname(`${section.source}/${rel}`),
        overlayDir: `${section.overlay}/${rel}`,
      });
      for (const warning of aligned.warnings) {
        summary.warnings += 1;
        run?.recordImageWarning({file: `${section.name}/${rel}`, reason: warning.reason, url: warning.url});
      }
      if (aligned.body !== body) {
        summary.changed += 1;
        summary.added += aligned.added;
        summary.removed += aligned.removed;
        summary.replaced += aligned.replaced;
        if (!dryRun) writeFileAtomic(overlayPath, renderDocument(frontMatter, aligned.body));
        if (dryRun) {
          progress.write(
            `${section.name}/${rel}: images ${images(sourceBody).length} -> ${images(body).length} ` +
              `(+${aligned.added} -${aligned.removed} ~${aligned.replaced})\n`,
          );
        }
      }
    }
    // A page the source dropped must not survive as an overlay: `verify`
    // reports it as `extra` and the build publishes a route that no longer
    // exists upstream. Filters (`--file`/`--files`) disable pruning so a
    // targeted run cannot delete the rest of the tree.
    if (!only && !(files && files.size) && fs.existsSync(overlayBase)) {
      for (const overlayFile of walkMarkdown(overlayBase)) {
        const rel = relative(overlayBase, overlayFile);
        if (sourceRels.has(rel)) continue;
        summary.orphans += 1;
        if (!dryRun) {
          fs.rmSync(overlayFile);
          summary.orphansRemoved += 1;
        }
      }
    }
  }
  return summary;
}

/**
 * Write comments already in the comment memory into the overlays.
 *
 * `translateComments` only fills `work/translate/comment-memory.json`; without
 * this pass the memory entry would never reach the page, so a comment batch
 * would look successful while the overlay still carried English. Only
 * line-leading `#` comments approved by `classifyComment` are rewritten.
 */
function applyCommentTranslations(sections, {dryRun = false, only = null, files = null} = {}) {
  const memory = loadCommentMemory();
  const summary = {pages: 0, changed: 0, hits: 0, misses: 0};
  for (const section of sections) {
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    for (const sourcePath of walkMarkdown(sourceBase)) {
      const rel = relative(sourceBase, sourcePath);
      if (only && rel !== only) continue;
      if (files && files.size && !files.has(rel)) continue;
      const overlayPath = path.join(overlayBase, rel);
      if (!fs.existsSync(overlayPath)) continue;
      if (isPreservedOverlay(rel, section.name)) continue;
      summary.pages += 1;
      const target = fs.readFileSync(overlayPath, 'utf8');
      const {frontMatter, body} = splitFrontMatter(target);
      const applied = translateCodeComments(body, (key) => memory.get(key) ?? null);
      summary.hits += applied.hits;
      summary.misses += applied.misses.length;
      if (applied.body !== body) {
        summary.changed += 1;
        if (!dryRun) writeFileAtomic(overlayPath, renderDocument(frontMatter, applied.body));
      }
    }
  }
  return summary;
}

/**
 * Replace every fenced region of `translated` with the source's bytes.
 *
 * Fence count mismatch (the model invented or dropped a fence) falls back to
 * the whole source block: an English block is acceptable, a corrupted code
 * sample is not.
 */
function keepFences(source, translated) {
  if (!/(^|\n)\s*(```|~~~)/.test(source)) return translated;
  const ranges = (text) => {
    const lines = text.split('\n');
    const mask = fenceMask(text);
    const out = [];
    let start = -1;
    for (let i = 0; i < lines.length; i++) {
      if (!mask[i]) {
        if (start !== -1) {
          out.push([start, i - 1]);
          start = -1;
        }
        continue;
      }
      if (start === -1) start = i;
    }
    if (start !== -1) out.push([start, lines.length - 1]);
    return {lines, ranges: out};
  };
  const a = ranges(source);
  const b = ranges(translated);
  if (a.ranges.length !== b.ranges.length) return source;
  const lines = [...b.lines];
  for (let i = 0; i < a.ranges.length; i++) {
    const [from, to] = b.ranges[i];
    const replacement = a.lines.slice(a.ranges[i][0], a.ranges[i][1] + 1);
    lines.splice(from, to - from + 1, ...replacement);
    // Splice shifts later ranges; recompute the offset by the length delta.
    const delta = replacement.length - (to - from + 1);
    for (let j = i + 1; j < b.ranges.length; j++) {
      b.ranges[j][0] += delta;
      b.ranges[j][1] += delta;
    }
  }
  return lines.join('\n');
}

/**
 * Rebuild a translated admonition around the English container.
 *
 * The model may translate the `:::note` line, drop the closing `:::` or reflow
 * the paragraphs. When its reply still parses as the same container type, the
 * English container and markers are reproduced and only title/body text is taken
 * from the reply; otherwise the English block wins, because half an admonition
 * does not compile.
 */
function restoreAdmonition(english, translated) {
  const source = splitAdmonitions(english);
  if (!source) return translated;
  const target = splitAdmonitions(translated);
  // The answer may be the body only, or the container without its closing
  // marker. The container and the closing `:::` are structure, so rebuild them
  // from the English source around whatever body came back instead of throwing
  // a usable translation away and recording an echo.
  if (!target || target.type !== source.type || target.tail === '') {
    if (source.tail === '') return english;
    const body = (target && target.type === source.type ? target.body : String(translated ?? '')).trim();
    if (!body || /^[ \t]*:{3,}/m.test(body)) return english;
    return renderAdmonition({...source, body}, (text) => text);
  }
  const pairs = new Map();
  const add = (from, to) => {
    if (from && to) pairs.set(normalize(from), to);
  };
  add(source.title, target.title);
  const fromBody = bodyParagraphs(source.body);
  const toBody = bodyParagraphs(target.body);
  for (let i = 0; i < Math.min(fromBody.length, toBody.length); i++) add(fromBody[i], toBody[i]);
  return renderAdmonition(source, (text) => pairs.get(normalize(text)) ?? null);
}

/**
 * The extra rule sent on the single strict retry after a translation lost its
 * MDX structure. It names the concrete failure shapes seen in the release gate
 * (`</ArgTableRow>` dropped, a tag-only line merged into prose) rather than
 * repeating the generic prompt.
 */
const STRICT_MDX_RULES = `The previous answer was not valid MDX. Repeat the translation and obey every rule:
- Reproduce every MDX/HTML tag exactly as it appears in the input: same name, same attributes, same case, same line breaks, same nesting order.
- Never drop a closing tag (</ArgTableRow>, </ArgTable>, </Tabs>, </TabItem>) and never move a tag to another line.
- A line that contains only a tag in the input must contain only that tag in the answer.
- Do not invent tags or HTML comments (<!-- ... -->); MDX has no HTML comment syntax.
- Translate only prose. Keep code spans, link targets and blank lines unchanged.
Output only the block, with no preface, no explanation and no code fence.`;

/** Same tag sequence, in order: the cheap structure test for one block. */
function sameMdxSequence(left, right) {
  const a = mdxTagSequence(left);
  const b = mdxTagSequence(right);
  return a.length === b.length && a.every((tag, index) => tag === b[index]);
}

/**
 * Keep a translated block's component structure equal to its English source.
 *
 * A tag sequence that already matches is left alone (the page-level check still
 * validates the whole document). A mismatch is repaired from the source
 * skeleton by `repairMdxTags`; `unfixable` means the repair could not produce
 * parseable MDX and the caller must retry or keep the English block.
 */
function alignMdxStructure(source, target) {
  // Restore inline code before the tag test: a translation that kept every tag
  // but dropped the backticks around an identifier is a structure failure the
  // assessment reports, and the retry only asks for the same text again.
  const code = repairInlineCode(source, target);
  // A wide table is one block; restoring the rows the model broke keeps the
  // rest of the table translated instead of losing the whole block.
  const table = repairTableRows(source, code.text);
  if (table.changed) code.text = table.text;
  // Attribute literals of JSX components are structure around translated text:
  // rebuild them from the source skeleton (keys, hrefs, icons, numbers) with
  // the answer's translated values. A null rebuild means the answer cannot be
  // mapped onto the source, which is the same "unfixable" verdict as a broken
  // tag sequence.
  const alignJsx = (text, repaired) => {
    const jsx = reconcileJsxProps(source, text);
    if (jsx === null) return {text: source, unfixable: true, repaired};
    return {text: jsx.text, unfixable: false, repaired: repaired || jsx.changed};
  };
  if (sameMdxSequence(source, code.text)) {
    return alignJsx(code.text, code.changed || table.changed);
  }
  const repaired = repairMdxTags(source, code.text);
  if (repaired.unfixable) {
    return {text: repaired.text, unfixable: true, repaired: repaired.changed || code.changed || table.changed};
  }
  return alignJsx(repaired.text, repaired.changed || code.changed || table.changed);
}

/**
 * The one retry prompt after an identity answer.
 *
 * A prose table needs a table instruction: the paragraph wording made the
 * model treat the whole table as one technical unit and answer with its
 * input. The row-level repair in the batch loop is the fallback when this
 * still does not translate a row.
 */
function identityRetryPrompt(locale, block) {
  if (tableRowsUntranslated(block, {names: policyNames(locale)}).length > 0) {
    return (
      `Translate the prose in this Markdown table into ${targetLanguage(locale)}. ` +
      'This is a documentation table, not a parameter table: translate every cell that carries ' +
      'an English sentence or phrase, and keep parameter names, enum values, model names, ' +
      'commands and identifiers in English. Keep every row, `|` separator, HTML/MDX tag, ' +
      `attribute, link target and inline code span exactly as written. Output only the table:\n\n${block}`
    );
  }
  // A JSX element with text content is structure around a sentence: the model
  // kept the body English because it read the whole line as a component tag.
  // Name the text to translate and repeat that only the tags/attributes are
  // structure, so the answer is the complete element with its body rendered.
  const wrapped = /^(\s*<[A-Za-z][^>]*>)([\s\S]*?)(<\/[A-Za-z][^>]*>\s*)$/.exec(block);
  const inner = wrapped?.[2]?.trim() ?? '';
  if (inner && /[A-Za-z]{2,}/.test(inner) && !/</.test(inner)) {
    return (
      `Translate the text between the MDX tags in this block into ${targetLanguage(locale)}. ` +
      'The tags and their attributes are structure: keep every tag, attribute name and identifier ' +
      'byte for byte. Translate the sentence between the tags (and any natural-language attribute ' +
      'value); keep inline code spans unchanged. Output only the complete block:\n\n' +
      block
    );
  }
  return (
    `Translate this documentation paragraph into ${targetLanguage(locale)}. ` +
    'Keep only tool names, product names, commands, paths, code and other ' +
    'technical identifiers in English; translate every ordinary English ' +
    'sentence. Output only the translation:\n\n' +
    block
  );
}

/**
 * One JSX element split into its opening tag, body and matching closing tag.
 *
 * Only a simple element (`<Tag ...>body</Tag>`, no `>` inside an attribute
 * value) is returned; anything else is null and keeps the ordinary path.
 */
function splitJsxBody(block) {
  const match = /^(\s*<([A-Za-z][\w.:-]*)\b[^>]*>)([\s\S]*?)(<\/\2\s*>\s*)$/.exec(
    String(block ?? ''),
  );
  if (!match) return null;
  return {open: match[1], inner: match[3], close: match[4]};
}

/**
 * A cached (TM / model-memory) translation is only reusable when it can be
 * written as valid MDX. The memory keeps whatever the model produced once, so a
 * single bad answer would otherwise be replayed on every later batch; an
 * unusable entry is reported as a miss and translated again.
 */
function guardCachedBlock(source, target) {
  const structure = alignMdxStructure(source, stripMdxHtmlComments(target));
  return structure.unfixable ? {ok: false, text: source} : {ok: true, text: structure.text};
}

/**
 * `validateMdxDocument` memoised by document digest.
 *
 * A batch validates each page it writes, and the English source of a page is
 * also the target of its overlay rebuild, so the same bytes are asked about
 * repeatedly. The compile is the expensive part (~8 ms for a CLI page).
 */
const mdxVerdictCache = new Map();
async function cachedMdxVerdict(text) {
  const key = sha256Hex(text);
  if (!mdxVerdictCache.has(key)) mdxVerdictCache.set(key, await validateMdxDocument(text));
  return mdxVerdictCache.get(key);
}


/** A translation usable as one paragraph, or null when it must be retried. */
function acceptsUnit(original, translated) {
  const value = String(translated ?? '').trim();
  if (!value || value === original) return null;
  // A translation carries Chinese. The model occasionally answers with an
  // English paraphrase or with the source plus a note ("Wait — I need to
  // translate. Let me output …"); neither is a translation, and writing it into
  // the page leaves English prose that the counters cannot see.
  if (!/[\u4e00-\u9fff]/.test(value)) return null;
  // One unit is one paragraph: a blank line inside the reply would split the
  // admonition body, and a fence would inject code into the container.
  if (/\n[ \t]*\n/.test(value)) return null;
  if (/(^|\n)\s*(?:`{3,}|~{3,})/.test(value)) return null;
  return value;
}

/** Translate one paragraph; one stricter retry when the reply is unusable. */
async function translateUnit(unit, client, {locale = DEFAULT_TARGET_LOCALE, file = null, run = null} = {}) {
  const guard = (text) =>
    guardScript({
      client,
      text,
      locale,
      file,
      kind: 'admonition',
      rewrite: (value) => acceptsUnit(unit, value),
      record: (warning) => recordScriptWarning(run, warning),
    });

  const first = acceptsUnit(unit, await client.chat(unit));
  if (first && assessTranslation({source: unit, output: first, locale, kind: 'admonition'}).ok) {
    return (await guard(first)).text;
  }
  const retry = acceptsUnit(unit, await client.chat(paragraphRetryPrompt(locale, unit)));
  if (!retry || !assessTranslation({source: unit, output: retry, locale, kind: 'admonition'}).ok) {
    return null;
  }
  return (await guard(retry)).text;
}

/**
 * Translate one warning that carries a code sample, unit by unit.
 *
 * Sending the whole `:::note … :::` block to the model hands it the command
 * inside the warning, and the model does translate command labels. The
 * container, the closing `:::` and every fenced paragraph are structure; only
 * the title and prose paragraphs are language. `renderAdmonition` already draws
 * that line when rebuilding, so the unit list is taken from it (by recording
 * the callbacks) instead of duplicating the rule here.
 */
async function translateFencedAdmonition(block, client, context = {}) {
  const parts = splitAdmonitions(block);
  if (!parts) return block;
  const units = [];
  renderAdmonition(parts, (unit) => {
    units.push(unit);
    return null;
  });
  const code = codeParagraphs(parts.body);
  const translations = new Map();
  for (const unit of units) {
    if (code.has(unit)) continue;
    const translated = await translateUnit(unit, client, context);
    if (translated) translations.set(unit, translated);
  }
  if (translations.size === 0) {
    // Unit translation produced nothing usable. Give the whole block one last
    // chance instead of declaring it echoed: the model then sees the complete
    // context, and `keepFences` + `restoreAdmonition` still put the command
    // sample and the `:::` container back byte for byte.
    const answer = await client.chat(block);
    const kept = restoreAdmonition(block, keepFences(block, answer));
    const structure = alignMdxStructure(block, kept);
    return structure.unfixable ? block : structure.text;
  }
  return renderAdmonition(parts, (unit) => translations.get(unit) ?? null);
}

/**
 * Translate one block governed by `config/policy-blocks.yml`.
 *
 * The ordinary prompt asks for a translation and the ordinary assessment then
 * rejects one that keeps the English original; a bilingual legal notice has to
 * keep it. This path therefore uses the policy's own instruction, normalises
 * the answer exactly like the batch loop (fences from the source, admonition
 * container rebuilt, MDX skeleton repaired) and judges it with the policy
 * verdict. It never falls back to writing English as translated: a rejected
 * answer is reported and left pending like any other failed block.
 */
async function translatePolicyBlock(block, entry, client, {locale, section}) {
  const ask = async (prompt) => {
    const answer = await client.chat(prompt);
    let kept = keepFences(block, answer);
    if (splitAdmonitions(block)) kept = restoreAdmonition(block, kept);
    const structure = alignMdxStructure(block, kept);
    return structure.unfixable ? block : structure.text;
  };
  const judge = (candidate) =>
    assessTranslation({source: block, output: candidate, locale, kind: 'block', section});
  let candidate = await ask(policyPrompt(entry, locale, block));
  let verdict = judge(candidate);
  if (!verdict.ok) {
    candidate = await ask(policyRetryPrompt(entry, locale, block, verdict.reason));
    verdict = judge(candidate);
  }
  return {candidate, verdict};
}

/** Provider failures that must fail the run instead of skipping one page. */
const FATAL_PROVIDER_CODES = new Set([
  // No key, no money, no permission, or a quota/rate limit that survived the
  // retry budget: retrying the next page cannot help, and a batch that quietly
  // skips every page would look like a run with nothing to do.
  'unauthorized',
  'payment_required',
  'forbidden',
  'rate_limited',
]);

function isFatalProviderError(error) {
  return error instanceof LLMRequestError && FATAL_PROVIDER_CODES.has(error.code);
}

/**
 * One `translate` invocation: its caps and what it actually finished.
 *
 * `room()` is the single place that decides "may I send another unit?": it
 * reports 0 once the time budget or the unit cap is exhausted, so every loop in
 * `processItem` stops before the next request rather than after it. A page that
 * was already partly translated keeps what it has — the caller writes it.
 *
 * `stopped` is the internal reason (`budget`, `error`, or null for "the plan was
 * exhausted"); the JSON summary collapses the two cap kinds into `"budget"` and
 * names the exact cap in `limit`.
 */
function createRun({budgetMinutes = null, maxBlocks = null} = {}) {
  // One instant for `started_at` and `deadline`: the checkpoint's headroom is
  // computed from the same start, so the two records cannot disagree by the
  // few milliseconds between two Date.now() calls.
  const startedAt = new Date();
  const startedMs = startedAt.getTime();
  const deadline = budgetMinutes === null ? Infinity : startedMs + budgetMinutes * 60000;
  const run = {
    startedAt,
    budgetMinutes,
    maxBlocks,
    deadline,
    /** Wall-clock stop timer (see armBudgetGuard); cleared on every final stop. */
    budgetTimer: null,
    blocks: 0,
    titles: 0,
    labels: 0,
    comments: 0,
    pages: 0,
    /**
     * Blocks written from the translation memory instead of the provider.
     *
     * Counted apart from `blocks` (which stays "what the model translated"):
     * a reuse costs no request and no `--max-blocks` unit, so mixing the two
     * would make the budget meaningless and hide how much of a run was free.
     */
    tmReused: 0,
    stopped: null,
    limit: null,
    error: null,
    locks: planLocks,
    titleLocks: planTitleLocks,
    labelLocks: planLabelLocks,
    locked: false,
    /** Blocks whose English came back unchanged although they carry prose. */
    blockErrors: [],
    /**
     * Accepted blocks per `config/policy-blocks.yml` id (intentionally
     * bilingual legal notices). A Map keeps insertion order, so the journal is
     * deterministic across runs.
     */
    policyBilingual: new Map(),
    /** Headings that stayed English after both allowed answers. */
    headingErrors: [],
    /** Answers that still failed the locale's script check after the retry. */
    scriptWarnings: [],
    /** Images that could not be aligned safely (see `imageAlignment`). */
    imageWarnings: [],
    lastMemorySave: Date.now(),
    /** Set by the translate command: the explicit checkpoint record for this run. */
    checkpoint: null,
    /** Recomputes the planner's pending counts, used at each page checkpoint. */
    recomputePending: null,
    /**
     * Incremental pending accounting (see lib/pending-tracker.mjs). The tracker
     * is seeded by one full `countPending` at batch start and updated per page;
     * `pendingNeedsRecount` forces a full recount when a page's delta cannot be
     * trusted (an error, or a keep-English lock that changes other pages too).
     */
    pendingTracker: null,
    pendingNeedsRecount: false,
    /**
     * Whether the run's `--kinds` plans every unit `countPending` counts. A
     * narrowed repair run (`--kinds=blocks`) would give a page a smaller
     * "before" than the full count, so its delta is not local: recount instead.
     */
    pendingIncrementalAllowed: true,
    /**
     * Bumped whenever a keep-English lock is taken. A lock changes how *every*
     * page containing that block plans, so a page that started before the lock
     * cannot apply its own delta: its checkpoint compares this generation and
     * recounts instead (see checkpointPending).
     */
    pendingGeneration: 0,
    /** Quarantine ledger of stubborn blocks (see lib/quarantine.mjs). */
    quarantine: null,
    quarantineDirty: false,
    quarantineThreshold: 3,
    quarantineCooldownMs: 6 * 60 * 60 * 1000,
    /** Per-page wall-clock cap (see lib/page-cap.mjs); 0 disables it. */
    pageMaxMs: 0,
    /** Pages that hit the per-page cap and were flushed partially. */
    cappedPages: 0,
    /** Blocks left English without a request because they were quarantined. */
    quarantinedBlocks: 0,
  };
  run.room = () => {
    if (run.stopped) return 0;
    // Stop at `deadline - lead`, not at the deadline. A request already in
    // flight cannot be interrupted here, but no *new* request may be opened
    // once this guard has fired; the wall-clock timer does the same even when
    // no loop happens to call room() before the deadline.
    if (Date.now() >= run.deadline - BUDGET_STOP_LEAD_MS) {
      run.stopped = 'budget';
      run.limit = 'budget-minutes';
      // Record the stop the instant it is known, not only at the next page:
      // a runner kill right after the deadline must still leave a valid proof.
      finalizeCheckpoint(run);
      return 0;
    }
    if (run.maxBlocks !== null) {
      // A front-matter field costs one request like a block does, so it is a
      // unit of the same budget.
      const left = run.maxBlocks - (run.blocks + run.titles + run.labels);
      if (left <= 0) {
        run.stopped = 'budget';
        run.limit = 'max-blocks';
        finalizeCheckpoint(run);
        return 0;
      }
      return left;
    }
    return Infinity;
  };
  run.countBlocks = (count) => {
    run.blocks += count;
  };
  run.recordPolicyBlock = (id) => {
    if (!id) return;
    run.policyBilingual.set(id, (run.policyBilingual.get(id) || 0) + 1);
  };
  run.countTmReused = (count) => {
    run.tmReused += count;
  };
  run.countTitle = () => {
    run.titles += 1;
  };
  run.countLabel = () => {
    run.labels += 1;
  };
  run.countComments = (count) => {
    run.comments += count;
  };
  run.lock = (key) => {
    if (run.locks.has(key)) return;
    run.locks.add(key);
    run.locked = true;
    run.pendingGeneration += 1;
  };
  run.lockTitle = (title) => {
    const key = normalize(title);
    if (!key || run.titleLocks.has(key)) return;
    run.titleLocks.add(key);
    run.locked = true;
    run.pendingGeneration += 1;
  };
  run.lockLabel = (label) => {
    const key = normalize(label);
    if (!key || run.labelLocks.has(key)) return;
    run.labelLocks.add(key);
    run.locked = true;
    run.pendingGeneration += 1;
  };
  run.recordBlockError = ({file, block, reason}) => {
    if (run.blockErrors.length >= 100) return;
    run.blockErrors.push({
      file,
      reason,
      sample: String(block).replace(/\s+/g, ' ').trim().slice(0, 80),
    });
  };
  /**
   * A heading that could not be translated is reported by name and left
   * pending. It must not be silently accepted as "done": the page would ship
   * with English section titles under translated paragraphs.
   */
  run.recordHeadingError = ({file, heading, reason}) => {
    if (run.headingErrors.length >= 100) return;
    run.headingErrors.push({
      file,
      heading: String(heading).replace(/\s+/g, ' ').trim().slice(0, 120),
      reason,
    });
  };
  run.recordImageWarning = ({file, reason, url}) => {
    if (run.imageWarnings.length >= 100) return;
    run.imageWarnings.push({file: file ?? null, reason, url: url ?? null});
  };
  run.recordScriptWarning = ({file, kind, issues, text}) => {
    if (run.scriptWarnings.length >= 100) return;
    run.scriptWarnings.push({
      file: file ?? null,
      kind: kind || 'block',
      forms: issueSummary(issues).map((issue) => `${issue.form}→${issue.suggestion}`),
      sample: String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
    });
  };
  run.stopError = (error) => {
    if (!run.error) run.error = error;
    run.stopped = 'error';
  };
  return run;
}

/** Counter snapshot shared by the run journal and the checkpoint record. */
function runCounts(run) {
  return {
    translated: run.blocks + run.tmReused,
    llm_translated: run.blocks,
    tm_reused: run.tmReused,
    titles: run.titles,
    labels: run.labels,
    comments: run.comments,
  };
}

/** Internal run state -> checkpoint's stopped vocabulary. */
function stopState(run) {
  if (run.limit === 'signal') return 'signal';
  if (run.error) return 'error';
  if (run.stopped) return 'budget';
  return 'done';
}

/**
 * Open the explicit checkpoint for one translate invocation.
 *
 * The previous run's record is kept only as audit context: the planner is
 * re-derived from overlays + TM on every run, so resuming never depends on an
 * old cursor being exact. A malformed previous checkpoint is a warning, never
 * a reason to avoid starting this batch.
 */
function startCheckpoint(run, {locale, budgetMinutes, maxBlocks, recomputePending}) {
  let previous = null;
  try {
    previous = previousRunOf(readCheckpoint(WORK_DIR));
  } catch (error) {
    process.stderr.write(`warning: previous checkpoint unreadable: ${error.message}\n`);
  }
  // One authoritative count opens the batch; every later per-page checkpoint
  // adjusts this copy instead of re-planning the whole tree (see
  // lib/pending-tracker.mjs), and the batch end recounts it.
  const pending = recomputePending ? recomputePending() : null;
  const cp = newCheckpoint({
    locale,
    runId: newRunId(run.startedAt),
    startedAt: run.startedAt,
    budgetMinutes,
    maxBlocks,
    pending,
    tm: tmCounts(WORK_DIR),
    previousRun: previous,
  });
  run.checkpoint = cp;
  run.recomputePending = recomputePending;
  run.pendingTracker = pending ? createPendingTracker(pending) : null;
  writeCheckpoint(WORK_DIR, cp);
  return cp;
}

/**
 * Wall-clock complement to `room()`.
 *
 * `room()` is only reached between requests, so a single slow batch can carry
 * the run past its deadline before a check happens. Scheduling the stop at
 * `deadline - BUDGET_STOP_LEAD_MS` makes `stopped_ms` truthful (the decision to
 * accept no more work really was made before the deadline) and leaves the
 * request already in flight to finish and flush. The timer is unref'd so an
 * unexpected early exit cannot hang the process, and `finalizeCheckpoint`
 * clears it so a run that ends on `done`/`error`/`signal` leaves nothing behind.
 */
function armBudgetGuard(run) {
  if (!run || !Number.isFinite(run.deadline)) return null;
  // Never wait past the deadline, and keep at least 1 ms of lead.
  const lead = Math.min(BUDGET_STOP_LEAD_MS, Math.max(1, run.deadline - run.startedAt.getTime() - 1));
  const fireAt = run.deadline - lead;
  run.budgetTimer = setTimeout(() => {
    run.budgetTimer = null;
    if (run.stopped) return;
    run.stopped = 'budget';
    run.limit = 'budget-minutes';
    finalizeCheckpoint(run);
  }, Math.max(0, fireAt - Date.now()));
  run.budgetTimer.unref?.();
  return run.budgetTimer;
}

function disarmBudgetGuard(run) {
  if (run?.budgetTimer) {
    clearTimeout(run.budgetTimer);
    run.budgetTimer = null;
  }
}

/** Write the stop record (budget / signal / error / done) once counters settle. */
function finalizeCheckpoint(run) {
  if (!run.checkpoint) return null;
  disarmBudgetGuard(run);
  // Stamp the decision instant BEFORE the audit below. `countPending` walks the
  // whole tree and `tmCounts` reads every shard; `recordStop` defaults `atMs`
  // to Date.now() at *call* time, so without this the recorded stop was seconds
  // late (the -8409/-8971 ms headroom in the 30 s reproduction) even though the
  // guard had fired on time. `recordPage` already does the same with `now`.
  const atMs = Date.now();
  // A stop can land mid-page: the tracked pending is then missing that page's
  // delta. Recount and re-seed the tracker, so a checkpoint written after this
  // stop (the page's own flush) continues from an authoritative value.
  const pending = run.recomputePending ? run.recomputePending() : run.checkpoint.pending;
  if (run.recomputePending && run.pendingTracker) {
    recountPending(run.pendingTracker, pending);
    run.pendingNeedsRecount = false;
  }
  const result = recordStop(run.checkpoint, {
    stopped: stopState(run),
    limit: run.limit,
    counts: runCounts(run),
    tm: tmCounts(WORK_DIR),
    pending,
    error: run.error
      ? {code: run.error.code ?? null, status: run.error.status ?? null, message: run.error.message}
      : null,
    atMs,
  });
  writeCheckpoint(WORK_DIR, result);
  return result;
}

/**
 * Source file lists for the one-page re-plan, cached per source directory.
 *
 * The tree does not change during a batch (only overlays are written), so a
 * cached walk is exact and turns the per-page pending update from another full
 * tree walk into one file read.
 */
const pagePlanWalkCache = new Map();

/**
 * The pending contribution of one page after it was written, or null when the
 * page cannot be planned reliably (the checkpoint then falls back to a full
 * recount). Same planner as `countPending` and the deploy gate, so the delta
 * cannot diverge from the authoritative number.
 */
function planPagePending(section, rel) {
  try {
    const sourceBase = path.join(REPO, section.source);
    let sourceFiles = pagePlanWalkCache.get(sourceBase);
    if (!sourceFiles) {
      sourceFiles = walkMarkdown(sourceBase);
      pagePlanWalkCache.set(sourceBase, sourceFiles);
    }
    const items = planSection(section, {
      limit: 0,
      only: rel,
      kinds: {blocks: true, title: true, labels: true, descriptions: true},
      sourceFiles,
    });
    return pendingEntryFromItems(items);
  } catch (error) {
    process.stderr.write(`warning: pending re-plan of ${section.name}/${rel} failed: ${error.message}\n`);
    return null;
  }
}

/**
 * The pending number for one checkpoint write.
 *
 * Incremental when the page's before/after contribution is trustworthy, full
 * recount otherwise. Correctness rules:
 *   - a page that took a keep-English lock changes how *other* pages plan, so
 *     the delta is no longer local: recount;
 *   - a page whose write/plan failed (`pendingNeedsRecount`, set by the caller)
 *     is not guessed from a partial result: recount;
 *   - the final flush (no `item`) is the batch-end authority: recount.
 */
function checkpointPending(run, {section, item, pageGeneration}) {
  if (!run.recomputePending) return run.checkpoint?.pending ?? null;
  const planChanged = pageGeneration !== null && pageGeneration !== run.pendingGeneration;
  const recount = (reason) => {
    const full = run.recomputePending();
    if (run.pendingTracker) {
      recountPending(run.pendingTracker, full);
      run.pendingFallbacks = run.pendingTracker.fallbacks;
      if (reason && item) {
        progress.write(`pending_recount=${section.name}/${item.rel} reason=${reason}\n`);
      }
    }
    run.pendingNeedsRecount = false;
    return full;
  };
  if (!run.pendingTracker || run.pendingNeedsRecount || planChanged || !run.pendingIncrementalAllowed) {
    return recount(
      planChanged
        ? 'plan_changed'
        : run.pendingNeedsRecount
          ? 'unreliable_page'
          : !run.pendingIncrementalAllowed
            ? 'narrowed_kinds'
            : null,
    );
  }
  if (!item) return recount(null);
  const after = planPagePending(section, item.rel);
  if (!after) return recount('page_unplannable');
  const {mode, pending} = applyPageDelta(run.pendingTracker, {
    section: section.name,
    rel: item.rel,
    before: pendingEntryOf(item),
    after,
    fullRecount: () => run.recomputePending(),
  });
  run.pendingIncremental = run.pendingTracker.incremental;
  run.pendingFallbacks = run.pendingTracker.fallbacks;
  if (mode === 'recount') {
    progress.write(`pending_recount=${section.name}/${item.rel} reason=unreliable_delta\n`);
  }
  return pending;
}

/**
 * Flush the three places a batch is remembered.
 *
 * The overlay page itself is written by `processItem` (atomically); this keeps
 * `state/translation-state.json`, the keep-English ledger and — at most every
 * two minutes, because it is 26 MB locally — the model memory in step with it.
 * A runner killed between two checkpoints loses at most one page of memory, not
 * the work already on disk. The fourth flush is `checkpoint.json`: the explicit,
 * human-readable record of cursor / pending / TM / stop reason.
 */
function checkpoint(
  run,
  {
    state,
    modelMemory = null,
    force = false,
    locale = DEFAULT_TARGET_LOCALE,
    section = null,
    item = null,
    pageGeneration = null,
  },
) {
  writeState(state);
  if (run.locked) {
    saveLocks({blocks: run.locks, titles: run.titleLocks, labels: run.labelLocks});
    run.locked = false;
  }
  if (run.quarantine && run.quarantineDirty) {
    saveQuarantine(WORK_DIR, run.quarantine);
    run.quarantineDirty = false;
  }
  const now = Date.now();
  if (modelMemory && (force || now - run.lastMemorySave >= 120000)) {
    // `writeBaseline: false`: the 26 MB baseline is committed to git and a batch
    // must not rewrite it (see `lib/model-memory.mjs`); the shard carries the
    // new keys instead.
    saveModelMemory(modelMemory, {locale, writeBaseline: false});
    run.lastMemorySave = now;
  }
  if (run.checkpoint) {
    // Per-page update: cursor / completed / pending (incrementally maintained
    // from the same planner the deploy gate uses, with a full recount as the
    // fallback) / durable TM count / elapsed. The next run reads this only as
    // `previous_run`; it replans from disk, so a stale cursor can never make it
    // skip a page that is still English.
    recordPage(run.checkpoint, {
      // A final flush (no `item`) refreshes counters but must not erase the
      // last page's cursor — that is the audit breadcrumb for the next run.
      ...(item
        ? {section: section?.name ?? null, fileRel: item.rel ?? null, pageIndex: run.pages}
        : {}),
      pending: checkpointPending(run, {section, item, pageGeneration}),
      tm: tmCounts(WORK_DIR),
      counts: runCounts(run),
      atMs: now,
    });
    writeCheckpoint(WORK_DIR, run.checkpoint);
  }
}

/**
 * Wrap a bare RouterOS command word at the start of a translated line in inline
 * code. MDX hands a line-leading `import`/`export` to acorn as an ESM statement
 * and the build dies before rendering ("Could not parse import/exports with
 * acorn"); the other command names are the same class of translator slip.
 *
 * Guards, in order:
 *   - `fenceMask` (the pipeline's canonical fence rule) keeps code samples
 *     byte-identical;
 *   - the word must be followed by a space/tab, so `#### import`, links and
 *     sentences that merely contain the word are untouched;
 *   - the line must carry CJK, so genuine MDX ESM (`export const Anchor = ...`)
 *     and raw CLI examples (`add action=...`) stay verbatim;
 *   - an already-backticked word starts with a backtick and cannot match;
 *   - the rewrite is idempotent (a second pass sees a backtick, not a word).
 */
const LEADING_COMMAND_WORDS = new Set([
  'import', 'export', 'print', 'set', 'add', 'remove', 'delay',
  'ping', 'tool', 'log', 'find', 'get', 'move', 'enable', 'disable',
  'comment', 'reset', 'run', 'monitor', 'test', 'resolve',
]);
const LEADING_COMMAND_RE = /^(\s*)([a-z]+)([ \t]+)/;

export function escapeLeadingCommandWords(body) {
  const mask = fenceMask(body);
  return body
    .split('\n')
    .map((line, i) => {
      if (mask[i]) return line;
      const match = LEADING_COMMAND_RE.exec(line);
      if (!match || !LEADING_COMMAND_WORDS.has(match[2]) || !CJK.test(line)) return line;
      return `${match[1]}\`${match[2]}\`${match[3]}${line.slice(match[0].length)}`;
    })
    .join('\n');
}

async function processItem(section, item, client0, state, modelMemory, commentMemory, run) {
  // Count the provider calls this page really sends. The proxy wraps the shared
  // client so nested retries (script guard, fenced-admonition units) count too,
  // without touching any call site below. A fresh model answer is the strongest
  // provenance signal for this page; reuse hits are counted separately.
  let llmMade = 0;
  const client = new Proxy(client0, {
    get(target, prop) {
      const value = Reflect.get(target, prop);
      if (prop !== 'chat' || typeof value !== 'function') return value;
      return async (...args) => {
        const result = await value.apply(target, args);
        llmMade += 1;
        return result;
      };
    },
  });
  let tmUsed = 0;
  let memoryUsed = 0;
  let body = item.overlayBody;
  /**
   * Translated blocks written into `item.parts` in this batch.
   *
   * Kept so the page-level MDX check can put one block back to English instead
   * of throwing away the whole page: one bad block used to cost every good
   * translation on it (the 98-block wireless page was rebuilt from TM and
   * reverted every batch). `text` is the translation that was applied, so a
   * failed salvage can restore the page exactly.
   */
  const appliedBlocks = [];
  let labels = 0;
  let sent = 0;
  /** Blocks of this page the memory answered (part of `sent`, not of `run.blocks`). */
  let reused = 0;
  // Everything below is locale-specific: `--locale` selects the overlay tree,
  // the profile (style, terminology, writing system) and the script check.
  const locale = section.locale || DEFAULT_TARGET_LOCALE;
  const file = `${section.name}/${item.rel}`;
  // Visible in the CI log: this page's overlay was discarded and is being
  // rewritten from the English source (idempotent atomic replace).
  if (item.rebuilt) {
    process.stderr.write(`overlay_rebuilt=${file} reason=${item.rebuildReason} action=replace\n`);
  }
  let titles = 0;
  let stopped = false;
  // Per-page wall-clock cap: independent of the batch budget, it stops new
  // requests for this page only. The page is still written below (partial
  // overlay + state), so the work already paid for is kept and the next batch
  // continues. See lib/page-cap.mjs.
  const pageClock = createPageClock({maxMs: run.pageMaxMs});
  let capped = false;
  let failure = null;
  /** Translated front-matter values, filled inside the try and used below. */
  const fields = {};

  // The memory key must be the English *source* block. A warning that is half
  // translated in the overlay cannot be matched by its own text: `apply` and
  // `derive` only ever look up the English block, so a key built from the mixed
  // overlay text is dead on arrival and the English paragraph comes back on the
  // next rebuild. Admonitions keep their source order, so pair them by ordinal
  // and accept the pair only when type and paragraph count agree — a capture
  // that dropped a container can shift the list.
  const sourceAdmonitions = splitBlocks(item.sourceBody).filter((block) => splitAdmonitions(block));
  const overlayAdmonitions = splitBlocks(item.overlayBody).filter((block) => splitAdmonitions(block));
  const sourceForKey = (block) => {
    const parts = splitAdmonitions(block);
    if (!parts) return null;
    const ordinal = overlayAdmonitions.findIndex((candidate) => normalize(candidate) === normalize(block));
    const source = ordinal === -1 ? null : sourceAdmonitions[ordinal];
    const sourceParts = splitAdmonitions(source || '');
    if (!sourceParts || sourceParts.type !== parts.type) return null;
    if (bodyParagraphs(sourceParts.body).length !== bodyParagraphs(parts.body).length) return null;
    return source;
  };

  /**
   * Put one finished block back into the page, in place.
   *
   * `item.parts` is the page split into separators and blocks, so assigning the
   * block's own part and re-joining reproduces every other byte. That is what
   * lets a stop in the middle of a page persist the blocks already paid for
   * without rewriting the rest of the page from scratch.
   */
  const applyBlock = (offset, text) => {
    item.parts[item.indices[offset]].value = text;
    sent += 1;
    const block = item.blocks[offset];
    if (normalize(text) !== normalize(block)) {
      appliedBlocks.push({part: item.indices[offset], source: block, text});
    }
    // A block that finally translated leaves the quarantine ledger.
    if (
      run.quarantine &&
      recordSuccess(run.quarantine, {file, blockHash: blockHash(block)})
    ) {
      run.quarantineDirty = true;
      progress.write(`quarantine_cleared=${file}:${blockHash(block)}\n`);
    }
    if (modelMemory) {
      modelMemory.set(`${section.name}\u0000${normalize(block)}`, text.trim());
      const source = sourceForKey(block);
      if (source) modelMemory.set(`${section.name}\u0000${normalize(source)}`, text.trim());
    }
    // An identity reply is the model saying "this is notation, keep English".
    // Remembering it here is what stops the next batch (and CI, which has no
    // model memory) from paying for the same block again and never converging.
    // A block that carries prose is *not* notation: it is a failed translation,
    // reported by the caller and left pending, never locked.
    // A mixed table is not notation either: it already carries Chinese, so
    // `hasTranslatableProse` is false, but an identity answer must not lock
    // away the English rows that are still left.
    if (
      normalize(text) === normalize(block) &&
      !hasTranslatableProse(block) &&
      tableRowsUntranslated(block, {names: policyNames(locale)}).length === 0
    ) {
      run.lock(normalize(block));
    }
    body = item.parts.map((part) => part.value).join('');
  };

  /**
   * Keep the English block after a rejected answer.
   *
   * The part is *replaced* by the source text, never appended to, and `sent`
   * still advances so the rest of the page runs. Nothing enters the model
   * memory and no keep-English lock is taken: the block stays pending for the
   * next batch, which is the honest state of a failed translation.
   */
  const applyEnglish = (offset, block) => {
    item.parts[item.indices[offset]].value = block;
    sent += 1;
    body = item.parts.map((part) => part.value).join('');
  };

  // Everything that talks to the provider is inside one `try`: a 402 halfway
  // through a page must still write the blocks that page already paid for (the
  // page write below is atomic), so the next batch continues instead of
  // re-buying them.
  // The memory is asked once per planned block, before the first request. A hit
  // is written and never queued, so it costs no request and no `--max-blocks`
  // unit; the queue below only ever carries misses.
  const tmHits = item.blocks.map((block) => tmBlockTranslation(block, locale));
  try {
    if (item.blocks.length > 0) {
      // One request per batch: a page with a huge table exceeds what the endpoint
      // accepts if every block is sent at once ("fetch failed").
      const batchSize = Math.max(1, client.config?.batchSize || 8);
      while (sent < item.blocks.length) {
        // A block quarantined by earlier batches is left English without a
        // request, even when the memory still has a value for it: the ledger
        // exists because that value keeps producing a page the gate rejects.
        // It stays pending (the overlay keeps the English), so the gate and the
        // chain still see it: quarantine is not "done".
        if (run.quarantine) {
          const hash = blockHash(item.blocks[sent]);
          if (isQuarantined(run.quarantine, {file, blockHash: hash})) {
            const entry = entryOf(run.quarantine, {file, blockHash: hash});
            progress.write(
              `quarantined=${file}:${hash} until=${new Date(entry.until).toISOString()} ` +
                `failures=${entry.failures}\n`,
            );
            run.quarantinedBlocks += 1;
            applyEnglish(sent, item.blocks[sent]);
            continue;
          }
        }
        // A memory hit is applied before the budget is consulted: the run must
        // not stop one block short of a page it can finish for free, and a
        // stopped run must not leave a reusable block English.
        if (tmHits[sent] !== null) {
          const cached = guardCachedBlock(item.blocks[sent], tmHits[sent]);
          // The memory entry passed the planner's assessment, but the MDX guard
          // may have repaired it; judge the bytes that would actually be written.
          const verdict = cached.ok
            ? assessTranslation({
                source: item.blocks[sent],
                output: cached.text,
                locale,
                kind: 'tm',
                section: section.name,
              })
            : {ok: false};
          if (verdict.ok) {
            applyBlock(sent, cached.text);
            run.countTmReused(1);
            reused += 1;
            tmUsed += 1;
            run.recordPolicyBlock(verdict.metrics.policy_bilingual?.id);
            continue;
          }
          // Broken structure or a bad translation in the memory: do not replay
          // it, translate again.
          tmHits[sent] = null;
        }
        // The per-page cap stops new model work on this page; the free memory
        // hits above are still applied.
        if (pageClock.expired()) {
          capped = true;
          break;
        }
        const room = run.room();
        if (room <= 0) {
          stopped = true;
          break;
        }
        // An intentionally bilingual legal notice has its own instruction and
        // its own verdict (config/policy-blocks.yml): the ordinary prompt asks
        // for a translation that would drop the required original, and the
        // ordinary assessment would reject the bilingual answer it needs.
        const policy = matchPolicyBlock(item.blocks[sent], {section: section.name});
        if (policy) {
          const block = item.blocks[sent];
          const {candidate, verdict} = await translatePolicyBlock(block, policy, client, {
            locale,
            section: section.name,
          });
          if (!verdict.ok) {
            recordFailedBlock(run, {file, block, reason: verdict.reason});
            applyEnglish(sent, block);
          } else {
            applyBlock(sent, candidate);
            run.countBlocks(1);
            run.recordPolicyBlock(policy.id);
          }
          continue;
        }
        // A warning with a code sample is translated by unit, never as one block:
        // the sample must stay byte-identical, and the model would rewrite it.
        if (isFencedAdmonition(item.blocks[sent])) {
          const block = item.blocks[sent];
          const translated = await translateFencedAdmonition(block, client, {locale, file, run});
          // The units were already accepted individually (translateUnit runs the
          // same assessment and its own single retry), so this is the whole-block
          // structure check. No second pass: MAX_BLOCK_ATTEMPTS is per block.
          const verdict = assessTranslation({
            source: block,
            output: translated,
            locale,
            kind: 'block',
            section: section.name,
          });
          if (!verdict.ok) {
            recordFailedBlock(run, {file, block, reason: verdict.reason});
            applyEnglish(sent, block);
          } else {
            applyBlock(sent, translated);
            run.countBlocks(1);
          }
          continue;
        }
        // A JSX element whose body is one prose sentence is translated by unit.
        // The block prompt presents the line as a component tag, and the model
        // keeps the body English even after the identity retry; the sentence
        // alone is an ordinary paragraph it can translate. The whole element is
        // assessed again before it is written, so a bad unit answer costs one
        // request and falls through to the ordinary path.
        {
          const wrapped = splitJsxBody(item.blocks[sent]);
          if (wrapped && isTranslatableProse(wrapped.inner) && !/[<>]/.test(wrapped.inner)) {
            const translated = await translateUnit(wrapped.inner, client, {locale, file, run});
            if (translated) {
              const rebuilt = `${wrapped.open}${translated}${wrapped.close}`;
              const verdict = assessTranslation({
                source: item.blocks[sent],
                output: rebuilt,
                locale,
                kind: 'block',
                section: section.name,
              });
              if (verdict.ok) {
                applyBlock(sent, rebuilt);
                run.countBlocks(1);
                continue;
              }
            }
          }
        }
        const start = sent;
        const batch = [];
        const limit = Number.isFinite(room) ? Math.min(batchSize, room) : batchSize;
        // A batch is a run of *consecutive misses*: a hit inside the run is
        // already translated, so sending it would overwrite the memory's wording
        // with a second opinion.
        while (
          start + batch.length < item.blocks.length &&
          batch.length < limit &&
          tmHits[start + batch.length] === null &&
          !isFencedAdmonition(item.blocks[start + batch.length])
        ) {
          batch.push(item.blocks[start + batch.length]);
        }
        const prompt = batch.join('\n\n');
        let request = prompt;
        let batchPieces = [];
        let scriptRetried = false;
        let scriptProblems = [];
        for (let attempt = 0; attempt < 3; attempt++) {
          const translated = await client.chat(request);
          batchPieces = translated.split(/\r?\n[ \t]*\r?\n/).filter((piece) => piece.trim() !== '');
          if (batchPieces.length !== batch.length) {
            // An admonition carries blank lines inside its own container, so the
            // plain separator split over-counts. Block structure is authoritative
            // and keeps the `:::type … :::` span together.
            const structured = splitBlocks(translated);
            if (structured.length === batch.length) batchPieces = structured;
          }
          if (batchPieces.length !== batch.length) {
            process.stderr.write(
              `retry ${section.name}/${item.rel}: ${batch.length} blocks -> ${batchPieces.length}\n`,
            );
            request = prompt;
            // This attempt's text is unusable, so it says nothing about the
            // script; a previous attempt's issues must not be reported here.
            scriptProblems = [];
            continue;
          }
          // Structure is right; now check the writing system. One feedback retry,
          // then the answer is kept and reported as `script_warning`.
          scriptProblems = scriptIssues(translated, locale);
          if (scriptProblems.length && !scriptRetried) {
            scriptRetried = true;
            process.stderr.write(
              `retry ${section.name}/${item.rel}: ${scriptProblems.length} script issue(s)\n`,
            );
            request = `${prompt}\n\n${feedbackFor(locale, scriptProblems)}`;
            continue;
          }
          break;
        }
        if (scriptProblems.length) {
          recordScriptWarning(run, {
            file,
            kind: 'block',
            issues: scriptProblems,
            text: batchPieces.join('\n\n'),
          });
        }
        if (batchPieces.length !== batch.length) {
          // A single oversized block (usually a wide table) can come back as many
          // pieces. Re-join them with single newlines: that restores the table
          // without inventing new blank-line blocks.
          if (batch.length === 1 && batchPieces.length > 1) {
            batchPieces = [batchPieces.join('\n')];
          } else if (batch.length > 1) {
            // The model merged two adjacent blocks (a heading and the paragraph
            // under it, two list items) and the whole segment was unusable. Three
            // identical retries fail the same way, so the old code threw and the
            // page was skipped with every block still English — that is how a
            // dense page could stay pending forever. Send the segment one block
            // at a time instead: a merge can then cost one block, not eight.
            process.stderr.write(
              `fallback ${section.name}/${item.rel}: ${batch.length} blocks one at a time\n`,
            );
            batchPieces = [];
            for (const single of batch) {
              const answer = await client.chat(single);
              let one = answer
                .split(/\r?\n[ \t]*\r?\n/)
                .filter((piece) => piece.trim() !== '');
              if (one.length !== 1) {
                const structured = splitBlocks(answer);
                if (structured.length === 1) one = structured;
              }
              // Blank lines inside one block are line breaks, not new blocks.
              if (one.length > 1) one = [one.join('\n')];
              if (one.length !== 1 || !one[0].trim()) {
                throw new Error(`block count ${batch.length} -> ${batchPieces.length}`);
              }
              batchPieces.push(one[0]);
            }
          } else {
            throw new Error(`block count ${batch.length} -> ${batchPieces.length}`);
          }
        }
        // A fenced block is copied verbatim. The model happily translates the
        // labels inside an ASCII diagram, which breaks the "code is byte-identical"
        // rule; restore every fence from the English source here, before writing.
        // An admonition is rebuilt around the English container for the same reason:
        // the `:::` markers are structure, only the title and body are language.
        let written = 0;
        for (let i = 0; i < batchPieces.length; i++) {
          const block = batch[i];
          let kept = keepFences(block, batchPieces[i]);
          if (splitAdmonitions(block)) kept = restoreAdmonition(block, kept);
          // Notation answered with itself is the correct answer, not a failed
          // translation: accept it, remember it as deliberately English and
          // spend no second request on it.
          // A heading verify queues (`### Configuration`) is language even
          // though the single-token prose rule has nothing to say about it.
          const plannableHeading = isHeadingBlock(block) && isPlannableHeading(block, {locale});
          if (isNotationEcho(block, kept, {plannableHeading})) {
            // Locked as deliberately English, but not counted as a translation:
            // the answer is the input, and `llm_translated` must stay honest.
            applyBlock(start + i, kept);
            continue;
          }
          const notationOnly = isNotationOnly(block, {plannableHeading});
          // A block may cost at most MAX_BLOCK_ATTEMPTS answers. Every extra
          // request below increments this counter, so a block can never bounce
          // between "retry the English", "retry the MDX" and "retry the
          // assessment" for many calls: two answers, then English + a report.
          let attempts = 1;
          // An English sentence that came back unchanged is a failed translation,
          // not a proper noun: ask once more with the prose rule spelled out.
          // The identity retry is one of the two allowed answers; the final
          // reason is recorded after the assessment below, not here.
          if (needsIdentityRetry(block, kept, {plannableHeading})) {
            attempts += 1;
            const retried = await client.chat(identityRetryPrompt(locale, block));
            const retriedKept = keepFences(block, retried);
            if (normalize(retriedKept) !== normalize(block)) {
              kept = splitAdmonitions(block) ? restoreAdmonition(block, retriedKept) : retriedKept;
            }
          }
          // MDX structure is not optional: the release gate compiles every
          // overlay, and one dropped `</ArgTableRow>` (or an invented HTML
          // comment) fails the whole build. Repair against the English
          // skeleton; when that cannot produce parseable MDX, ask once more
          // with the strict rule and finally keep the English block, which is
          // always valid.
          kept = stripMdxHtmlComments(kept);
          let structure = alignMdxStructure(block, kept);
          if (structure.unfixable && attempts < MAX_BLOCK_ATTEMPTS && !notationOnly) {
            attempts += 1;
            const strict = await client.chat(
              `Translate this MDX block into ${targetLanguage(locale)}. Output only the block.\n\n${block}`,
              {system: `${client.system(block)}\n\n${STRICT_MDX_RULES}`},
            );
            let strictKept = stripMdxHtmlComments(keepFences(block, strict));
            if (splitAdmonitions(block)) strictKept = restoreAdmonition(block, strictKept);
            structure = alignMdxStructure(block, strictKept);
          }
          if (structure.unfixable) structure = {text: block, unfixable: true, repaired: false};
          kept = structure.text;

          // A wide table is one block: `repairTableRows` puts every row the
          // model broke back to English so the table still renders, but the
          // block already carries Chinese and the verdict below would accept
          // it. Retry those rows one at a time (bounded); a row that stays
          // English keeps the block pending, because the planner now counts
          // untranslated rows of a prose table.
          let rowRepair = null;
          if (tableRowsUntranslated(kept, {names: policyNames(locale)}).length > 0) {
            rowRepair = await repairTableWithModel({
              source: block,
              target: kept,
              chat: (prompt) => client.chat(prompt),
              locale,
              canContinue: () => !stopped && !capped && !pageClock.expired(),
              onRow: ({index, status, requests = 0, reasons = [], last = null}) =>
                progress.write(
                  `table_row_${status}=${file} row=${index} requests=${requests}` +
                    (reasons.length ? ` reasons=${reasons.join(',')}` : '') +
                    (last ? ` last=${JSON.stringify(last)}` : '') +
                    '\n',
                ),
            });
            if (rowRepair.requests > 0) {
              if (rowRepair.translated > 0) {
                // Do not run the table-row repair again on rows this pass just
                // wrote: it reverts a row it judges broken, which threw away a
                // row translation that had already passed the row-level shape
                // check and left the block English. Align the surrounding tags
                // only; the MDX validation before the write is still the gate.
                const code = repairInlineCode(block, rowRepair.text);
                let text = code.text;
                if (!sameMdxSequence(block, text)) {
                  const repaired = repairMdxTags(block, text);
                  if (!repaired.unfixable) text = repaired.text;
                }
                kept = text;
                progress.write(
                  `table_row_kept=${file} changed=${normalize(kept) !== normalize(block)}\n`,
                );
              } else {
                const realigned = alignMdxStructure(block, rowRepair.text);
                if (!realigned.unfixable) kept = realigned.text;
              }
            }
          }

          // The write-back acceptance test: an echoed input, a meta reply, a
          // lost code/link/tag skeleton, a paragraph that stayed in the source
          // language or a wildly different length is not a translation. One
          // stricter answer is allowed (within the cap above); after that the
          // English block is kept and reported, never written as translated.
          let verdict = assessTranslation({
            source: block,
            output: kept,
            locale,
            kind: 'block',
            section: section.name,
          });
          if (!verdict.ok && attempts < MAX_BLOCK_ATTEMPTS && !notationOnly) {
            attempts += 1;
            const retried = await client.chat(assessmentRetryPrompt(locale, block, verdict.reason, verdict.metrics), {
              system: `${client.system(block)}\n\n${STRICT_MDX_RULES}`,
            });
            let candidate = stripMdxHtmlComments(keepFences(block, retried));
            if (splitAdmonitions(block)) candidate = restoreAdmonition(block, candidate);
            const retriedStructure = alignMdxStructure(block, candidate);
            if (retriedStructure.unfixable) {
              verdict = {ok: false, reason: 'structure'};
            } else {
              candidate = retriedStructure.text;
              const second = assessTranslation({
                source: block,
                output: candidate,
                locale,
                kind: 'block',
                section: section.name,
              });
              if (second.ok) kept = candidate;
              verdict = second;
            }
          }
          if (!verdict.ok) {
            if (notationOnly) {
              // Notation has no translation to fail; keep the English block and
              // lock it so the next batch does not pay for it again.
              applyBlock(start + i, block);
            } else {
              const reason = structure.unfixable
                ? 'mdx-structure-unfixable'
                : normalize(kept) === normalize(block) && hasTranslatableProse(block)
                  ? 'model-kept-english-after-retry'
                  : verdict.reason;
              recordFailedBlock(run, {file: `${section.name}/${item.rel}`, block, reason});
              progress.write(
                `block_failed=${file} reason=${reason} kept_changed=${normalize(kept) !== normalize(block)} ` +
                  `rows=${tableRowsUntranslated(kept, {names: policyNames(locale)}).length}\n`,
              );
              applyEnglish(start + i, block);
            }
          } else {
            applyBlock(start + i, kept);
            written += 1;
            const leftoverRows = tableRowsUntranslated(kept, {names: policyNames(locale)});
            if (leftoverRows.length > 0) {
              // A partly translated table is written (its good rows are kept)
              // but it is not done. Progress resets the failure streak; no
              // progress still quarantines after the threshold, so the same
              // rows are not paid for forever.
              if (rowRepair?.translated && run.quarantine) {
                recordSuccess(run.quarantine, {file, blockHash: blockHash(block)});
              }
              recordFailedBlock(run, {
                file,
                block,
                reason: `table-rows-untranslated:${leftoverRows.length}`,
              });
            }
          }
        }
        run.countBlocks(written);
      }
    }

    // `description` and `title` are one request each; they are part of this page's
    // work, so they are skipped when the run has to stop here.
    const mayContinue = () => !stopped && !capped && !pageClock.expired() && run.room() > 0;
    // The front-matter `description` feeds `<meta name="description">` and the
    // tag pages (`/tags/<tag>`), so it is translated like the title.
    const sourceDescription = readField(item.sourceFm, 'description');
    // Gate on the planner's decision, not just on the presence of a source
    // description: `needsDescription` already encodes --kinds, the keep-English
    // locks and "overlay description is still English". Without the gate every
    // page with an English source description would be re-sent on a blocks-only
    // run, and countPending's `descriptions` number would stop matching the
    // units this batch actually enqueues.
    if (item.needsDescription && sourceDescription && mayContinue()) {
      const cached = modelMemory?.get(`description:${sourceDescription}`);
      if (cached) {
        fields.description = cached;
        memoryUsed += 1;
      } else {
        const firstLine = (text) => {
          const line = String(text ?? '').split('\n')[0].trim().replace(/^["']|["']$/g, '');
          return line && line !== sourceDescription ? line : null;
        };
        const guarded = await guardScript({
          client,
          text: firstLine(await client.chat(descriptionPrompt(locale, sourceDescription))) || '',
          locale,
          file,
          kind: 'description',
          rewrite: (retry) => firstLine(retry),
          record: (warning) => recordScriptWarning(run, warning),
        });
        const clean = firstLine(guarded.text);
        if (clean) {
          fields.description = clean;
          if (modelMemory) modelMemory.set(`description:${sourceDescription}`, clean);
        }
      }
    }
    if (item.needsTitle && mayContinue()) {
      // Titles follow the page contract in `config/translation-rules.yml`
      // (title-terminology): product and protocol names stay English, the words
      // around them are translated. The wording hints (`and` → `和`, `Proxy` →
      // `代理`, `與` for Traditional Chinese) come from the locale profile, not
      // from this call site.
      const firstLine = (text) =>
        String(text ?? '').split('\n')[0].trim().replace(/^["']|["']$/g, '') || item.title;
      const guarded = await guardScript({
        client,
        text: firstLine(await client.chat(titlePrompt(locale, item.title))),
        locale,
        file,
        kind: 'title',
        rewrite: firstLine,
        record: (warning) => recordScriptWarning(run, warning),
      });
      let clean = firstLine(guarded.text);
      const titlePolicyEnglish = titleIsPolicyEnglish(item.title, {locale, section: section.name});
      // Same rule as the block retry above: an English sentence that came back
      // unchanged is a failed translation, not a proper noun. Ask once more with
      // the prose rule spelled out before deciding.
      if (normalize(clean) === normalize(item.title) && !titlePolicyEnglish) {
        const retried = await guardScript({
          client,
          text: firstLine(
            await client.chat(
              `Translate this documentation page title into ${targetLanguage(locale)}. ` +
                'Keep only tool names, product names, commands, paths and other technical ' +
                `identifiers in English; translate every ordinary English word. Output only the title: "${item.title}"`,
            ),
          ),
          locale,
          file,
          kind: 'title',
          rewrite: firstLine,
          record: (warning) => recordScriptWarning(run, warning),
        });
        const retriedClean = firstLine(retried.text);
        if (retriedClean && normalize(retriedClean) !== normalize(item.title)) clean = retriedClean;
      }
      if (normalize(clean) === normalize(item.title)) {
        // The model answered with the English title. Lock it only when that is
        // policy English (`MACsec`, `VLAN`, `SXT-2`): an English sentence
        // ("Detect Internet") stays pending so the next batch translates it
        // instead of the page shipping an English title forever.
        if (titlePolicyEnglish) run.lockTitle(item.title);
      } else {
        fields.title = clean;
        if (modelMemory) modelMemory.set(`title:${item.title}`, clean);
        const label = readField(item.overlayFm, 'sidebar_label');
        if (label && label === item.title) fields.sidebar_label = clean;
      }
      titles += 1;
      run.countTitle();
    }

    // The sidebar label is a unit of its own: `frontMatter.sidebar_label` beats
    // the translated sidebar catalogue, so an English label keeps the sidebar
    // English on an otherwise Chinese page. The planner already excluded the
    // CLI Reference command names and the proper nouns (see
    // `lib/labels.mjs#needsSidebarLabelTranslation`).
    if (item.needsLabel && mayContinue() && !fields.sidebar_label) {
      // A label that is just the title's short form costs nothing: reuse the
      // title translation instead of buying the same words twice.
      if (fields.title && normalize(item.label) === normalize(item.title)) {
        fields.sidebar_label = fields.title;
        if (modelMemory) modelMemory.set(`sidebar_label:${item.label}`, fields.title);
        labels += 1;
        run.countLabel();
      } else {
        const firstLine = (text) => {
          const line = String(text ?? '').split('\n')[0].trim().replace(/^["']|["']$/g, '');
          return line && normalize(line) !== normalize(item.label) ? line : null;
        };
        const cached = modelMemory?.get(`sidebar_label:${item.label}`);
        if (cached) memoryUsed += 1;
        const clean = cached
          ? firstLine(cached)
          : firstLine(
              (
                await guardScript({
                  client,
                  text: (await client.chat(sidebarLabelPrompt(locale, item.label))),
                  locale,
                  file,
                  kind: 'sidebar_label',
                  rewrite: firstLine,
                  record: (warning) => recordScriptWarning(run, warning),
                })
              ).text,
            );
        if (clean) {
          fields.sidebar_label = clean;
          if (modelMemory) modelMemory.set(`sidebar_label:${item.label}`, clean);
          labels += 1;
          run.countLabel();
        } else {
          // The model answered with the English label, so the label *is* the
          // proper noun (`RADIUS`, `VETH`): remember the decision instead of
          // asking again on every batch, and leave the overlay untouched.
          run.lockLabel(item.label);
        }
      }
    }
  } catch (error) {
    failure = error;
    if (isFatalProviderError(failure)) {
      run.stopError(failure);
      stopped = true;
    }
    // Keep what was already paid for: the page is written below with the blocks
    // that came back before the failure.
    process.stderr.write(
      `partial ${section.name}/${item.rel}: ${failure.message} ` +
        `(keeping ${sent} block(s), ${titles} title(s))\n`,
    );
  }
  // Nothing came back before the failure: there is nothing to write, and the
  // caller's error handling (skip the page, or abort the run) should see it.
  if (failure && sent === 0 && titles === 0 && labels === 0) throw failure;

  const patch = loadPatch(section.locale || DEFAULT_TARGET_LOCALE, section.name, item.rel);
  // Real model wording wins; model-memory and translation-memory reuse follow.
  // With none of them `source` stays undefined and provenance keeps its legacy
  // fill-only behaviour (no `translation_source` written by an offline path).
  const provenanceSource =
    llmMade > 0 ? 'llm' : memoryUsed > 0 ? 'memory' : tmUsed > 0 ? 'tm' : undefined;
  const nextFm = withFields(item.overlayFm, {
    title: patch?.title || item.productTitleRepair || undefined,
    // A configured model in a sidebar label is repaired to its canonical
    // spelling without a model call; a real LLM label (when there is one) wins.
    sidebar_label: item.productLabelRepair || undefined,
    ...fields,
    // A page translated by the model records who did it and when. Keys the
    // overlay already carries are kept (see `lib/provenance.mjs`).
    ...translationProvenance({existing: item.overlayFm, source: provenanceSource}),
  });
  /**
   * Everything that turns the raw block parts into the document that is written.
   *
   * A function, not inline code, because the page-level MDX check may have to
   * put one block back to English and try again: every pass must start from the
   * raw parts so the idempotent rewrites below are applied exactly once.
   */
  const finalizeBody = (rawBody) => {
    let next = rewriteLinks(rawBody, section.stripVersion);
    {
      // Image references are structure, not prose: the source's set wins, and a
      // page whose only change is a picture still gets written by this batch
      // (the standalone `align` pass covers pages with no new text at all).
      const aligned = imageAlignment(item.sourceBody, next);
      next = aligned.body;
      for (const warning of aligned.warnings) {
        run.recordImageWarning({file, reason: warning.reason, url: warning.url});
      }
    }
    next = rebaseImages(
      path.posix.dirname(`${section.source}/${item.rel}`),
      `${section.overlay}/${item.rel}`,
      next,
    );
    next = applyReplacements(next, patch);
    next = translateCodeComments(next, (key) => commentMemory.get(key) ?? null).body;
    // LLM-translated headings get a translated slug, so every link that still
    // points at the English anchor dies. Stamp the English ids back onto them with
    // the same canonical pass `apply`, `derive`, `refresh` and `normalize-links`
    // use; this is the only overlay writer that used to skip it. Idempotent, so a
    // page whose headings are already correct is left byte-identical.
    next = addHeadingAnchors(next, item.sourceBody).body;
    // A translated line that starts with a bare RouterOS command word (notably
    // `import`/`export`) is parsed as ESM by MDX/acorn and breaks the build. Escape
    // it here, at the only overlay writer driven by the LLM, so a fresh translation
    // cannot reintroduce the failure. Fences, headings, ESM and raw CLI stay intact.
    next = escapeLeadingCommandWords(next);
    // The official MDX ships its own `<Anchor id=... />` component, but this site
    // has no `Anchor` export and Docusaurus injects one that calls `useBrokenLinks()`
    // during SSR — a translated page that keeps the tag fails the build. `derive`
    // and `materialize` already run this normalisation; the LLM overlay writer did
    // not, which is how a fresh translation reintroduced 139 raw `<Anchor>` tags.
    // Rewriting to `<span id=...></span>` is idempotent, so an already-normalised
    // overlay stays byte-identical.
    next = normaliseMdxAnchors(next).body;
    // `Back To Home` is annotated on its first appearance only (see
    // `lib/term-annotate.mjs`); doing it here keeps a freshly translated page and
    // a rebuilt one identical.
    const annotated = annotateDocumentTerms(nextFm, next.trim());
    // Atomic: a kill between "chunk written" and "renamed" leaves the previous
    // translation, never a half page.
    return {body: next, annotated, rendered: renderDocument(annotated.frontMatter, annotated.body)};
  };
  let finalized = finalizeBody(body);
  body = finalized.body;
  let annotated = finalized.annotated;
  let rendered = finalized.rendered;

  // The last line of defence before the byte reaches the repository. The gate
  // compiles every overlay, so writing a document MDX rejects buys nothing:
  // the page renders nowhere and the release fails. A document the English
  // source itself cannot compile in isolation is not blamed on the
  // translation (Docusaurus adds plugins the bare compiler lacks), exactly
  // like `verify`. Otherwise the page is reverted to English, stays pending
  // and is translated again by a later batch, instead of shipping broken MDX.
  const key = `${section.source}/${item.rel}`;
  /**
   * Replace one unshippable page with its English source.
   *
   * Atomic replace, never append: the overlay becomes exactly the English
   * document, the state records that hash, and the page stays pending for a
   * later batch. Both the MDX rejection and the inflation cap below use it.
   */
  const revertToEnglish = (reason, marker) => {
    const english = renderDocument(item.sourceFm, item.sourceBody);
    writeFileAtomic(item.overlayPath, english);
    process.stderr.write(
      `${marker}=${section.name}/${item.rel} action=reverted stage=translate ` +
        `reason=${JSON.stringify(reason)}\n`,
    );
    const remaining = pendingSegments(item.sourceBody).blocks.length;
    state.files[key] = {
      ...(state.files[key] || {}),
      section: section.name,
      source: key,
      overlay: `${section.overlay}/${item.rel}`,
      status: 'partial',
      pendingBlocks: remaining,
      source_sha256: item.sourceSha,
      overlay_sha256: sha256Hex(english),
      source_blocks: encodeBlockHashes(blockHashes(item.sourceBody)),
    };
    delete state.files[key].stale;
    delete state.files[key].refresh_blocked;
    delete state.files[key].mdx_checked_sha256;
    return {sent, reused, titles, remaining, stopped, capped, elapsedMs: pageClock.elapsed(), reverted: true};
  };

  // Whole-page invariant, independent of the per-answer assessment: an overlay
  // that grew far past its English source (or carries a meta reply the source
  // does not) is never written. This is what bounds the file: a batch can keep
  // or shrink it, never add one block per round. The English source replaces
  // it and the page stays pending.
  const shape = overlayHealth({sourceBody: item.sourceBody, overlayBody: annotated.body});
  if (shape.rebuild) {
    run.recordBlockError({file, block: 'overlay', reason: `overlay-inflated:${shape.reason}`});
    return revertToEnglish(`overlay-inflated:${shape.reason}`, 'overlay_inflated_page');
  }

  const sourceVerdict = await cachedMdxVerdict(item.sourceRaw);
  let targetVerdict = sourceVerdict.ok ? await cachedMdxVerdict(rendered) : {ok: true};
  if (!targetVerdict.ok) {
    // The assembled page is invalid, but a whole-page revert would throw away
    // every good block (the wireless page rebuilt 98 blocks from the memory and
    // lost them on each batch). Plan which translated parts to put back to
    // English, re-assemble and re-validate; only when no plan makes the page
    // compile is it reverted as a whole.
    const candidates = new Map();
    for (const applied of appliedBlocks) {
      if (!candidates.has(applied.part)) candidates.set(applied.part, applied);
    }
    const reverted = new Set();
    let basis = 'none';
    for (let round = 0; round < 12 && !targetVerdict.ok; round++) {
      const plan = planSalvage({
        reason: targetVerdict.reason,
        rendered,
        parts: item.parts,
        candidates,
        reverted,
        frontMatter: nextFm,
      });
      basis = plan.basis;
      if (plan.parts.length === 0) break;
      for (const part of plan.parts) {
        item.parts[part].value = candidates.get(part).source;
        reverted.add(part);
      }
      finalized = finalizeBody(item.parts.map((part) => part.value).join(''));
      body = finalized.body;
      annotated = finalized.annotated;
      rendered = finalized.rendered;
      targetVerdict = await cachedMdxVerdict(rendered);
    }
    if (!targetVerdict.ok) {
      // No salvage plan fixed the page: restore the translations and use the
      // original revert path, so the state matches the bytes on disk.
      for (const part of reverted) item.parts[part].value = candidates.get(part).text;
      finalized = finalizeBody(item.parts.map((part) => part.value).join(''));
      body = finalized.body;
      annotated = finalized.annotated;
      rendered = finalized.rendered;
      return revertToEnglish(targetVerdict.reason, 'mdx_invalid_page');
    }
    for (const part of reverted) {
      const candidate = candidates.get(part);
      // The block stays English in the written page, so it is a failed block:
      // the ledger (and now the committed quarantine) remembers it instead of
      // paying for the same invalid answer on the next batch.
      recordFailedBlock(run, {file, block: candidate.source, reason: 'page-mdx-invalid'});
      process.stderr.write(
        `mdx_salvaged_block=${file} block=${blockHash(candidate.source)} basis=${basis}\n`,
      );
    }
  }

  writeFileAtomic(item.overlayPath, rendered);

  const remaining = pendingSegments(body).blocks.length;
  state.files[key] = {
    ...(state.files[key] || {}),
    section: section.name,
    source: key,
    overlay: `${section.overlay}/${item.rel}`,
    status: remaining === 0 ? 'full' : 'partial',
    pendingBlocks: remaining,
    // The refresh pass compares these against the source on disk. Recording the
    // overlay's own hash keeps a hand-edited overlay visible instead of
    // silently treating it as what this pipeline wrote.
    source_sha256: item.sourceSha,
    overlay_sha256: sha256Hex(rendered),
    // Set only after the page compiled: the batch's MDX sweep trusts this
    // hash and skips the (expensive) compile of an unchanged overlay.
    mdx_checked_sha256: sha256Hex(rendered),
    // Fingerprints of the *source* blocks, so a later refresh can tell which
    // paragraphs actually changed. Computed here, not in the plan: `pending`
    // reads the same plan and must not pay for hashing pages it never writes.
    source_blocks: encodeBlockHashes(blockHashes(item.sourceBody)),
  };
  delete state.files[key].stale;
  delete state.files[key].refresh_blocked;
  return {sent, reused, titles, remaining, stopped, capped, elapsedMs: pageClock.elapsed()};
}

/**
 * Validate overlays this pipeline already wrote and marked `full`.
 *
 * A page is planned only while it still has English blocks, so a page that is
 * fully translated but structurally broken is never visited again: the release
 * gate keeps reporting it but no batch can repair it. This sweep closes that
 * hole. It only touches an overlay whose bytes are exactly what the pipeline
 * wrote (`overlay_sha256` matches, so hand edits are left alone), whose English
 * source itself compiles, and that has not already been checked at this digest
 * (`mdx_checked_sha256`). An invalid one is reverted to its English source and
 * marked `partial`, which puts it back in the translation plan; the next batch
 * retranslates it behind the per-page guard.
 */
async function revertInvalidOverlays({sections, state, log, only = null, files = null}) {
  let checked = 0;
  let valid = 0;
  let reverted = 0;
  let skipped = 0;
  let dirty = false;
  for (const section of sections) {
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    if (!fs.existsSync(sourceBase) || !fs.existsSync(overlayBase)) continue;
    for (const overlayPath of walkMarkdown(overlayBase)) {
      const rel = relative(overlayBase, overlayPath);
      if (only && rel !== only) continue;
      if (files && files.size && !files.has(rel)) continue;
      const key = `${section.source}/${rel}`;
      const entry = state.files[key];
      if (!entry || entry.status !== 'full') {
        skipped += 1;
        continue;
      }
      const overlayText = fs.readFileSync(overlayPath, 'utf8');
      const digest = sha256Hex(overlayText);
      // A hand-edited overlay is not ours to revert.
      if (entry.overlay_sha256 !== digest) {
        skipped += 1;
        continue;
      }
      const sourcePath = path.join(sourceBase, rel);
      if (!fs.existsSync(sourcePath)) {
        skipped += 1;
        continue;
      }
      const sourceText = fs.readFileSync(sourcePath, 'utf8');
      const {frontMatter, body} = splitFrontMatter(sourceText);
      const overlayBody = splitFrontMatter(overlayText).body;
      // Fences are structure: a page that lost one dropped a code sample, and
      // no later run would ever revisit it (the page is `full` and has no
      // English left to plan). This is the same failure `translate verify`
      // reports as fenceDiff; checked at its own digest so the existing MDX
      // cache does not hide it.
      let problem = null;
      let didCheck = false;
      if (entry.fence_checked_sha256 !== digest) {
        didCheck = true;
        const sourceFences = splitBlockSpans(body).filter((span) => span.code).length;
        const overlayFences = splitBlockSpans(overlayBody).filter((span) => span.code).length;
        if (sourceFences !== overlayFences) {
          problem = {kind: 'fence', reason: `fences ${sourceFences}->${overlayFences}`};
        } else {
          entry.fence_checked_sha256 = digest;
          dirty = true;
        }
      }
      if (!problem && entry.mdx_checked_sha256 !== digest) {
        didCheck = true;
        const verdict = await cachedMdxVerdict(overlayText);
        if (verdict.ok) {
          entry.mdx_checked_sha256 = digest;
          dirty = true;
        } else if (!(await cachedMdxVerdict(sourceText)).ok) {
          // A page the English source itself cannot compile in isolation is not
          // a translation bug.
          skipped += 1;
          continue;
        } else {
          problem = {kind: 'mdx', reason: verdict.reason};
        }
      }
      if (!problem) {
        if (didCheck) {
          checked += 1;
          valid += 1;
        } else {
          skipped += 1;
        }
        continue;
      }
      checked += 1;
      const english = renderDocument(frontMatter, body);
      writeFileAtomic(overlayPath, english);
      log(
        `${problem.kind === 'fence' ? 'fence_mismatch_page' : 'mdx_invalid_page'}=${key} ` +
          `action=reverted stage=sweep reason=${JSON.stringify(problem.reason)}\n`,
      );
      entry.status = 'partial';
      entry.pendingBlocks = pendingSegments(body).blocks.length;
      entry.overlay_sha256 = sha256Hex(english);
      delete entry.mdx_checked_sha256;
      delete entry.fence_checked_sha256;
      delete entry.stale;
      delete entry.refresh_blocked;
      reverted += 1;
      dirty = true;
    }
  }
  log(`mdx_sweep checked=${checked} valid=${valid} reverted=${reverted} skipped=${skipped}\n`);
  return {checked, valid, reverted, skipped, dirty};
}

async function translateSection(
  section,
  client,
  state,
  {limit, dryRun, only, files, kinds, modelMemory, commentMemory, concurrency = 4, run},
) {
  // Cheapest pages first and previously-failing pages last (deterministic; see
  // lib/page-order.mjs). The order is applied before `limit`, so a capped repair
  // run selects the cheapest pages rather than the first ones on disk.
  const items = planSection(section, {
    limit,
    only,
    files,
    kinds,
    order: (a, b) =>
      comparePages(a, b, {
        failureCount: (item) => failureCountFor(run.quarantine, `${section.name}/${item.rel}`),
      }),
  });
  const pageLocale = section.locale || DEFAULT_TARGET_LOCALE;
  if (dryRun) {
    // The read-only plan answers the same question the batch does: how much of
    // this page is already in the memory (free) and how much would be sent. It
    // writes nothing, not even the model memory, so a dry run can be repeated.
    let tmReused = 0;
    let llmPending = 0;
    for (const item of items) {
      const hits = item.blocks.filter(
        (block) => tmBlockTranslation(block, pageLocale) !== null,
      ).length;
      tmReused += hits;
      llmPending += item.blocks.length - hits;
      progress.write(
        `${section.name}/${item.rel}: blocks=${item.blocks.length} admonitions=${item.admonitions}` +
          ` fencedAdmonitions=${item.fencedAdmonitions} title=${item.needsTitle ? 'yes' : 'no'}` +
          ` tm_reused=${hits} llm_pending=${item.blocks.length - hits}\n`,
      );
    }
    return {
      done: items.length,
      sentBlocks: items.reduce((sum, item) => sum + item.blocks.length, 0),
      tmReused,
      llmPending,
    };
  }

  let cursor = 0;
  let done = 0;
  let sentBlocks = 0;
  async function worker() {
    for (;;) {
      // Check the caps *before* taking a page: `--budget-minutes=0` (and a cap
      // already used up by the previous page) must leave `i18n/` untouched,
      // rather than rewriting one page per section with identical bytes.
      // Follow-up: a page whose blocks are *all* memory hits costs no request, so
      // it should be exempt from this cap; today a spent `--max-blocks` can still
      // leave it for the next batch.
      if (run.room() <= 0) return;
      const index = cursor++;
      if (index >= items.length) return;
      const item = items[index];
      // A page in flight must notice a lock taken by a concurrent worker: its
      // own before/after delta would then attribute a global plan change to
      // itself (see checkpointPending).
      const pageGeneration = run.pendingGeneration;
      try {
        const result = await processItem(
          section,
          item,
          client,
          state,
          modelMemory,
          commentMemory,
          run,
        );
        sentBlocks += result.sent;
        if (!result.stopped && !result.capped) done++;
        run.pages += 1;
        if (result.capped) {
          // The page hit its own wall-clock cap: it was flushed with the blocks
          // already translated and stays pending. The batch moves on to the
          // next page instead of stopping like a budget stop does.
          run.cappedPages += 1;
          progress.write(
            `page_capped=${section.name}/${item.rel} elapsed=${result.elapsedMs}ms ` +
              `translated=${result.sent} remaining=${result.remaining}\n`,
          );
        }
        // `translateSection` has no `locale` parameter of its own: the section
        // records the locale the overlay tree was derived for. Referring to a
        // missing `locale` here used to throw after every page, which turned
        // each successful page into a `skip ... locale is not defined` line and
        // skipped the per-page checkpoint (the model memory was only flushed at
        // the end of the batch).
        checkpoint(run, {
          state,
          modelMemory,
          locale: section.locale || DEFAULT_TARGET_LOCALE,
          section,
          item,
          pageGeneration,
        });
        progress.write(
          `${section.name}/${item.rel}: ${result.sent} blocks ${result.titles} titles ` +
            `(${item.admonitions} admonitions, ${item.fencedAdmonitions} with code), ` +
            `${result.reused} from memory, ` +
            `${result.remaining} left${result.stopped ? ' [stopped]' : ''}\n`,
        );
        if (result.stopped) return;
      } catch (error) {
        // The page may have been partly written before the failure: the
        // incremental pending is no longer trustworthy, so the next checkpoint
        // recounts instead of guessing.
        run.pendingNeedsRecount = true;
        if (isFatalProviderError(error)) {
          // Keep the pages already finished (they are on disk and in `state/`),
          // then fail the job: the workflow commits that progress and does not
          // build, so the published site stays on the previous version.
          run.stopError(error);
          process.stderr.write(`fatal ${section.name}/${item.rel}: ${error.message}\n`);
          return;
        }
        process.stderr.write(
          `skip ${section.name}/${item.rel}: ${error.message}` +
            `${process.env.TRANSLATE_DEBUG ? `\n${error.stack}` : ''}\n`,
        );
      }
    }
  }
  // A unit cap must be honoured exactly, so one page at a time: four workers
  // would each see the same remaining budget and together overshoot it.
  const workers = Math.max(
    1,
    Math.min(run.maxBlocks !== null ? 1 : concurrency, items.length || 1),
  );
  await Promise.all(Array.from({length: workers}, worker));
  return {done, sentBlocks};
}

function renderTmReport(payload, report) {
  const lines = [];
  const out = (line = '') => lines.push(line);
  const counts = payload.counts || {};
  const kind = counts.byKind || {};
  const origin = counts.byOrigin || {};
  const conflicts = payload.conflicts || {total: 0, by_pair: {}, samples: []};

  out('# 全局翻译记忆 dry-run 报告');
  out();
  out(`生成时间：${payload.generated_at}`);
  out();
  out('本报告只合并记忆并统计影响，不修改任何 overlay。');
  out('`apply` / `derive` 已经读取这份合并记忆；报告用于审计合并结果与残留。');
  out();
  out('## 1. 合并结果');
  out();
  out('| 类别 | 条数 |');
  out('| --- | ---: |');
  out(`| 段落（block） | ${kind.block || 0} |`);
  out(`| 注释（comment） | ${kind.comment || 0} |`);
  out(`| 标题（title） | ${kind.title || 0} |`);
  out(`| 合计 | ${(kind.block || 0) + (kind.comment || 0) + (kind.title || 0)} |`);
  out();
  out('| 来源（最终保留） | 条数 |');
  out('| --- | ---: |');
  for (const [name, value] of Object.entries(origin).sort((a, b) => b[1] - a[1])) {
    out(`| ${name} | ${value} |`);
  }
  out();
  out(`同键不同译（被高优先级覆盖）：**${conflicts.total}** 条。`);
  if (conflicts.by_pair && Object.keys(conflicts.by_pair).length) {
    out();
    out('| 覆盖关系 | 条数 |');
    out('| --- | ---: |');
    for (const [pair, value] of Object.entries(conflicts.by_pair).sort((a, b) => b[1] - a[1])) {
      out(`| ${pair} | ${value} |`);
    }
  }
  out();
  out('## 2. 切换收益（只统计仍是英文的块）');
  out();
  out('“合规保留英文”指法规/型号等本就应当保留原文的块（译文等于原文）；');
  out('“保留原文”指记忆里有中文译文、但页面保留原文；多数是西班牙语/俄语/法语的法规声明，');
  out('按 `legal-text-english` 规则有意保留，需要人工确认是否有漏网之鱼。');
  out();
  out('| 板块 | 页面 | 英文块 | 合规保留英文 | 保留原文 | 全局可新增 | 仍缺译文 | 受影响页面 |');
  out('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const [name, stat] of Object.entries(report.sections)) {
    out(
      `| ${name} | ${stat.pages} | ${stat.pending} | ${stat.policyEnglish} | ${stat.keptOriginal} | ` +
        `${stat.gain} | ${stat.untranslated} | ${stat.pagesAffected} |`,
    );
  }
  out(
    `| **合计** | | | **${report.totals.policyEnglish}** | **${report.totals.keptOriginal}** | ` +
      `**${report.totals.gain}** | **${report.totals.untranslated}** | **${report.totals.pagesAffected}** |`,
  );
  out();
  if (report.examples.length) {
    out('样例（原先没有译文的块）：');
    out();
    out('| 位置 | 英文 | 全局记忆 | 来源 |');
    out('| --- | --- | --- | --- |');
    for (const item of report.examples) {
      const cell = (text) =>
        String(text).replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 90);
      out(`| ${item.section}/${item.rel} | ${cell(item.english)} | ${cell(item.chinese)} | ${item.origin} |`);
    }
    out();
  }
  if (report.missingExamples?.length) {
    out('### 仍缺译文的块');
    out();
    out('这些块在任何一层记忆里都没有译文：');
    out();
    out('| 位置 | 英文 |');
    out('| --- | --- |');
    for (const item of report.missingExamples) {
      const cell = (text) =>
        String(text).replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 110);
      out(`| ${item.section}/${item.rel} | ${cell(item.english)} |`);
    }
    out();
  }

  out('## 3. 冲突样例（保留高优先级，丢弃低优先级）');
  out();
  if (!conflicts.samples?.length) {
    out('没有冲突。');
  } else {
    out('| 英文（截断） | 保留 | 丢弃 |');
    out('| --- | --- | --- |');
    for (const item of conflicts.samples.slice(0, 20)) {
      const english = item.key.split('\u0000').slice(1).join(' ');
      const cell = (text) =>
        String(text).replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 60);
      out(`| ${cell(english)} | ${cell(item.kept)}（${item.kept_origin}） | ${cell(item.dropped)}（${item.dropped_origin}） |`);
    }
  }
  out();
  out('## 4. 结论');
  out();
  out(`- 合并后 ${payload.entries ? Object.keys(payload.entries).length : 0} 条，冲突 ${conflicts.total} 条；`);
  out(`- 合规保留英文 ${report.totals.policyEnglish} 块（不算漏翻）；`);
  out(`- 保留原文 ${report.totals.keptOriginal} 块（多为法规声明，需人工抽查）；`);
  out(`- 全局记忆可新增 ${report.totals.gain} 块，涉及 ${report.totals.pagesAffected} 页；`);
  out(`- 仍缺译文 ${report.totals.untranslated} 块。`);
  out('- 这一步不改 overlay；确认后再切换 apply / derive 的读取路径并重建。');
  out();
  return `${lines.join('\n')}\n`;
}

function targetLocale(args) {
  // A read-only run may probe a locale that is only conventional so far
  // (`--dry-run`); a write needs the locale enabled in docusaurus.config.ts.
  const readOnly = Boolean(args['dry-run']);
  return assertTranslationLocale(args.locale || DEFAULT_TARGET_LOCALE, {readOnly});
}

/** Print one `verify()` report; returns false when it must fail the run. */
function printVerifyReport(report) {
  for (const [name, stat] of Object.entries(report.summary)) {
    process.stdout.write(`${name}: ${JSON.stringify(stat)}\n`);
  }
  process.stdout.write(`mdxErrors=${report.mdxErrors.length} fences=${report.totalFences}\n`);
  process.stdout.write(
    `untranslatedAdmonitions=${report.totals?.untranslatedAdmonitions ?? 0}` +
      ` fencedAdmonitions=${report.totals?.fencedAdmonitionsEnglish ?? 0}` +
      `/${report.totals?.fencedAdmonitions ?? 0}` +
      `${report.admonitionSamples.length ? ` sample=${report.admonitionSamples[0]}` : ''}\n`,
  );
  if (report.mdxErrors.length) process.stdout.write(`${report.mdxErrors.slice(0, 15).join('\n')}\n`);
  for (const [name, stat] of Object.entries(report.sections)) {
    for (const kind of ['fenceDiff', 'commentDiff', 'imageDiff', 'frontMatterDiff']) {
      if (stat[kind].length) process.stdout.write(`${name} ${kind}: ${stat[kind].slice(0, 8).join('; ')}\n`);
    }
    if (stat.commentUntranslated) {
      process.stdout.write(`${name} commentUntranslated=${stat.commentUntranslated}\n`);
    }
  }
  process.stdout.write(
    `untranslatedBlocks=${report.totals?.untranslatedBlocks ?? 0}` +
      ` untranslatedHeadings=${report.totals?.untranslatedHeadings ?? 0}` +
      ` descriptionEnglish=${report.totals?.descriptionEnglish ?? 0}` +
      ` frontMatterEnglish=${Object.values(report.summary).reduce((sum, stat) => sum + (stat.frontMatterEnglish || 0), 0)}` +
      ` overlayInflation=${report.totals?.overlayInflation ?? 0}` +
      ` anchorMismatch=${report.totals?.anchorMismatch ?? 0}\n`,
  );
  const intentionalRules = Object.entries(report.totals?.intentionalEnglishRules || {})
    .map(([rule, count]) => `${rule}=${count}`)
    .join(' ');
  process.stdout.write(
    `intentionalEnglish=${report.totals?.intentionalEnglish ?? 0}` +
      `${intentionalRules ? ` rules(${intentionalRules})` : ''}` +
      ` ledger=${report.intentionalLedger?.entries ?? 0}` +
      ` ledgerErrors=${report.totals?.intentionalLedgerErrors ?? 0}` +
      ` unidentified=${report.totals?.intentionalEnglishUnidentified ?? 0}\n`,
  );
  for (const error of report.intentionalLedger?.errors || []) {
    process.stdout.write(`intentional-ledger: ${error}\n`);
  }
  for (const sample of report.frontMatterSamples || []) {
    process.stdout.write(`untranslated-frontmatter: ${sample}\n`);
  }
  for (const sample of report.untranslatedSamples) process.stdout.write(`untranslated: ${sample}\n`);
  for (const sample of report.commentSamples || []) process.stdout.write(`comment-untranslated: ${sample}\n`);
  for (const sample of report.headingSamples || []) process.stdout.write(`untranslated-heading: ${sample}\n`);
  for (const sample of report.descriptionSamples || []) process.stdout.write(`english-description: ${sample}\n`);
  for (const sample of report.inflationSamples || []) process.stdout.write(`inflated-overlay: ${sample}\n`);
  for (const sample of report.anchorSamples || []) process.stdout.write(`anchor-mismatch: ${sample}\n`);
  // A zero exit code is what CI reads: a missing overlay, a blank overlay or an
  // MDX error used to print fine and pass anyway. `untranslatedBlocks` joins
  // the other language misses: clean headings/descriptions/anchors plus
  // thousands of English prose blocks is NOT a completed translation.
  const structural = Object.entries(report.summary).reduce(
    (sum, [, stat]) => sum + stat.missing + stat.extra + (stat.emptyOverlays || 0),
    0,
  );
  const languageMisses =
    (report.totals?.untranslatedBlocks ?? 0) +
    (report.totals?.untranslatedHeadings ?? 0) +
    (report.totals?.descriptionEnglish ?? 0) +
    (report.totals?.overlayInflation ?? 0) +
    // A deliberate-English skip that cannot name its rule, or a ledger entry
    // that is malformed: fail closed instead of trusting the exemption.
    (report.totals?.intentionalEnglishUnidentified ?? 0) +
    (report.totals?.intentionalLedgerErrors ?? 0) +
    // A heading id that does not match the English source is a broken link,
    // not a wording preference: fail the run with file:line samples above.
    (report.totals?.anchorMismatch ?? 0);
  const ok = !structural && !report.mdxErrors.length && !languageMisses;
  if (!ok) process.exitCode = 1;
  return ok;
}

/**
 * Oldest-first section order for the three model-sending paths (translate,
 * comments, pending). `SECTION_SPECS` lists docs newest-first and local paths
 * such as `apply` deliberately keep that order; here the canonical archive
 * must reach the model first so every newer release can reuse what the older
 * one just added to the translation memory.
 *
 * Reuses `compareSectionPriority` from `lib/tm.mjs` — the same numeric,
 * lowest-version-first rule as `resolveConflict`'s `oldest-version-first`:
 * `docs-7.24` < `docs-7.25` < versionless `docs` (the current release).
 * Non-docs sections (hardware/blog/changelog/hub-docs) keep their original
 * relative order and follow every docs section. Stable, so a single
 * `--section=` selection is unchanged (idempotent).
 */
function sortSectionsOldestFirst(sections) {
  const isDocs = (section) => section.name === 'docs' || /^docs-\d/.test(section.name);
  return sections
    .map((section, index) => ({section, index}))
    .sort((a, b) => {
      const aDocs = isDocs(a.section);
      const bDocs = isDocs(b.section);
      if (aDocs && bDocs) {
        return compareSectionPriority(a.section.name, b.section.name) || a.index - b.index;
      }
      if (aDocs) return -1;
      if (bDocs) return 1;
      return a.index - b.index;
    })
    .map(({section}) => section);
}

async function main() {
  // `--help` is answered before parsing and before any command runs: `translate
  // --help` used to start a real translation run, and a bare `--help` fell
  // through to the usage text with exit code 1.
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  const args = parseArgs(argv);
  const command = args._[0];
  const locale = LOCALE_COMMANDS.has(command) ? targetLocale(args) : DEFAULT_TARGET_LOCALE;
  const sections = LOCALE_COMMANDS.has(command) ? sectionsFor(locale) : SECTIONS;
  // Local commands (apply/align/tm/…) keep SECTION_SPECS order. The three
  // model-sending paths re-sort this oldest-first before sending any request.
  let selected = args.section
    ? sections.filter((section) => section.name === args.section)
    : sections;

  if (command === 'import-legacy') {
    process.stdout.write('Building translation memory from legacy projects…\n');
    const {stats} = buildLegacy({
      legacyRoot: args['legacy-root'],
      outDir: WORK_DIR,
      locale,
    });
    process.stdout.write(`${JSON.stringify(stats, null, 2)}\n`);
    return;
  }

  if (command === 'apply') {
    if (!localeHasResources(locale)) {
      // A locale with no resource at all (no glossary, patches, TM file or
      // `i18n/<locale>/` tree) is only a naming convention so far. Applying it
      // would write an English mirror under `i18n/<locale>/`, which is never what
      // a probe run wants; report the zeroes a no-op run produces instead.
      const resources = [
        path.relative(REPO, glossaryFile(locale)),
        path.relative(REPO, patchDir(locale)),
        path.relative(WORKSPACE, tmFile(locale)),
        localeRoot(locale),
      ].join(', ');
      process.stdout.write(
        `locale ${locale}: no translation resources yet (${resources}); ` +
          `nothing to apply, would write under ${localeRoot(locale)}/\n`,
      );
      for (const section of selected) {
        process.stdout.write(
          `${section.name}: files=0 full=0 partial=0 stale=0 none=0 preserved=0 preservedCjk=0 ` +
            (args['dry-run'] ? 'wouldPreserveCjk=0 ' : '') +
            'cjkLossAllowed=0 pendingBlocks=0 commentHits=0 commentMisses=0 ' +
            'legacySkipped=0 orphansRemoved=0\n',
        );
      }
      return;
    }
    const {loadLegacy} = await import('./lib/legacy.mjs');
    // The block memory and the path index load independently. The corpus the
    // index points at has been removed, so the index may be empty while the
    // 33k-entry memory is still fully usable. A locale repo that commits only
    // shards (zh-Hant today) has NO legacy file at all: use empty structures and
    // let `apply` / `adopt` rebuild from the global TM, model and comment memory
    // instead of aborting. `findExact` / `findReference` treat an empty index as
    // "no hit", so this is safe.
    const legacy = loadLegacy(WORK_DIR) || {
      memoryByArea: {},
      index: {},
      skipped: 0,
      total: 0,
      memoryEntries: 0,
    };
    if (!fs.existsSync(path.join(WORK_DIR, 'translation-memory.json'))) {
      process.stderr.write(
        'note: translation-memory.json is absent; applying without legacy memory/index ' +
          '(global TM + shards + comment memory only)\n',
      );
    }
    const modelMemory = loadModelMemory();
    const commentMemory = loadCommentMemory();
    const tm = createGlobalTm({workDir: WORK_DIR, locale});
    const state = readState();
    state.schema = 1;
    state.memory = legacy.memoryEntries;
    for (const section of selected) {
      // Merge only the memory of the areas this section is allowed to use, so a
      // 7.24 page can never inherit a 7.25 link or the other way round.
      const titleIndex = args.adopt ? buildTitleIndex(legacy.index, section.legacy) : null;
      const memory = new Map();
      for (const area of section.legacy) {
        for (const [key, value] of legacy.memoryByArea[area] || []) memory.set(key, value);
      }
      const result = applySection(section, memory, legacy.index, {
        write: !args['dry-run'],
        titleMemory: modelMemory,
        modelMemory,
        commentMemory,
        tm,
        adopt: Boolean(args.adopt),
        titleIndex,
        allowCjkLoss: Boolean(args['allow-cjk-loss']),
      });
      state.sections[section.name] = {
        files: result.files,
        full: result.full,
        partial: result.partial,
        stale: result.stale,
        missing: result.missing,
        preserved: result.preserved,
        preservedCjk: result.preservedCjk,
        cjkLossAllowed: result.cjkLossAllowed,
        pendingBlocks: result.pendingBlocks,
        commentHits: result.commentHits,
        commentMisses: result.commentMisses,
      };
      Object.assign(state.files, result.entries);
      const removed = args['dry-run'] ? 0 : cleanupOverlay(section, result);
      const preservedCjk = result.preservedCjk ?? 0;
      process.stdout.write(
        `${section.name}: files=${result.files} full=${result.full} partial=${result.partial} ` +
          `stale=${result.stale} none=${result.missing} preserved=${result.preserved ?? 0} ` +
          `preservedCjk=${preservedCjk} ` +
          (args['dry-run'] ? `wouldPreserveCjk=${preservedCjk} ` : '') +
          `cjkLossAllowed=${result.cjkLossAllowed ?? 0} ` +
          `pendingBlocks=${result.pendingBlocks} ` +
          `commentHits=${result.commentHits} commentMisses=${result.commentMisses} ` +
          `legacySkipped=${result.legacySkipped ?? 0} orphansRemoved=${removed}\n`,
      );
    }
    if (!args['dry-run']) writeState(state);
    return;
  }

  if (command === 'align') {
    // Read-only alignment probe (`--dry-run`) and the write form. It does not
    // call the provider: it only makes the overlay's image references and page
    // set match the source.
    const summary = alignOverlayImages(selected, {
      dryRun: Boolean(args['dry-run']),
      only: args.file,
      files: args.files
        ? new Set(String(args.files).split(',').map((value) => value.trim()).filter(Boolean))
        : null,
      progress,
    });
    progress.write(
      `align pages=${summary.pages} changed=${summary.changed} +${summary.added} ` +
        `-${summary.removed} ~${summary.replaced} warnings=${summary.warnings} ` +
        `orphans=${summary.orphans} orphansRemoved=${summary.orphansRemoved}\n`,
    );
    return;
  }

  if (command === 'verify') {
    // `--all-locales` checks every configured target that has resources; an
    // explicit `--locale` checks one. Neither changes the no-argument output.
    if (args['all-locales'] && args.locale) {
      process.stderr.write('--all-locales and --locale are mutually exclusive\n');
      process.exitCode = 2;
      return;
    }
    if (args['all-locales']) {
      const locales = resourceLocales();
      if (!locales.length) {
        process.stdout.write('all-locales: no configured locale has translation resources yet\n');
        return;
      }
      const failed = [];
      for (const tag of locales) {
        process.stdout.write(`\n=== locale ${tag}\n`);
        const report = await verify({compile: !args['no-compile'], locale: tag});
        if (!printVerifyReport(report)) failed.push(tag);
      }
      process.stdout.write(
        `\nall-locales: checked ${locales.length} (${locales.join(', ')}); failed=${failed.length}` +
          `${failed.length ? ` (${failed.join(', ')})` : ''}\n`,
      );
      if (failed.length) process.exitCode = 1;
      return;
    }
    // `verify` is read-only, so a well-formed tag that is not in
    // `docusaurus.config.ts` yet is a valid probe.
    const tag = assertTranslationLocale(args.locale || DEFAULT_TARGET_LOCALE, {readOnly: true});
    const report = await verify({compile: !args['no-compile'], locale: tag});
    if (report.noResources) {
      process.stdout.write(
        `locale ${tag}: no translation resources yet; nothing to verify, 0 files under ${localeRoot(tag)}/\n`,
      );
    }
    printVerifyReport(report);
    return;
  }

  if (command === 'pending') {
    selected = sortSectionsOldestFirst(selected);
    progress = args.json ? process.stderr : process.stdout;
    preparePlan({locale});
    const pending = countPending(selected);
    // Comment lines are part of what has to be translated: the deploy gate must
    // not see `pending=0` while a fence still carries an English comment.
    const comments = commentPlan(selected, loadCommentMemory()).reduce(
      (sum, job) => sum + job.lines.length,
      0,
    );
    if (args.json) {
      // `--pages` adds the page-level list (`section`/`path`/`blocks`/`title`);
      // CI prints it in the job summary when a run publishes with English left.
      const payload = {
        pending: pending.units + comments,
        blocks: pending.blocks,
        titles: pending.titles,
        sidebar_labels: pending.labels,
        descriptions: pending.descriptions,
        comments,
        pages: pending.pages,
        sections: pending.bySection,
      };
      if (args.pages) {
        payload.page_list = pending.pageList;
        payload.page_list_truncated = pending.pageListTruncated;
      }
      process.stdout.write(`${JSON.stringify(payload)}\n`);
      return;
    }
    for (const [name, stat] of Object.entries(pending.bySection)) {
      progress.write(
        `${name}: blocks=${stat.blocks} titles=${stat.titles} ` +
          `sidebar_labels=${stat.sidebar_labels ?? 0} descriptions=${stat.descriptions ?? 0}\n`,
      );
    }
    progress.write(
      `pending=${pending.units + comments} blocks=${pending.blocks} titles=${pending.titles} ` +
        `sidebar_labels=${pending.labels} descriptions=${pending.descriptions} ` +
        `comments=${comments} pages=${pending.pages}\n`,
    );
    return;
  }

  if (command === 'translate') {
    selected = sortSectionsOldestFirst(selected);
    // `--json` promises exactly one JSON object on stdout, so progress moves to
    // stderr; a `| tee` in CI then never has to filter npm banner lines out of a
    // half-JSON stream.
    progress = args.json ? process.stderr : process.stdout;
    if (args['dry-run'] && args.apply) {
      process.stderr.write('--apply and --dry-run are mutually exclusive\n');
      process.exitCode = 2;
      return;
    }
    const budgetMinutes = optionalNumber(args['budget-minutes'], 'budget-minutes');
    const maxBlocks = optionalNumber(args['max-blocks'], 'max-blocks');
    if (maxBlocks !== null && !Number.isInteger(maxBlocks)) {
      process.stderr.write(`--max-blocks must be a whole number (got "${args['max-blocks']}")\n`);
      process.exitCode = 2;
      return;
    }
    // `--limit` used to default to 20 pages per section. That is a sensible cap
    // for an unbounded repair run, but it silently caps a *budgeted* batch at 20
    // pages per section — the budget is supposed to be the only bound there, so
    // a budgeted/unit-capped run defaults to "no page limit". `--limit=N` still
    // wins when it is given.
    const limit = args.limit === undefined
      ? budgetMinutes !== null || maxBlocks !== null
        ? 0
        : 20
      : Number(args.limit);
    const only = args.file;
    const files = args.files
      ? new Set(String(args.files).split(',').map((value) => value.trim()).filter(Boolean))
      : null;
    const kinds = parseKinds(args.kinds);
    const concurrency = Number(args.concurrency || 4);
    const state = readState();
    const modelMemory = loadModelMemory();
    const commentMemory = loadCommentMemory();
    preparePlan({locale, modelMemory});
    const run = createRun({budgetMinutes, maxBlocks});
    // Per-page wall-clock cap (config/translation.yml#page_max_ms or
    // TRANSLATE_PAGE_MAX_MS); 0 disables it.
    run.pageMaxMs = pageMaxMs();
    // The incremental pending delta is only exact when the plan covers every
    // unit the full count sees (a `--kinds=blocks` repair run would otherwise
    // attribute the untranslated title to the page and lower the count).
    run.pendingIncrementalAllowed = Boolean(kinds.blocks && kinds.title && kinds.labels && kinds.descriptions);
    // The explicit checkpoint is written before anything else can be spent or
    // written. A dry run writes nothing (not even the checkpoint), matching its
    // read-only contract. `recomputePending` is the deploy gate's own planner.
    if (!args['dry-run']) {
      const cp = startCheckpoint(run, {
        locale,
        budgetMinutes,
        maxBlocks,
        recomputePending: () => countPending(sections),
      });
      progress.write(
        `checkpoint: ${path.relative(REPO, CHECKPOINT_FILE)} run=${cp.run_id} ` +
          `deadline=${cp.deadline ?? 'none'}\n`,
      );
      // Arm before preprocessing: refresh/planning are synchronous and cannot
      // be interrupted, so the guard must already be pending. When the whole
      // budget is smaller than the safety margin, `room()` commits the stop
      // here — before a single byte is refreshed or a request is considered.
      armBudgetGuard(run);
      if (run.room() <= 0) {
        progress.write('budget: less than the safety margin remains; stopping before any request\n');
      }
    }

    // Rebuild the pages whose English source changed *before* planning, so the
    // English blocks a refresh leaves behind are part of this batch's normal
    // queue. Offline: the memory supplies every translation; nothing here calls
    // the model. A missing memory is a warning, never a failure — the run then
    // translates from the overlays as it always did.
    // Both preprocessing stages below can rewrite overlays, which invalidates
    // the opening pending count: recount once if either changed a file.
    let planMutated = false;
    if (!run.stopped && args['refresh-changed'] && !args['no-refresh-changed']) {
      if (!refreshEnabled()) {
        progress.write(
          'refresh: disabled (config/translation.yml#refresh_changed or TRANSLATE_REFRESH_CHANGED)\n',
        );
      } else {
        const {tm, reason} = loadRefreshTm(locale);
        if (!tm) {
          process.stderr.write(`warning: refresh skipped: ${reason}; overlays were not touched\n`);
          progress.write(`refresh: skipped (${reason})\n`);
        } else {
          const refresh = refreshChanged({
            sections: selected,
            state,
            tm,
            only,
            files,
            rulesVersion: rulesFingerprint(),
            dryRun: Boolean(args['dry-run']),
            log: (line) => progress.write(`${line}\n`),
          });
          run.refresh = refreshJournal(refresh);
          progress.write(`${formatRefreshSummary(refresh)}\n`);
          if (refresh.dryRun) {
            if (args.json) {
              // `--json` promises one object on stdout even for the read-only
              // form, so a script never has to guess whether a refresh ran.
              process.stdout.write(
                `${JSON.stringify({refresh: refreshJournal(refresh), pending: null, stopped: 'dry-run'})}\n`,
              );
            }
            progress.write(
              'note: --refresh-changed --dry-run reports the refresh only; nothing was written or translated.\n',
            );
            return;
          }
          if (refresh.dirty) {
            writeState(state);
            planMutated = true;
          }
        }
      }
    }

    // Validate pipeline-written overlays that are already `full`: they are
    // never planned again, so without this sweep a broken page written before
    // the MDX guard existed would keep the release gate red forever.
    if (!args['dry-run'] && !run.stopped) {
      const swept = await revertInvalidOverlays({
        sections: selected,
        state,
        only,
        files,
        log: (line) => progress.write(line),
      });
      if (swept.dirty) {
        writeState(state);
        planMutated = true;
      }
    }

    // The opening checkpoint counted the tree before the refresh / MDX sweep.
    // Re-seed the incremental tracker from the authoritative planner instead of
    // carrying a stale starting point into the per-page deltas.
    if (planMutated && run.pendingTracker) {
      const full = countPending(sections);
      recountPending(run.pendingTracker, full);
      recordPage(run.checkpoint, {pending: full, atMs: Date.now()});
      writeCheckpoint(WORK_DIR, run.checkpoint);
      progress.write(`pending_recount=preprocess reason=overlays_rebuilt pending=${full.units}\n`);
    }

    if (args['dry-run']) {
      let dryFiles = 0;
      let dryBlocks = 0;
      let dryTmReused = 0;
      let dryLlmPending = 0;
      for (const section of selected) {
        if (run.stopped) break;
        const result = await translateSection(section, null, state, {
          limit,
          dryRun: true,
          only,
          files,
          kinds,
          modelMemory,
          commentMemory,
          concurrency,
          run,
        });
        dryFiles += result.done;
        dryBlocks += result.sentBlocks;
        dryTmReused += result.tmReused ?? 0;
        dryLlmPending += result.llmPending ?? 0;
      }
      const dryPending = countPending(sections).units;
      progress.write(
        `dry-run files=${dryFiles} blocks=${dryBlocks} tm_reused=${dryTmReused} ` +
          `llm_pending=${dryLlmPending} pending=${dryPending}\n`,
      );
      if (args.json) {
        // One object on stdout, in the same shape the batch summary has, so a
        // script reads it with the parser it already has (`readSummary` accepts
        // `stopped: 'dry-run'` and a `translated: 0`). Nothing was written:
        // `tm_reused` is what the memory already answers, `llm_pending` is what
        // a real run would still send.
        process.stdout.write(
          `${JSON.stringify({
            translated: 0,
            pending: dryPending,
            stopped: 'dry-run',
            dry_run: true,
            tm_reused: dryTmReused,
            llm_pending: dryLlmPending,
            blocks: dryBlocks,
            files: dryFiles,
          })}\n`,
        );
      }
      return;
    }

    let client = null;
    try {
      client = new Client(loadConfig(locale));
    } catch (error) {
      // Missing/invalid LLM_* configuration still reports what is left, so CI
      // can say "pending N, stopped error" instead of dying with a stack trace.
      run.stopError(error);
      process.stderr.write(`${error.message}\n`);
    }
    if (client && !args['dry-run']) {
      // The quarantine ledger is keyed to the LLM configuration that produced
      // the failures: a model or endpoint change starts from an empty history.
      run.quarantine = loadQuarantine(WORK_DIR, {fingerprint: llmFingerprint(client.config)});
      const settings = quarantineSettings({policy: translationPolicy()});
      run.quarantineThreshold = settings.threshold;
      run.quarantineCooldownMs = settings.cooldownMs;
      progress.write(
        `quarantine: active=${countQuarantined(run.quarantine)} ` +
          `entries=${Object.keys(run.quarantine.entries).length} ` +
          `threshold=${settings.threshold} cooldown_hours=${settings.cooldownMs / 3600000}\n`,
      );
    }

    if (!run.error) {
      // A stop sign from the runner (job timeout, cancelled job) ends the batch
      // between two requests: the page in flight finishes its current batch and
      // is written, then the checkpoint and the JSON summary run as usual.
      const onSignal = (signal) => {
        process.stderr.write(`${signal}: stopping after the current batch\n`);
        if (run.stopped) return;
        run.stopped = 'budget';
        run.limit = 'signal';
        // Persist the signal stop immediately: the runner may kill the process
        // outright after this, and the next scheduled round reads this record.
        finalizeCheckpoint(run);
      };
      process.once('SIGTERM', onSignal);
      process.once('SIGINT', onSignal);
      for (const section of selected) {
        if (run.stopped) break;
        await translateSection(section, client, state, {
          limit,
          dryRun: false,
          only,
          files,
          kinds,
          modelMemory,
          commentMemory,
          concurrency,
          run,
        });
      }
    }

    // Comments are prose too: they are not part of a page's block plan, so a
    // page that is otherwise fully translated would never send them. Translate
    // them in the same batch (one request per group of comment lines), then put
    // the memory on every overlay so a page with no other change is updated.
    if (!run.error && client && kinds.comments) {
      const comments = await translateComments(selected, client, {
        limit: 200,
        dryRun: false,
        only,
        files,
        locale,
        run,
        shouldStop: () => run.room() <= 0,
      });
      if (comments.translated) {
        const applied = applyCommentTranslations(selected, {only, files});
        progress.write(
          `comments translated=${comments.translated} pages=${applied.changed} ` +
            `hits=${applied.hits} misses=${applied.misses}\n`,
        );
      }
    }

    // Provider work is over: image alignment and the final flush are local, so
    // a guard firing during them would mislabel a completed run as a stop.
    if (!run.stopped) disarmBudgetGuard(run);

    // Image alignment is local (no provider call): run it even when the block
    // budget is exhausted, and also for pages the translation plan skipped
    // because they have no English text left.
    if (kinds.images) {
      const aligned = alignOverlayImages(selected, {only, files, run, progress});
      progress.write(
        `images pages=${aligned.pages} changed=${aligned.changed} ` +
          `+${aligned.added} -${aligned.removed} warnings=${aligned.warnings} ` +
          `orphansRemoved=${aligned.orphansRemoved}\n`,
      );
    }

    // Everything a later run reads back: the overlays are already on disk (one
    // atomic write per page), this flushes the small state next to them.
    checkpoint(run, {state, modelMemory, force: true, locale});
    // Final checkpoint: done / budget / signal / error, with finished_at and a
    // non-negative deadline-elapsed proof. `recordStop` is sticky on the stop
    // time but refreshes counters, so this agrees with the run journal below.
    finalizeCheckpoint(run);
    // Granularity report: how many per-page checkpoints were incremental vs a
    // full recount, plus what the page cap and quarantine did. One line, so a
    // CI log reader can see the saving without parsing every page.
    progress.write(
      `batch_limits pending_incremental=${run.pendingIncremental ?? 0} ` +
        `pending_fallback=${run.pendingFallbacks ?? 0} page_capped=${run.cappedPages} ` +
        `quarantined_blocks=${run.quarantinedBlocks}` +
        `${run.quarantine ? ` quarantine_active=${countQuarantined(run.quarantine)}` : ''}\n`,
    );
    if (client) client.log(USAGE_FILE);
    // The planner's TM and keep-English ledger were loaded once at the start of
    // the batch (preparePlan above), but this batch has just flushed new shards
    // and locks to disk. Counting with that stale snapshot over-reports pending:
    // blocks the model just kept in English still look untranslated to the old
    // TM, so the batch summary can say 24 while a fresh `pending --json` says 2.
    // Reload the plan state before the authoritative summary so both agree.
    // This only refreshes what is *read* — it queues no new work and never
    // lowers the pending == 0 gate.
    preparePlan({locale, modelMemory});
    const pending = countPending(sections);
    // The deliberate-English ledger is durable state like the keep-English
    // locks: write it once per batch, then fail closed if any skip happened
    // without a rule id (a policy hole, not a translation miss).
    const intentional = planIntentional ? intentionalSummary(planIntentional) : null;
    if (intentional && intentional.unidentified > 0 && !run.error) {
      run.stopError(
        new Error(
          `${intentional.unidentified} block(s) were skipped without a policy rule id; ` +
            `see ${relative(WORKSPACE, INTENTIONAL_FILE)}`,
        ),
      );
    }
    if (planIntentional) saveIntentionalLedger(planIntentional);
    const pendingComments = kinds.comments
      ? commentPlan(selected, loadCommentMemory(), {only, files}).reduce(
          (sum, job) => sum + job.lines.length,
          0,
        )
      : null;
    writeRunJournal({run, pending, client, pendingComments});
    emitTranslateSummary({run, pending, client, json: Boolean(args.json), pendingComments});
    if (run.error) process.exitCode = 1;
    return;
  }


/**
 * Section-scoped memory, as `apply` uses it today.
 *
 * A derived section also reads the canonical version, because that is where its
 * wording comes from.
 */
function sectionMemory(section, legacy, model) {
  const local = new Map();
  for (const area of section.legacy || []) {
    for (const [key, value] of Object.entries(legacy[area] || {})) local.set(key, value);
  }
  if (section.derivedFrom) {
    const canonical = SECTIONS.find((item) => item.name === section.derivedFrom);
    for (const area of canonical?.legacy || []) {
      for (const [key, value] of Object.entries(legacy[area] || {})) {
        if (!local.has(key)) local.set(key, value);
      }
    }
  }
  return (english) => {
    const key = normalize(english);
    const generated = model.get(`${section.name}\u0000${key}`);
    if (generated !== undefined) return generated;
    return local.get(key) ?? null;
  };
}

/**
 * What switching to the global memory would change.
 *
 * Only the blocks that are still English today are counted: those are the ones
 * the global memory could fill for free. Blocks that already have Chinese keep
 * their wording, so a wording comparison would be a different (and much larger)
 * exercise.
 */
function tmDryRun(sections, built, legacy, model) {
  const bySection = {};
  let gain = 0;
  let pagesAffected = 0;
  let policyEnglish = 0;
  let keptOriginal = 0;
  let untranslated = 0;
  const examples = [];
  const keptExamples = [];
  const missingExamples = [];

  const identity = (text, english) => text !== null && normalize(text) === normalize(english);

  for (const section of sections) {
    const sourceBase = path.join(REPO, section.source);
    const overlayBase = path.join(REPO, section.overlay);
    const current = sectionMemory(section, legacy, model);
    const stat = {
      pages: 0,
      pending: 0,
      policyEnglish: 0,
      keptOriginal: 0,
      globalFillable: 0,
      gain: 0,
      untranslated: 0,
      pagesAffected: 0,
    };

    for (const sourcePath of walkMarkdown(sourceBase)) {
      const rel = relative(sourceBase, sourcePath);
      if (isTranslationExcluded(section, rel)) continue;
      const overlayPath = path.join(overlayBase, rel);
      const body = splitFrontMatter(
        fs.readFileSync(fs.existsSync(overlayPath) ? overlayPath : sourcePath, 'utf8'),
      ).body;
      const pending = pendingSegments(body).blocks;
      if (pending.length === 0) continue;
      stat.pages++;
      let pageGain = 0;
      for (const block of pending) {
        stat.pending++;
        const currentText = current(block);
        const globalEntry = built.entries.get(tmKeyOf(block));

        // Legal statements and identifiers are translated to themselves on
        // purpose; they are not misses.
        if (identity(currentText, block) || isLegal(block)) {
          stat.policyEnglish++;
          policyEnglish++;
          continue;
        }
        if (currentText !== null) {
          // The memory has a Chinese translation but the page keeps the source
          // text. That is correct for regulatory wording (Spanish, Russian,
          // French) and a real defect for anything else, so it is reported for a
          // human look rather than counted as a miss.
          stat.keptOriginal++;
          keptOriginal++;
          if (keptExamples.length < 12) {
            keptExamples.push({
              section: section.name,
              rel,
              english: block.trim().slice(0, 90),
              chinese: String(currentText).slice(0, 90),
            });
          }
          continue;
        }
        if (globalEntry && !identity(globalEntry.text, block)) {
          stat.globalFillable++;
          stat.gain++;
          gain++;
          pageGain++;
          if (examples.length < 12) {
            examples.push({
              section: section.name,
              rel,
              english: block.trim().slice(0, 90),
              chinese: globalEntry.text.slice(0, 90),
              origin: globalEntry.origin,
            });
          }
          continue;
        }
        // The memory only has an "identity" entry (keep English): policy, not
        // a missing translation.
        if (globalEntry && identity(globalEntry.text, block)) {
          stat.policyEnglish++;
          policyEnglish++;
          continue;
        }
        stat.untranslated++;
        untranslated++;
        if (missingExamples.length < 12) {
          missingExamples.push({section: section.name, rel, english: block.trim().slice(0, 120)});
        }
      }
      if (pageGain > 0) stat.pagesAffected++;
    }

    pagesAffected += stat.pagesAffected;
    bySection[section.name] = stat;
  }

  return {
    totals: {gain, pagesAffected, policyEnglish, keptOriginal, untranslated},
    sections: bySection,
    examples,
    keptExamples,
    missingExamples,
  };
}

function tmKeyOf(english) {
  return `block\u0000${normalize(english)}`;
}

function parseCommentArray(raw, count) {
  let text = String(raw ?? '').trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(text);
  if (fenced) text = fenced[1].trim();
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  let value;
  try {
    value = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!Array.isArray(value) || value.length !== count) return null;
  if (!value.every((item) => typeof item === 'string' && item.trim() !== '')) return null;
  return value.map((item) => item.trim().replace(/^#+\s*/, '').replace(/\s*\r?\n\s*/g, ' '));
}

/**
 * Comment translation jobs.
 *
 * Adjacent comment lines are sent as one run, because upstream pages wrap a
 * sentence over several `#` lines and translating each line alone produces
 * fragments. Only lines missing from the comment memory form a job, and a job
 * that repeats across 7.24 and 7.25 is sent once.
 */
function commentPlan(sections, memory, {only, files = null} = {}) {
  const jobs = [];
  const seen = new Set();
  // A sentence can appear on several pages; translate it once.
  const pending = new Set();
  for (const section of sections) {
    const base = path.join(REPO, section.source);
    for (const sourcePath of walkMarkdown(base)) {
      const rel = relative(base, sourcePath);
      if (only && rel !== only) continue;
      if (files && files.size && !files.has(rel)) continue;
      if (isTranslationExcluded(section, rel)) continue;
      const {body} = splitFrontMatter(fs.readFileSync(sourcePath, 'utf8'));
      const entries = commentLines(body).filter(
        (entry) =>
          !entry.blockSkip &&
          classifyComment(entry.text, entry.next, entry.hashes.length).kind === 'comment',
      );
      let run = [];
      const emit = (lines) => {
        if (lines.length === 0) return;
        const dedupe = `${lines[0].language}\u0000${lines.map((line) => line.text.trim()).join('\u0001')}`;
        if (seen.has(dedupe)) return;
        seen.add(dedupe);
        const fresh = [];
        for (const line of lines) {
          const key = commentKey(line.language, line.text);
          if (pending.has(key)) continue;
          pending.add(key);
          fresh.push({key, text: line.text.trim()});
        }
        if (fresh.length === 0) return;
        jobs.push({section: section.name, rel, language: lines[0].language, lines: fresh});
      };
      const flush = () => {
        let chunk = [];
        for (const entry of run) {
          if (memory.has(commentKey(entry.language, entry.text))) {
            emit(chunk);
            chunk = [];
            continue;
          }
          chunk.push(entry);
        }
        emit(chunk);
        run = [];
      };
      for (const entry of entries) {
        const previous = run[run.length - 1];
        if (
          previous &&
          entry.block === previous.block &&
          entry.index === previous.index + 1 &&
          entry.hashes === previous.hashes
        ) {
          run.push(entry);
        } else {
          flush();
          run = [entry];
        }
      }
      flush();
    }
  }
  return jobs;
}

/**
 * Take at most `limit` comment lines from the job list.
 *
 * `--limit` is the cost cap of one invocation: it counts comment lines sent, not
 * pages, because that is what the provider charges for.
 */
function takeLines(jobs, limit) {
  const out = [];
  let used = 0;
  for (const job of jobs) {
    if (used >= limit) break;
    const room = limit - used;
    const lines = job.lines.slice(0, room);
    out.push({...job, lines});
    used += lines.length;
  }
  return out;
}

/** Group comment runs into requests of at most `maxLines` comment lines. */
function batchJobs(jobs, maxLines = 30) {
  const batches = [];
  let current = {jobs: [], lines: []};
  for (const job of jobs) {
    if (current.lines.length > 0 && current.lines.length + job.lines.length > maxLines) {
      batches.push(current);
      current = {jobs: [], lines: []};
    }
    current.jobs.push(job);
    current.lines.push(...job.lines);
  }
  if (current.lines.length > 0) batches.push(current);
  return batches;
}

async function translateComments(
  sections,
  client,
  {limit, batch, dryRun, only, files = null, locale = DEFAULT_TARGET_LOCALE, run = null, shouldStop = null},
) {
  const memory = loadCommentMemory();
  const jobs = commentPlan(sections, memory, {only, files});
  const totalLines = jobs.reduce((sum, job) => sum + job.lines.length, 0);
  const characters = jobs.reduce(
    (sum, job) => sum + job.lines.reduce((n, line) => n + line.text.length, 0),
    0,
  );
  const budget = takeLines(jobs, Number(limit || 200));
  const batches = batchJobs(budget, Number(batch || 40));
  const planned = budget.reduce((sum, job) => sum + job.lines.length, 0);

  const summary = {
    jobs: jobs.length,
    lines: totalLines,
    characters,
    plannedLines: planned,
    batches: batches.length,
    sections: {},
  };
  for (const job of jobs) {
    summary.sections[job.section] = (summary.sections[job.section] || 0) + job.lines.length;
  }
  if (dryRun) {
    process.stdout.write(`${JSON.stringify(summary, null, 1)}\n`);
    for (const [index, batch] of batches.slice(0, 5).entries()) {
      process.stdout.write(`batch ${index + 1}: lines=${batch.lines.length} jobs=${batch.jobs.length}\n`);
      for (const line of batch.lines.slice(0, 10)) process.stdout.write(`  ${line.text}\n`);
      if (batch.lines.length > 10) process.stdout.write(`  … ${batch.lines.length - 10} more\n`);
    }
    return summary;
  }

  let done = 0;
  let translated = 0;
  let skipped = 0;
  // The comment path used to pass its own system prompt and therefore lost the
  // locale profile (style, terminology) and the script guard. It now starts
  // from `client.system(text)` — profile and relevant glossary included — and
  // appends the JSON envelope rules.
  const systemFor = (text) => `${client.system(text)}\n\n${commentRules(locale)}`;
  for (const batch of batches) {
    if (shouldStop && shouldStop()) {
      process.stderr.write(`stopping comment batch ${done + 1}: run budget exhausted\n`);
      break;
    }
    const prompt = JSON.stringify(batch.lines.map((line) => line.text), null, 1);
    let pieces = null;
    for (let attempt = 0; attempt < 2 && !pieces; attempt++) {
      const raw = await client.chat(prompt, {system: systemFor(prompt)});
      pieces = parseCommentArray(raw, batch.lines.length);
      if (!pieces) {
        process.stderr.write(`retry comment batch ${done + 1}: expected ${batch.lines.length} lines\n`);
      }
    }
    if (!pieces) {
      skipped += batch.lines.length;
      process.stderr.write(`skip comment batch ${done + 1} (${batch.lines.length} lines): unparseable\n`);
      continue;
    }
    // Comments are prose too: a `zh-Hant` batch that comes back in Simplified
    // characters is retried once with the offending forms quoted back, then
    // kept and reported.
    const issues = pieces.flatMap((piece) => scriptIssues(piece, locale));
    if (issues.length) {
      const retriedPrompt =
        `${prompt}\n\n${feedbackFor(locale, issues)}\n` +
        'Return the same JSON array, one corrected line per input line.';
      const retried = parseCommentArray(
        await client.chat(retriedPrompt, {system: systemFor(prompt)}),
        batch.lines.length,
      );
      const remaining = retried
        ? retried.flatMap((piece) => scriptIssues(piece, locale))
        : issues;
      if (remaining.length) {
        const first = batch.jobs[0];
        recordScriptWarning(run, {
          file: `${first.section}/${first.rel}`,
          kind: 'comment',
          issues: remaining,
          text: (retried || pieces).join(' | '),
        });
      }
      if (retried) pieces = retried;
    }
    batch.lines.forEach((line, index) => memory.set(line.key, pieces[index]));
    saveCommentMemory(memory);
    run?.countComments(pieces.length);
    done += 1;
    translated += pieces.length;
    const first = batch.jobs[0];
    process.stdout.write(
      `batch ${done}/${batches.length}: ${pieces.length} comments (${first.section}/${first.rel} …)\n`,
    );
  }
  process.stdout.write(
    `comments batches=${done}/${batches.length} lines=${translated} skipped=${skipped} ` +
      `tokens(prompt/completion)=${client.usage.prompt}/${client.usage.completion}\n`,
  );
  return {...summary, done, translated, skipped};
}

  if (command === 'descriptions') {
    const config = loadConfig(locale);
    const client = new Client(config);
    const run = createRun({});
    const modelMemory = loadModelMemory();
    // `preparePlan` (see ~L586) now always builds a global TM: it tolerates a
    // missing translation-memory.json by using shards + comment memory, and
    // prints a note distinguishing "no memory at all" from "no legacy, shards
    // used". `lookupTitle(tm, ...)` below therefore never throws on a
    // shards-only repo. A memory file that EXISTS but is malformed still throws
    // from createGlobalTm, so the stricter error is preserved.
    const {tm} = preparePlan({locale});
    const prompts = [];
    let skipped = 0;
    for (const section of selected) {
      const sourceBase = path.join(REPO, section.source);
      for (const file of walkMarkdown(sourceBase)) {
        const rel = relative(sourceBase, file);
        const {frontMatter} = splitFrontMatter(fs.readFileSync(file, 'utf8'));
        const english = readField(frontMatter, 'description');
        if (!english) continue;
        if (modelMemory.get(`description:${english}`) || lookupTitle(tm, english)) {
          skipped++;
          continue;
        }
        prompts.push(english);
      }
    }
    process.stdout.write(`descriptions: ${prompts.length} to translate, ${skipped} already known\n`);
    if (!args['dry-run']) {
      const queue = [...new Set(prompts)];
      let done = 0;
      const worker = async () => {
        while (queue.length) {
          const english = queue.shift();
          const firstLine = (text) => {
            const line = String(text ?? '').split('\n')[0].trim().replace(/^["']|["']$/g, '');
            return line && line !== english ? line : null;
          };
          const guarded = await guardScript({
            client,
            text: firstLine(await client.chat(descriptionPrompt(locale, english))) || '',
            locale,
            file: 'descriptions',
            kind: 'description',
            rewrite: (retry) => firstLine(retry),
            record: (warning) => recordScriptWarning(run, warning),
          });
          const clean = firstLine(guarded.text);
          if (clean) modelMemory.set(`description:${english}`, clean);
          done++;
          if (done % 25 === 0) process.stdout.write(`  ${done}/${prompts.length}\n`);
        }
      };
      await Promise.all(Array.from({length: Number(args.concurrency || 4)}, worker));
      // `writeBaseline: false`: the 26 MB baseline is committed to git and a batch
    // must not rewrite it (see `lib/model-memory.mjs`); the shard carries the
    // new keys instead.
    saveModelMemory(modelMemory, {locale, writeBaseline: false});
      client.log(USAGE_FILE);
      process.stdout.write(
        `translated ${done} description(s), tokens(prompt/completion)=${client.usage.prompt}/${client.usage.completion}\n`,
      );
      reportScriptWarnings(run);
    }
    return;
  }

  if (command === 'comments') {
    selected = sortSectionsOldestFirst(selected);
    const config = loadConfig(locale);
    const client = new Client(config);
    const run = createRun({});
    const summary = await translateComments(selected, client, {
      limit: args.limit,
      dryRun: Boolean(args['dry-run']),
      only: args.file,
      files: args.files
        ? new Set(String(args.files).split(',').map((value) => value.trim()).filter(Boolean))
        : null,
      locale,
      run,
    });
    if (!args['dry-run']) {
      // The memory is not the deliverable: a comment batch that only writes
      // `comment-memory.json` leaves the overlay in English. Apply it to every
      // overlay before reporting, so `verify` sees the same state the user does.
      const applied = applyCommentTranslations(selected, {only: args.file});
      client.log(USAGE_FILE);
      const mem = loadCommentMemory();
      process.stdout.write(
        `comment-memory=${mem.size} pages=${applied.changed} hits=${applied.hits} misses=${applied.misses}\n`,
      );
      reportScriptWarnings(run);
    }
    void summary;
    return;
  }

  if (command === 'tm') {
    const legacyPath = path.join(WORK_DIR, 'translation-memory.json');
    // A shards-only locale repo has no legacy file: use an empty store so the
    // dry-run report still works. A PRESENT but malformed file still throws
    // from JSON.parse, so the stricter error is not weakened.
    const hasLegacy = fs.existsSync(legacyPath);
    const legacy = hasLegacy ? JSON.parse(fs.readFileSync(legacyPath, 'utf8')) : {};
    // The big file is optional in CI; shards carry the committed translations.
    const modelRaw = Object.fromEntries(readModelMemory({workDir: WORK_DIR}));
    const commentPath = path.join(WORK_DIR, 'comment-memory.json');
    const commentRaw = fs.existsSync(commentPath)
      ? JSON.parse(fs.readFileSync(commentPath, 'utf8'))
      : {entries: {}};

    const built = buildGlobalTm({
      legacy,
      model: modelRaw,
      comment: commentRaw,
      arbitrateVersions: !hasLegacy,
    });
    built.locale = locale;
    const payload = serializeTm(built, {locale});
    if (!args['dry-run']) saveTm(payload, {locale});

    const report = tmDryRun(selected, built, legacy, new Map(Object.entries(modelRaw)));
    const outJson = path.join(REPO, 'reports/tm-dry-run.json');
    const outMd = path.join(REPO, 'reports/tm-dry-run.md');
    ensureDir(path.dirname(outJson));
    fs.writeFileSync(outJson, `${JSON.stringify({generated_at: payload.generated_at, counts: built.counts, conflicts: payload.conflicts, ...report}, null, 1)}\n`);
    fs.writeFileSync(outMd, renderTmReport(payload, report));
    process.stdout.write(
      `tm entries=${built.entries.size} conflicts=${built.conflicts.length} ` +
        `resolved=${built.resolutions.length} ` +
        `gain=${report.totals.gain} kept=${report.totals.keptOriginal} ` +
        `policy=${report.totals.policyEnglish} missing=${report.totals.untranslated}` +
        `${args['dry-run'] ? ' (dry-run, tm not written)' : ''}\n`,
    );
    return;
  }

  if (command === 'admonitions') {
    // Read-only inventory: how many `:::type … :::` blocks exist and how many are
    // still queued. Before the block splitter learned the container, the queued
    // number was structurally zero on every page.
    let total = 0;
    let queued = 0;
    for (const section of selected) {
      const sourceBase = path.join(REPO, section.source);
      const overlayBase = path.join(REPO, section.overlay);
      let found = 0;
      let waiting = 0;
      const samples = [];
      for (const sourcePath of walkMarkdown(sourceBase)) {
        const rel = relative(sourceBase, sourcePath);
        const sourceBody = splitFrontMatter(fs.readFileSync(sourcePath, 'utf8')).body;
        const overlayPath = path.join(overlayBase, rel);
        const overlayBody = fs.existsSync(overlayPath)
          ? splitFrontMatter(fs.readFileSync(overlayPath, 'utf8')).body
          : sourceBody;
        found += pendingSegments(sourceBody).admonitions.length;
        const plan = pendingSegments(overlayBody);
        waiting += plan.admonitions.length;
        if (plan.admonitions.length && samples.length < 3) {
          samples.push(`${rel}: ${plan.admonitions[0].split('\n')[0].trim()}`);
        }
      }
      total += found;
      queued += waiting;
      process.stdout.write(
        `${section.name}: admonitions=${found} queued=${waiting}` +
          `${samples.length ? ` samples=${JSON.stringify(samples)}` : ''}\n`,
      );
    }
    process.stdout.write(`admonitions total=${total} queued=${queued}\n`);
    return;
  }

  if (command === 'status') {
    const state = readState();
    const commentMemory = loadCommentMemory();
    process.stdout.write(
      `${JSON.stringify({memory: state.memory, commentMemory: commentMemory.size, sections: state.sections}, null, 2)}\n`,
    );
    return;
  }

  process.stdout.write(`${USAGE}\n`);
  process.exitCode = 1;
}

main().catch((error) => {
  // A bad `--locale=` or a bad option is a user error: one line, no stack
  // trace. A usage error exits 2 (a script's typo is not a runtime failure).
  const message =
    error instanceof LocaleError || error instanceof UsageError
      ? error.message
      : error.stack || error.message;
  process.stderr.write(`${message}\n`);
  process.exitCode = error instanceof UsageError ? 2 : 1;
});
