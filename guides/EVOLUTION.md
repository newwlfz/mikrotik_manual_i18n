# Evolution, triage and handoff

This is the inheritance document for a session that starts without the
conversation that produced the current state. It answers four questions:

1. How is a stalled or wrong locale triaged, and where does the fix belong?
2. How is case-specific policy data governed, and how is it periodically
   consolidated into generic template logic?
3. How is a change validated, propagated, observed and rolled back?
4. What is still open, and what should the next session read first?

The companion file is [`EVOLUTION-BACKLOG.md`](EVOLUTION-BACKLOG.md): the open
items with status, next step and acceptance criteria.

Nothing here replaces a source of truth. When this document and the code
disagree, the code wins; when a command is missing, `package.json` wins; when a
locale list is in question, `locales.json` wins. Several older guides are
historical snapshots and say so in their own status banner (`CI.md`,
`HANDOFF.md`, `PIPELINE.md`, `CONTRACT.md`, and the template's
`TRANSLATION.md`); read them for mechanisms, not for current counts.

---

## 1. Purpose and non-negotiables

The project is a source-faithful mirror of `manual.mikrotik.com`:
one English hub repository, one repository per language, one Pages site per
repository. The hub owns the English source, the shared toolchain, the language
registry and the orchestration; a language repository owns its translation
overlays and builds exactly one locale.

These rules are not preferences. A change that breaks one of them is wrong even
if it makes a run green.

| # | Non-negotiable | What it means in practice | Where it is enforced |
| --- | --- | --- | --- |
| N1 | **The hub is the single source of truth** | Locale list and addresses live only in `locales.json`; LLM configuration lives only in the hub; the shared toolchain lives only in `templates/locale-repo/`; the content contract lives only in `tools/content/sync-contract.mjs`. Never create a second copy in a workflow, script or document. | `tools/content/locales.js`, `tools/content/sync-contract.mjs`, `npm run locales:check`, `npm run check:tools-template` |
| N2 | **Fix the generator, never the generated content** | `docs/`, `versioned_docs/`, `hardware/`, `blog/`, `changelog/`, `sidebars*.ts`, `versioned_sidebars/`, `i18n/**` are outputs. A locale overlay is a product: a hand edit is lost on the next rebuild or publish. A reviewed wording edit may be a deliberate content decision, but it is never the fix for a pipeline defect. Put the fix in `tools/sync/**`, `templates/locale-repo/**`, `config/**` or the workflow. | `README.md` "What to edit, and what not to edit"; `git checkout --` restores are a drill, not a fix |
| N3 | **Runtime state is changed by the pipeline, not by hand** | `state/chain.json`, `work/translate/*.json` and the ledgers are written by `pages.yml` and the translate pipeline. To unhalt, change the LLM configuration (auto-unhalt) or dispatch with `force=true`. Do not hand-edit state to manufacture a green run. | `templates/locale-repo/.github/workflows/pages.yml` (`Chain preflight`, `Record chain state`) |
| N4 | **Fail-closed gates are never weakened** | Fix the cause, not the threshold. If a gate is wrong, change it with evidence and a test, in a reviewed commit. Never `continue-on-error`, never a lowered number, never a hand-edited artifact to make it pass. | `check:tools-template`, `verify:cold-start`, `verify:deploy`, `translate:verify`, `release-gate.mjs`, `lock:check`, `locales:check` |
| N5 | **No force-push, ever** | Progress commits rebase onto `origin/<branch>` and retry a normal push at most three times; a rejection is an error for a human. Rollback is `git revert` or a checkpoint restore, never a rewritten remote branch. | `templates/locale-repo/.github/workflows/pages.yml` (commit steps); `guides/REBUILD.md` "Do not" |
| N6 | **Checkpoint before a risky refactor** | Push a tag and (for large changes) an offline bundle before a multi-repository refactor. Example: tag `checkpoint/2026-12-12-pre-p0` on the hub and zh-Hans, with bundles and restore instructions in `../archive/checkpoints/README.md`. | `archive/checkpoints/README.md`; `git tag -l` |
| N7 | **Every change is validated, propagated and observed** | A fix is not done when it is committed. It is done when the gate proves it, the change reached every affected locale, and the next 1–3 batches show the intended effect (pending trend, block errors, release gate, deploy, live site). | Sections 3 and 5 below |
| N8 | **One logical change per commit** | Conventional subject (`fix(translate): …`, `ci(locale): …`, `docs(guides): …`), the reason in the body when it is not obvious, and the gate name when one is involved. Do not mix a locale content change with a hub tool change. | Repository history |
| N9 | **Never print a credential** | Tokens (`CROSS_REPO_TOKEN`, `LLM_API_KEY`) are passed only through secrets and redacted in logs. Documentation names them, never their values. | Workflow redaction; `publish.mjs`; `guides/ARCHITECTURE-MULTISITE.md` §7 |

Two consequences worth spelling out:

- **A green run is not a finished translation.** `npm run build` exiting 0 only
  proves Docusaurus rendered the current tree. Release is the release gate:
  `pending == 0` **and** `translate:verify == 0` **and** `verify:deploy == 0`
  **and** every extra content gate `== 0` **and** the checkpoint is terminal.
  An unknown input is a failure, not a pass.
- **A batch that translated blocks but did not reduce `pending` is
  `no_progress`, not `pass`.** `state/chain.json` records that outcome and backs
  off instead of pretending the chain converged.

---

## 2. Architecture map

### 2.1 Repositories and ownership

| Component | Repository / location | Owns |
| --- | --- | --- |
| **Hub** | `newwlfz/mikrotik_manual_i18n` (this checkout) | English source roots, `data/`, navigation/version manifests, `static/` assets, `locales.json`, the shared `docusaurus.config.ts`, the publisher, the heartbeat, the locale bootstrap/release/code/config sync, the shared toolchain source (`templates/locale-repo/`) |
| **Language repository** | e.g. `newwlfz/mikrotik_manual_zh_hans`, `newwlfz/mikrotik_manual_zh_hant` | Its `i18n/<locale>/` overlays, its `config/`, `work/`, `tools/`, `src/`, its `pages.yml`; it builds and deploys exactly one locale |
| **GitHub Pages** | one project site per repository | The deployed site; the hub also hosts every language site's assets |
| **Fine-grained PAT** | `CROSS_REPO_TOKEN`, an Actions secret in the hub | Cross-repository push and dispatch; its value never appears in a file or log |

The hub builds English only. A language repository builds one locale
(`SITE_LOCALE=<tag>`) and never builds English pages. `static/` is published
only by the hub; language sites set `ASSET_ORIGIN` to the hub's site base
address.

```text
locales.json (single registry)
   │
   ├─► docusaurus.config.ts ──► i18n.locales / localeConfigs
   │                           (dropdown, hreflang, redirect, build meta)
   └─► tools/lib/site-config.mjs ─► siteUrl / baseUrl for build and assertions

hub content roots (docs/, versioned_docs/, hardware/, blog/, changelog/, data/,
                  sidebars*, versioned_sidebars/, versions.json)
   │  tools/content/publish.mjs  (+ locales.json)
   ▼
language repository ──► its pages.yml: translate → build → deploy
```

### 2.2 Hub workflows

Nine workflows live in `.github/workflows/`. Only `pages.yml` also writes to
language repositories (through the publisher); `evolution-audit.yml` only
reads them.

| Workflow | Trigger | Role | Writes |
| --- | --- | --- | --- |
| `sync.yml` | daily `0 3 * * *` UTC; manual `force` | ETag-probe the official site; run `sync --update` only on a miss; commit; dispatch `pages.yml` | `docs/`, `versioned_docs/`, `hardware/`, `blog/`, `changelog/`, `data/`, `static/`, sidebars; commit `sync: upstream update <date>` |
| `pages.yml` | push to `main` (ignores `state/**`); manual `publish_only` | Hub build + deploy + content publish + fan-out + heartbeat ensure | Pages artifact; locale content commits; `content-fanout` dispatches |
| `sync-locale-code.yml` | push touching `templates/locale-repo/**` or `tools/**`; manual `dry_run`/`locales`; `repository_dispatch: locale-code-sync`; backup cron | Render the template into each available locale repository and push the code | Locale commits `chore(code): sync from hub <sha> [skip ci]`; hub `state/locale-code.json` |
| `sync-llm-config.yml` | heartbeat `workflow_dispatch` (main path); manual `dry_run`; `repository_dispatch: llm-config-sync` (optional external hook, nothing sends it today); backup cron | Push hub LLM variables/secret and Pages settings to each available locale repository | Locale variables/secret/Pages; hub `state/llm-config.json` |
| `heartbeat.yml` | `workflow_dispatch` (hand-off chain); manual; backup cron `23 */6 * * *` (fires late and unpredictably) | The clock that does not depend on cron: 10 rounds × 30 min, a lease in `state/heartbeat.json`, dispatch locale `pages.yml` when its chain is due, ensure LLM sync, daily fidelity and daily upstream sync, then hand off to generation + 1 | `state/heartbeat.json`; dispatches |
| `bootstrap-locales.yml` | manual (`locales`, optional `repos`) | Generate the skeleton Release locally, render it offline per locale, push the first commit to an empty repository, register the locale, dispatch publish and the locale workflow | New locale repositories; `locales.json` |
| `fidelity.yml` | manual; backup cron | Sample 20 pages, compare structural metrics with the official site, commit the report | `state/fidelity.json` |
| `release-skeleton.yml` | manual `version`; tag `skeleton-v*` | Package `templates/locale-repo/` into a Release (tar.gz + manifest with per-file SHA-256) | GitHub Release |
| `evolution-audit.yml` | weekly `17 2 * * 1` UTC; manual `dry_run` | Audit policy data, locale ledgers and chain health; write the report; open/update one tracking issue when review is due (§4.6) | `state/evolution-report.json`; the `evolution` issue |

The heartbeat exists because GitHub `schedule` has been observed to fire late
or not at all in this repository for 30+ hours. Cron entries are kept as
backups; the hand-off chain is the primary clock.

### 2.3 Locale template workflows

`templates/locale-repo/.github/workflows/` is the authoritative source of the
locale workflows; `sync-locale-code.yml` renders it verbatim (only `{{TOKEN}}`
values change).

| Workflow | Trigger | Role |
| --- | --- | --- |
| `pages.yml` | push on content/config/i18n/tools paths; `schedule: 17 */2 * * *`; manual; `repository_dispatch: content-fanout` | `translate` (chain preflight → LLM preflight → one batch → commit progress → release gate → dispatch the next batch) → `build` (only when pending 0 / explicit `skip_translate` / allowed LLM error, then content-root assertions, `translate:verify`, build, `verify:deploy`, final release gate, artifact upload) → `deploy` |
| `kick.yml` | daily `23 19 * * *` UTC; manual | Dispatch `pages.yml` once a day if no run is active; never translates itself |

### 2.4 Tool trees

| Tree | Contents |
| --- | --- |
| `tools/sync/` | Upstream inventory, fetch, render, materialize, version cut/install, sidebar and metadata generation, asset addressing, pruning |
| `tools/verify/` | Link, asset, structure, locale and contract assertions (`tools-template.mjs`, `cold-start.mjs`, `dead-asset-refs.mjs`, `fanout-check`'s partner scripts under `tools/content/`, …) |
| `tools/translate/` | In the hub: the shared Markdown libraries its sync/verify/build tools import. The **whole translation command surface** is in `templates/locale-repo/tools/translate/` (planning, apply, derive, harvest, batch, verify, selftest). |
| `tools/ci/` | `release-gate.mjs`, `ensure-pages.mjs`, heartbeat target tests |
| `tools/content/` | Hub-only: `locale:add`, `locales:check`, `content:publish`, `fanout-check`, `sync-tools`, template rendering/sync |
| `tools/lib/` | Shared site config and dead-asset helpers |
| `tools/build/`, `tools/cli/`, `tools/pipeline/` | Build wrapper, CLI model, and the `sync` / `build` / `verify` / `report` entry points |

The template is the authoritative copy of the shared toolchain. The hub keeps a
subset because it publishes English only. `npm run check:tools-template`
compares the two trees and fails on any difference not listed with a reason in
`tools/verify/tools-template.mjs`.

### 2.5 What reaches a language repository

| Channel | Contents | Mechanism |
| --- | --- | --- |
| **Content** | `docs/`, `hub-docs/`, `versioned_docs/`, `hardware/`, `blog/`, `changelog/`, `data/`, `sidebars.ts`, `sidebars-hardware.ts`, `versioned_sidebars/`, `versions.json`, plus `locales.json` (11 roots + registry) | `tools/content/publish.mjs`, called by `pages.yml` `publish-content` |
| **Code** | `tools/**`, `pages.yml`, `kick.yml`, `config/locale-profiles/`, `config/locales/aliases.yml`, `config/translation-patches/`, ten shared config files (`cli-labels`, `code-fence-languages`, `compliance-headings`, `english-only-blocks`, `dead-asset-refs`, `force-translate`, `known-translations`, `policy-blocks`, `technical-headings`, `translation.yml`), `src/components/`, `src/theme/`, `src/lib/`, `src/clientModules/`, `docusaurus.config.ts`, `tsconfig.json`, and a merged `package.json` | `tools/content/sync-locale-code.mjs` (whitelist in `tools/content/render-locale-tree.mjs`) |
| **Never** | `i18n/`, `state/`, `docs/` as code, `config/glossary/`, `locales.json`, `README.md`, `TRANSLATION.md`, `sidebars*.ts`, `versions.json`, `src/pages/`, `src/css/`, `src/remark/`, `src/prism/`, `work/` | `EXCLUDE_RULES` in `render-locale-tree.mjs` |

`guides/` is **hub-only**: it is neither a content root nor in the code
whitelist. The only route into a language repository is `hub-docs/`, a snapshot
of the root `README.md` plus `guides/*.md` produced by
`node tools/content/sync-hub-docs.mjs` (denylist: locale-specific guides such as
`ZH_HANT_RUNBOOK.md`). If a guide should stay hub-only, do not run that script
after adding it; if it should be translated, run it deliberately and let the
next publish carry `hub-docs/`.

### 2.6 State files and ledgers

Every file below is a fact source for triage. "Committed" means the next CI run
inherits it; an uncommitted ledger restarts empty in every job.

| File | Repository | Committed | Written by | Read by | Meaning |
| --- | --- | --- | --- | --- | --- |
| `state/heartbeat.json` | hub | yes | `heartbeat.yml` | heartbeat, `ensure-heartbeat` | Lease (`owner`, `owner_generation`, `lease_until`), `generation`, `rounds`, `dispatches`, `last_llm_sync` (last **successful** sync, taken from `state/llm-config.json` `updated_at`), `last_llm_dispatch` (last attempt, throttle only), `last_upstream_sync`, `last_round` |
| `state/llm-config.json` | hub | yes | `sync-llm-config.yml` | heartbeat | Config `fingerprint`, `updated_at`, per-repo `{variables, secret, pages}`, `last_failure` |
| `state/locale-code.json` | hub | yes | `sync-locale-code.yml` | heartbeat, maintainers | `hub_sha`, `updated_at`, per-repo `{changed, orphans, result}`, `last_failure` |
| `state/fidelity.json` | hub | yes | `fidelity.yml` | heartbeat, maintainers | `checked_at`, `sampled`, `differing`, per-page official/local metrics |
| `state/chain.json` | locale | yes (seeded from the template) | locale `pages.yml` (`Record chain state`) | chain preflight, heartbeat, humans | The chain state machine: see §3.2 |
| `state/translation-state.json` | locale | yes | translate `apply`/`derive` | `pending`, `translate:verify` | Per-page progress, source/overlay hashes, pending blocks |
| `state/llm-quota.json` | locale | yes (when a 429 was seen) | translate provider | `Record chain state` | Raw quota headers: `status`, `retry_after_ms`, `reset_epoch`, … |
| `state/readme-translate.json` | locale | yes | `translate:readme` | the README step | Source/translated SHA so the README is localized once |
| `work/translate/run.json` | locale | yes | translate batch | humans, next batch, CI summary | Last batch journal: stop reason, limit, counts, `block_errors`, headings, script warnings, refresh summary, pending, tokens, error |
| `work/translate/checkpoint.json` | locale | yes | translate batch | `tools/verify/checkpoint.mjs`, release gate | Explicit checkpoint: `stopped`, `limit`, deadline/headroom, cursor, counts, `previous_run` |
| `work/translate/keep-english.json` | locale | yes | translate batch | planner, verify | Identity locks: blocks/titles/labels the model returned unchanged and that carry no translatable prose. A lock changes planning for every page containing it. |
| `work/translate/intentional-english.json` | locale | yes | translate batch | `verify` | Audit ledger of policy skips: `{file, hash, rule, first_seen, updated}`. A missing rule id or a malformed entry fails `verify`. |
| `work/translate/quarantine.json` | locale | yes | translate batch | planner | Blocks failing across batches, keyed by page + block hash, with the LLM/toolchain fingerprint. Quarantined blocks stay English **and pending**. |
| `work/translate/comment-memory.json` | locale | yes | translate comments | apply/derive | Translated line-leading code comments, keyed by language + comment text |
| `work/translate/model-memory.json` + `shards/` | locale | baseline yes; new entries only as shards | translate batch, harvest | apply/derive/tm | Model translations. The baseline is not rewritten per batch; new or changed keys go to append-only shard files. |
| `work/translate/translation-memory.json` | locale | yes (baseline) | `import-legacy` (historical) | apply/derive/tm | Reviewed legacy memory; cannot be rebuilt (its corpus is gone) |

`templates/locale-repo/work/translate/README.md` is the authoritative policy for
which of these are committed, which are derivable, and why the two large memories
are baselines while shards carry new work.

---

## 3. Triage playbook

The goal of triage is not "make the run green". It is: **name the layer that is
wrong, prove it, fix it there, and verify that the fix changed the number it was
supposed to change.**

### 3.1 First ten minutes

Work in this order. Each step narrows the next.

```bash
# 0. Get a locale checkout (or read the public files without one).
cd ../mikrotik_manual_zh_hans            # a sibling checkout in the full workspace
git fetch origin && git log --oneline -10 origin/main

# 1. Is the chain running, waiting, or halted?
cat state/chain.json
#    Without a checkout:
#    curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_zh_hans/main/state/chain.json

# 2. What did the last batch do?
cat work/translate/run.json
cat work/translate/checkpoint.json
node tools/verify/checkpoint.mjs

# 3. Is there still translation debt, and of which kind?
npm run translate:pending -- --json --pages
npm run translate:verify

# 4. What does the release gate say, and why?
node tools/ci/release-gate.mjs --json | tee /tmp/release-gate.json

# 5. Is anything scheduling or propagating?
curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_zh_hans/main/state/chain.json
curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/heartbeat.json
curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/locale-code.json
curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/llm-config.json
```

Also read the latest run's job summary and log in Actions
(*Translate, build and deploy*): the workflow writes the batch table, intentional
skips, chain state and gate conclusion there before the raw log scrolls away.

### 3.2 Reading `state/chain.json`

| Field | Interpretation |
| --- | --- |
| `pending` | Authoritative units left, from the same `pending --json` plan the release gate reads. `null` means unknown, not zero. |
| `halted` | `true` means the chain is intentionally stopped after a content-class failure or fatal auth. Heartbeat will **not** dispatch it. Unhalt by changing `LLM_MODEL`/`LLM_BASE_URL` (auto-unhalt) or a manual `force=true` dispatch. |
| `next_attempt` | Epoch ms before which no new run is due. 429 backoff comes from quota headers; no-progress backoff is 10 min, then 30 min doubling to 6 h; content/auth halt is 6 h. |
| `last_outcome` | `pass`, `no_progress`, `rate_limited`, `retryable`, `halted`, `cancelled`, `incomplete`. `cancelled` and `incomplete` are deliberately **not** content failures. |
| `consecutive_429` | Consecutive rate-limited batches. A 429 increments it; a passing batch resets it. Other outcomes can leave the stored value in place, so read it with `last_outcome`. |
| `consecutive_stalls` | Consecutive batches where pending did not drop. Three or more turns a 429 into a halt. |
| `llm_error` | HTTP status of the LLM failure (`401/402/403/429`), or `null`. |
| `preflight_failure` / `preflight_retryable` | `timeout`, `network`, `server_error`, `config_error`, or empty; `true` only for the allow-listed retryable classes. |
| `quota` | The last quota observation (`status`, `retry_after_ms`, `reset_epoch`) copied out of the ephemeral header file. |
| `llm_config` | `{model, base_url, timeout_ms}` used by the failing/current run; the auto-unhalt compares it with the live configuration. |
| `history` | Last 20 outcomes with pending at the time. Use it for the trend, not just the last value. |

### 3.3 Reading the batch journal and checkpoint

`run.json` (committed) and `checkpoint.json` (committed) answer different
questions:

- `run.json`: **why did it stop?** `stopped` is `budget`, `done` or `error`;
  `limit` names the cap (`budget-minutes`, `max-blocks`, `signal`); `translated`
  = `llm_translated + tm_reused`; `block_errors` names up to 100 blocks with a
  `reason` and an 80-character sample; `heading_untranslated` names headings that
  stayed English; `script_warnings` names writing-system misses;
  `refresh` says what the pre-batch refresh rebuilt or preserved;
  `intentional_english` gives per-rule counts and the busiest files;
  `error.status` is the HTTP status when the provider answered.
- `checkpoint.json`: **is the record internally consistent?** `stopped`/`limit`,
  `deadline - elapsed >= 0` (headroom), the existence of `run.json`, the
  translation state and shards, non-decreasing TM entries, and
  `llm_translated + tm_reused == translated` in both records.
  `node tools/verify/checkpoint.mjs` asserts all of it and SKIPs only when no
  checkpoint exists yet.

`block_errors[].reason` is the classifier's verdict, not a diagnosis:
`echo` means the model returned the English unchanged, `model-kept-english-after-retry`
means two attempts and an assessment refusal, `not_translated` is the generic
assessment failure, and table reasons are prefixed `table-rows-untranslated:`.
A repeated reason on one page is a data/logic question; the same reason on many
unrelated pages is usually a prompt or model question.

### 3.4 Verify debt and the Release gate JSON

`npm run translate:verify` prints one line per section and then the totals.
Among others, the totals line carries `untranslatedBlocks`,
`untranslatedHeadings`, `descriptionEnglish`, `frontMatterEnglish`,
`overlayInflation` and `anchorMismatch`; a following line carries
`intentionalEnglish`, the per-rule counts, `ledger`, `ledgerErrors` and
`unidentified`; separate lines report `mdxErrors`, the fence count, and the
untranslated/fenced admonitions.

`release-gate.mjs --json` wraps the same facts in one decision document:

| Key | Meaning |
| --- | --- |
| `release` | `pass` or `fail`. In `--pre-build-check` mode a pass is only a preflight pass. |
| `mode` | `pre-build` or `full`. |
| `decision` | Per-check booleans: `pending_zero`, `translate_verify_zero`, `verify_deploy_zero`, `deploy_gate` (`measured` or `skipped-pending-build`), `checkpoint_terminal`, `content_gates_zero`. |
| `inputs` | The values and where each came from (override, `pending.json`, checkpoint JSON, assertion). |
| `debt` | Exact outstanding numbers (`untranslatedBlocks`, `untranslatedHeadings`, `untranslatedAdmonitions`, `descriptionEnglish`, `overlayInflation`, `anchorMismatch`, `mdxErrors`, `structural`). |
| `gates` | Every named gate with exit code and source. |
| `reasons` | Human-readable causes of `release=fail`. **This is the actionable list.** |
| `warnings` / `notes` / `diagnostics` | Non-fatal context; read them before concluding "only pending is left". |

Unknown is failure: an omitted `--verify-deploy-exit` is not treated as 0. In
pre-build mode `verify:deploy` is recorded as skipped/unknown and re-measured
after the build by the final gate.

### 3.5 Classification buckets

Classify before fixing. The same symptom can belong to different layers.

| Bucket | Typical symptoms | Evidence to confirm | Where the fix goes |
| --- | --- | --- | --- |
| **A. Policy / notation data gap** | A handful of blocks stay English; `block_errors` repeats `echo` on notation, tables or headings; `intentionalEnglish` grows under one rule; a legitimate English block is counted as debt | The block is notation, a proper name, a legal notice or a data heading; `technical-headings` / `english-only-blocks` / `policy-blocks` has no matching entry | `templates/locale-repo/config/*.yml` (data + reason) with a test; if the shape repeats, a generic matcher in `tools/translate/lib/units.mjs` / `blocks.mjs` |
| **B. False positive in a classifier or validator** | `verify` reports `fenceDiff` / `commentDiff` / `imageDiff` / `anchorMismatch` on output that is actually faithful; `overlayInflation`; a block is counted English though it is translated; `unidentified` ledger entries | Reproduce on one page with `--dry-run`; inspect the exact diff; the model output is correct and the check is wrong | `templates/locale-repo/tools/translate/lib/*` + a regression case in `selftest.mjs` or a `*.test.mjs` |
| **C. Genuine model / prompt failure** | Many unrelated pages share a failure; the model answers with English, refuses, returns the wrong script, or keeps failing assessment; `script_warning`; 429/401/402/403 | `run.json` reasons + samples; `quarantine.json` reasons; check the model and endpoint in `chain.json.llm_config` | Prompt / locale profile / glossary / provider configuration; quarantine is the safety net, not the fix |
| **D. Real content debt** | `untranslatedBlocks` is large across many pages; pending is large but falling; overlays are missing; tables stay English | Pending trend over several batches; `page_list` in `pending.json` | Let batches run; raise nothing but the batch budget if justified; fix pages that fail structurally |
| **E. Infrastructure / CI** | `halted` with `preflight_failure=timeout|network|server_error`; chain `not_due`; no heartbeat run; `locale-code.json` stale; publish/rebase/push failure; site 404; LLM config stale | Workflow logs, `state/heartbeat.json`, `state/llm-config.json`, `state/locale-code.json`, Actions run list | Workflow, state machine, token/permission or Pages setup. Never "fix" it by lowering a content gate. |

401/402/403 and 429 are **C** (provider/auth/quota), not **D**: the overlays are
fine; nothing was translated. A 410 or 400/404 on the model endpoint is
`config_error` (retryable): the model name is wrong or the model is gone, so fix
the configuration instead of halting forever.

### 3.6 The fix ladder and the generalization rule

Start at the top and go down only when the higher rung cannot hold the fix:

1. **Generic logic** in the classifier, planner, validator or repair pass, with a
   fixture. This is the only rung that protects the next page, version and
   locale.
2. **Data entry with a rationale** in the template config (heading policy,
   English-only prefix/matcher, policy block, dead-asset entry with `until`,
   glossary, locale profile). Use it when the exception is genuinely about that
   exact content, not about its shape.
3. **Temporary force list** (`force-translate.yml`) when a block is prose but
   the heuristic insists it is notation. Every entry needs a comment saying why
   it is temporary and what removes it.
4. **Runtime operation** (dispatch with `force=true`, wait for the quota window,
   unhalt by changing the configuration, restore a checkpoint) only when the
   state is wrong and the operation is reproducible and reversible. It never
   substitutes for a fix.

**Decision rule for generalizing:**

- the same *shape* (normalised English pattern, table identity, heading class)
  appears **three or more times**, or appears in **two or more locales** →
  extract a generic matcher/rule, add a fixture, and only then remove the data
  entries;
- a one-page, one-block exception that cannot be expressed structurally → data
  entry, with a reason;
- a legal or multilingual notice that must keep its original wording → a
  `policy-blocks.yml` entry requiring both target script *and* source
  preservation, not an English-only prefix;
- a product/model/command name → glossary or `policy-words`, not an English-only
  prefix for a whole sentence;
- a heading that is data → `technical-headings.yml`; an ordinary structural
  heading → `must_translate`, never an exemption;
- when in doubt, prefer the generic rule plus a test: a wrong data entry hides
  future debt, while a wrong matcher fails a fixture immediately.

### 3.7 Reproduce

Reproduce on one page or one block before changing anything.

```bash
# In a locale checkout: plan only, one section, one page at a time.
npm run translate -- --dry-run --section=hardware --limit=1
npm run translate -- --dry-run --kinds=blocks --limit=1
npm run translate:pending -- --json --pages | head

# Offline regression cases (mock provider; no API key, no network).
npm run translate:selftest

# A single library test, when the bug is in a library.
node --test templates/locale-repo/tools/translate/lib/<name>.test.mjs
```

The best fixture is the smallest English block that still triggers the wrong
verdict, plus its expected verdict. Put it in `selftest.mjs` when it is a
pipeline rule, in a `*.test.mjs` when it is a pure function, and in
`tools/ci/*.test.mjs` when it is chain/gate logic.

Never reproduce by editing the committed overlay: the edit is lost and the
reproduction is not trustworthy.

### 3.8 Validate

Run the whole relevant gate set, not only the new test.

| Where | Commands |
| --- | --- |
| Locale toolchain | `npm run translate:selftest`, `npm run translate:verify`, `node tools/verify/checkpoint.mjs`, `npm run verify`, `node tools/ci/release-gate.mjs --json` |
| Hub toolchain | `npm run check:tools-template`, `npm run verify:cold-start`, `npm run verify`, `node tools/ci/release-gate.mjs --json` |
| Targeted tests | `npm run test:dead-asset-refs`, `test:asset-origin`, `test:ensure-pages`, `test:heartbeat`, `test:locale`, `test:redirect`, `test:remark-root-refs`, `test:sync-assets`, `test:sync-orphans` |

Record the before/after numbers in the commit body or PR: pending, the relevant
`block_errors` reason count, intentional rule counts, quarantine entries, release
`reasons`. A fix that does not move the number it targets is not validated.

`npm run verify` in the hub includes `fanout-check`, which fails locally when a
locale site's `build/index.html` has not caught up with the registry. That is
fail-closed by design; fix it by dispatching a rebuild, not by changing the
assertion.

### 3.9 Land

- Put the change in the **template first** when it belongs to the shared
  toolchain, then mirror it into the hub subset if the hub imports it. Run
  `npm run check:tools-template`; a new difference needs a whitelist entry with
  a real reason, or it must not exist.
- Keep data, code and test in the same commit. A rule without a test is a
  comment; a test without a rule is a mystery.
- Use a conventional subject and say which gate proves it.
- Never commit `build/`, `.work/`, logs, or a state file that the pipeline owns
  (the only committed state is the pipeline's own small state, written by the
  pipeline).

### 3.10 Propagate

| Kind of change | Path to the locales | How to verify |
| --- | --- | --- |
| Shared toolchain, workflow, shared config | `sync-locale-code.yml` (automatic on push to `templates/locale-repo/**` or `tools/**`, or manual `dry_run` first) | `state/locale-code.json`: `hub_sha` is your commit, each repo has `changed > 0` and `result: pushed`; `git -C <locale> log -1` shows `chore(code): sync from hub <sha> [skip ci]`; `node tools/verify/tools-drift.mjs --repo <locale>` reports no drift |
| Content roots, `locales.json` | `publish-content` in the hub `pages.yml`, or `npm run content:publish -- --only=<tag>` | `content: sync from hub <sha>` commit in the locale repository; `node tools/content/fanout-check.mjs --check` after the rebuild |
| LLM variables/secret/Pages | `sync-llm-config.yml` | `state/llm-config.json` fingerprint and per-repo results |
| A new locale or an `available` flip | `bootstrap-locales.yml` or the reviewed registry change, then publish and fan-out dispatch | `locales.json` in every repository agrees on key fields; the build meta matches; `fanout-check` passes |

Code-sync commits carry `[skip ci]`: they do **not** start a translation round
themselves. The next heartbeat/cron/kick dispatch picks up the new code. Content
pushes do start a round because their commit does not carry `[skip ci]` and the
locale `pages.yml` lists the content paths.

### 3.11 Observe

Watch the next **1–3 batches**, not the next ten minutes:

- `state/chain.json`: `pending` must fall (or the reason it does not must be
  known), `consecutive_stalls` must reset, `halted` must stay false;
- `run.json`: the targeted `block_errors` reason disappears; `intentional_english`
  counts move to the expected rule; `script_warnings` empty;
- `quarantine.json`: the targeted entries clear after a toolchain fix (the
  fingerprint includes `QUARANTINE_TOOLCHAIN`, so bump it when acceptance rules
  change);
- `release-gate.json`: `release=pass` only after pending 0 and all gates 0;
- the locale `pages.yml` build and deploy jobs are green;
- the live site answers 200 and shows the new content.

A 429 during observation is expected backoff, not a regression: wait for the
quota window. A `no_progress` with an unchanged pending is a regression signal.

### 3.12 Roll back

| Scope | Action |
| --- | --- |
| One bad commit | `git revert <sha>` in the hub, push, let the propagation workflows resend the corrected code |
| One bad data entry | Remove the entry (and its test if it is now generic), run the gates, propagate |
| One bad translation batch | Revert the locale `translate: batch ... [skip ci]` commit and push normally; the next batch rebuilds from the reverted state |
| One bad published content sync | Revert the `content: sync from hub <sha>` commit in the locale repository, or fix the hub and re-run `publish_only`; never force-push |
| Large refactor | Restore the checkpoint tag or bundle (`archive/checkpoints/README.md` has the exact clone/push commands), then re-apply the good part |
| Corrupt chain state | Dispatch with `force=true` (or change the LLM configuration to unhalt). Do not hand-edit the file to fake a pass. |

---

## 4. Policy-data governance

### 4.1 Why data is part of the architecture

Some decisions cannot be expressed structurally: a console transcript that must
stay byte-identical, a legal notice that must stay bilingual, a dead upstream
PDF, a heading that is really a product name. Those live in reviewable YAML, not
in a regex buried in code. Data is cheap to review and expensive to get wrong:
an over-broad prefix silently hides debt, and a missing entry burns batches on
the same block forever.

The rule is always the same: **a data entry needs a reason, a scope and a
review trigger.** The template copy is authoritative; edit it there and let
`sync-locale-code.yml` deliver it.

### 4.2 Policy data inventory

All paths below are relative to `templates/locale-repo/` unless marked hub-only.

| File | Purpose | Entry rules | Review trigger |
| --- | --- | --- | --- |
| `config/technical-headings.yml` | Heading policy for `untranslatedHeadings`: `keep_exact`, `acronym_patterns`, `model_prefixes`, `model_patterns`, `version_patterns`, `must_translate` | Exact heading, exactly as it appears. Data headings only: proper nouns, protocols, models, versions. Add ordinary structural words to `must_translate`, never to `keep_exact`. | A heading is exempted for a word that is not a name; a translated page shows an English structural heading |
| `config/english-only-blocks.yml` | Blocks that stay English on purpose: literal `prefixes`, `re:` regexes, named `{matcher: ...}` shapes, `policy-words` | Only when translating would make the page *less* faithful: console transcripts, command output, pictogram alt text, official multilingual notices, notation lists/tables. Sentence-specific, not a broad prefix. Prefer a matcher over a new regex, and a `policy-words` entry over widening a matcher's regex. | The same prefix hides real prose; a new vendor/model name; a regex grows beyond its stated shape |
| `config/force-translate.yml` | Exact blocks the notation heuristic wrongly skips but that are really prose | Exact `normalize()`d English text. **Temporary by definition.** Comment why, and remove it when the heuristic is fixed or upstream changes the line. | Every review; upstream wording change makes it a silent no-op |
| `config/policy-blocks.yml` | Intentionally bilingual legal notices, matched by `id`/`match`/`require`/`reason` | Keep phrases specific to that notice. `require.targetScript` and `require.preservesSource` are the point: a full translation or an untouched original both fail. | A policy id's count jumps; a notice is matched by an ordinary one-language sentence |
| `config/dead-asset-refs.yml` | Root-absolute static references known to be dead | `ref`, `reason`, `until` (inclusive ISO date). One entry suppresses exactly one reference. Remove as soon as the file is recovered or the reference is rewritten. | An entry expires (the gate fails); upstream recovers the file; a new dead reference appears |
| `config/known-translations.yml` | Reviewed forced replacements applied at the end of the chain | Top-level key = locale, then `paths` (optional), `from` (byte-exact English), `to`, `note`. Only for blocks TM and the model cannot do. | More than a couple of rules per page; a rule stops matching after an upstream change |
| `config/translation-exclusions.yml` | Whole-page exclusions (for example official multilingual Quick Guides) | `id`, `section`, `source_prefixes` or `overlay_segment_prefixes`, `preserved_labels` with an `expected` per locale, `reason`. This is a whole-page rule, not a block rule. | A page is excluded but still shows English chrome; a preserved label's expected wording is missing |
| `config/translation-rules.yml` | The rule ledger: `id`, `layer` (`prompt`/`pipeline`/`patch`), `statement`, `enforced_by` | Add the rule **before** the code. If it cannot be enforced, say where it is worded and why. | A new fix has no rule id; a rule's `enforced_by` no longer exists |
| `config/compliance-headings.yml` | Certification-mark section headings on hardware pages | Regex, one wording per line, every locale spelling that appears (English, zh-Hant, zh-Hans, Russian…). | A badge renders at the wrong size on a translated page |
| `config/locale-profiles/<tag>.md` | The model's localization brief: `script`, `register`, `punctuation`, `keep-verbatim`, `preferred terms`, `examples` | One file per locale. `script` and preferred terms are required; every reviewed error class should add a bad/good pair. Bootstrap is fail-closed without the profile. | A script warning repeats; a term is translated inconsistently |
| `config/locales/aliases.yml` | Browser variant → canonical locale, fallback order | The only copy of the variant table. A canonical entry must have a profile. | A browser tag redirects wrongly |
| `config/locales/catalog.yml` (hub-only) | Planned locale metadata for bootstrap (repo, slug, label, siteTitle, tagline) | Only canonical tags. `locales.json` wins once a locale is registered. | Bootstrapping a new locale |
| `config/translation-patches/<locale>/...` | Page-level exceptions re-applied after every rebuild | One page, one phrase; `from` must match the overlay byte for byte. Not for more than a couple of pages. | A third patch on the same class of page → it is a missing rule |
| `config/glossary/<locale>.yml` | Terms that never translate | Per locale; self-mappings are also policy words. | A product term is translated or a common word is frozen |
| `config/translation.yml` | Policy knobs: glossary, batch, preserve, front matter, provenance, `page_max_ms: 240000`, `quarantine: {after_failures: 3, cooldown_hours: 6}` | Change a knob only with a measurement; document the reason next to it. | A batch behaves differently from the documented budget/cap/quarantine |
| `config/mirror.yml`, `config/upstream.yml` (hub-only) | Upstream source sections, sync switches, paths | Version lists are **not** here: `data/manifests/current-version.json` and `versions.json` own versions. | A new upstream section or version |

Related non-YAML data: `config/glossary/`, `config/translation-patches/`, the
locale profile set, and `data/manifests/` (generated, not hand-edited).

### 4.3 The three ledgers

They look similar and mean different things. Do not merge them.

| Ledger | Question it answers | Written when | What a reader should do |
| --- | --- | --- | --- |
| `keep-english.json` | Which units did the **model** return unchanged, and are they notation? | A block/title/label is answered identically and carries no translatable prose | If an entry contains prose, it is a wrong lock: `force-translate.yml` overrides a block lock; fix the classification instead of adding more force entries |
| `intentional-english.json` | Why did the **planner** skip a block without asking the model? | A policy (heading exemption, TM identity, policy block) skipped it | Every entry needs a `rule`. `unidentified > 0` or a ledger error fails `verify`. Review rule counts, not just the total. |
| `quarantine.json` | Which blocks keep **failing**, and under which model/toolchain? | After 3 failed batches, for 6 hours | It is a safety valve, not a completion: entries stay pending. After a fix, bump `QUARANTINE_TOOLCHAIN` or change the model fingerprint so they retry. |

### 4.4 Review triggers

Consolidate when any of these is true:

- the same shape appears **three or more times** in one locale, or once in
  **two or more locales**;
- a `force-translate.yml` entry survives two reviews, or upstream no longer
  matches it;
- an English-only prefix is matched by a block that a human would translate;
- a `dead-asset-refs.yml` entry is within 30 days of `until`, or the file is
  recovered;
- a heading exemption covers a structural word, or a `must_translate` heading is
  still English;
- a quarantine reason repeats after a toolchain fix (the fingerprint should have
  cleared it);
- an intentional rule count grows batch after batch without a matching change in
  the manual;
- a locale profile produces repeated `script_warning`s.

### 4.4.1 Consolidation ritual

Run it quarterly, before a new locale, and whenever a trigger fires. Work on a
branch and keep the steps in one reviewable commit series.

```bash
# 0. Fresh locale checkout and hub main.
cd ../mikrotik_manual_zh_hans && git fetch origin && git checkout main && git pull --ff-only
cd ../mikrotik_manual_i18n && git checkout main && git pull --ff-only

# 1. Audit the ledgers (counts by rule and by file).
node -e '
  const fs=require("fs");
  const d=JSON.parse(fs.readFileSync("work/translate/intentional-english.json","utf8"));
  const entries=Array.isArray(d)?d:d.entries||[];
  const byRule={}, byFile={};
  for (const e of entries){byRule[e.rule]=(byRule[e.rule]||0)+1; byFile[e.file]=(byFile[e.file]||0)+1;}
  console.log("entries",entries.length);
  console.log("by rule",Object.entries(byRule).sort((a,b)=>b[1]-a[1]));
  console.log("top files",Object.entries(byFile).sort((a,b)=>b[1]-a[1]).slice(0,20));
'

# 2. List the data entries that govern a locale.
cd ../mikrotik_manual_i18n
grep -c '^  - ' templates/locale-repo/config/english-only-blocks.yml
grep -c '^  - ' templates/locale-repo/config/force-translate.yml
grep -c '^  - ' templates/locale-repo/config/technical-headings.yml
grep -c '^- ref:' templates/locale-repo/config/dead-asset-refs.yml

# 3. Read the last batch failures next to the ledgers.
cd ../mikrotik_manual_zh_hans
node -e '
  const r=JSON.parse(require("fs").readFileSync("work/translate/run.json","utf8"));
  const byReason={};
  for (const e of r.block_errors||[]) byReason[e.reason]=(byReason[e.reason]||0)+1;
  console.log(byReason, "heading", (r.heading_untranslated||[]).length, "script", (r.script_warnings||[]).length);
'

# 4. Promote a repeated shape: write the generic matcher and its fixture first.
cd ../mikrotik_manual_zh_hans
npm run translate:selftest         # the hub has no translate chain
cd ../mikrotik_manual_i18n
node tools/verify/tools-template.mjs

# 5. Remove the obsolete data entries and their comments.
# 6. Re-run the gates, then propagate and observe (sections 3.8-3.11).
```

The output of step 1 and step 3 is the evidence for step 4: promote only shapes
that the ledgers show repeating. After a promotion, delete the now-redundant
data entries in the same commit series so the data stays a short exception list.

### 4.5 Keeping data visible

- One entry per line, with a comment above it that states *why* and *when it
  goes away*.
- Every allowlist has a scope or an expiry (`until`, exact prefix, exact page).
- No silent skips: a policy must be able to name its rule id; the ledger fails
  closed otherwise.
- No broad regex to avoid listing three exact strings; the regex is the debt
  hider.
- No second copy of a policy: the template is authoritative, the hub subset is
  only what its own tools import, and a locale repository's copy is delivered by
  `sync-locale-code.yml`.
- The ledger is audit, not policy: thresholds come from the caller
  (`config/translation.yml` or environment variables), never from the ledger.

### 4.6 How you know it's time (the evolution audit)

The review triggers above are now checked automatically, so "when is a new
session needed?" is visible without reading every ledger by hand:

- **Workflow**: `.github/workflows/evolution-audit.yml`, weekly
  (`17 2 * * 1` UTC) and `workflow_dispatch`. It reads the hub policy data and
  each locale repository's committed state through the GitHub API, never writes
  to a locale.
- **Report**: `state/evolution-report.json`, committed by the workflow
  (`[skip ci]`; `pages.yml` ignores `state/**`, so no site rebuild). It carries
  per-locale chain/run/ledger facts, policy entry counts, growth since the
  previous report and the trigger list with evidence.
- **Notification**: one GitHub Issue with label `evolution` and title
  `[evolution-audit] review needed`. The workflow creates it, comments fresh
  evidence on it, or comments "audit clean" and closes it. No issue means no
  review is due.
- **Tool**: `tools/ci/evolution-audit.mjs` (audit and report) and
  `tools/ci/evolution-issue.mjs` (issue only). Thresholds are the documented
  `THRESHOLDS` constant in the audit, not a second gate.

| Trigger id | Severity | Fires when |
| --- | --- | --- |
| `chain-halted` | critical | `state/chain.json` has `halted: true` |
| `chain-stalls` | high | `consecutive_stalls >= 3` (the chain itself halts a 429 at 3) |
| `no-progress-stuck` | high | `last_outcome=no_progress` and `pending` did not move since the previous report |
| `quarantine-review` | high | quarantine has `>= 5` active entries, or any entry has `failures >= 2` |
| `intentional-ledger` | high | an `unidentified` entry or a malformed ledger entry (`verify` already fails) |
| `locale-read-failure` | high | any non-404 API/network/JSON read failure (a missing `chain.json` counts) |
| `force-translate-review` | medium | `force-translate.yml` has any entry (it is temporary by definition) |
| `dead-asset-expiry` | high / medium | an allowlist entry is expired or invalid / expires within 14 days |
| `policy-growth` | medium | a policy file grows `> 20%` with `>= 5` new entries, or `>= 25` in one file |
| `policy-parse-error` | high | a policy YAML does not parse |
| `previous-report-invalid` | medium | the committed report cannot be read, so growth is blind |

Run it by hand when you want the current answer before the next Monday:

```bash
node tools/ci/evolution-audit.mjs --dry-run     # print the report, write nothing
node tools/ci/evolution-audit.mjs               # write state/evolution-report.json
node tools/ci/evolution-audit.mjs --summary     # Markdown summary of the last report
# or dispatch .github/workflows/evolution-audit.yml with dry_run=true
```

**When the issue appears**, a new session should: open the issue and the report
it links; refresh the live state (`§3.1`, `§6`) because the issue may be a week
old; match each trigger to a backlog item (or write one); classify it with the
buckets in `§3.5` and fix the layer, not the number; update
`EVOLUTION-BACKLOG.md` with what was learned; and close the issue only when the
trigger is resolved or deliberately accepted (the next audit will reopen the
conversation if it is not).

The audit detects and points; it does not decide. Genericization, a threshold
change or a policy entry still needs a session with judgment, and the issue is
the hand-off, not the fix.

---

## 5. Change management

### 5.1 Commit and pull-request conventions

- Conventional subject: `type(scope): imperative summary`; scope is the area
  (`translate`, `chain`, `heartbeat`, `ci`, `locale`, `sync`, `docs`, `config`).
- One logical change. A toolchain fix and its template copy can share a commit;
  a locale content change and a hub tool change cannot.
- The body states the symptom, the cause, the layer, and the before/after
  numbers or gate names. Example:
  `fix(translate): do not read command examples as English sentences` with the
  failing block shape and the selftest case.
- Generated content (`docs/`, overlays, `build/`) is never committed by hand.
  Pipeline state is committed only by the pipeline.
- No force-push. No `--no-verify` to skip a hook. No `git add -A` in a workflow
  step that is supposed to commit one state file.

### 5.2 Tests and gates

Hub (`package.json` is the source of truth for the list):

```bash
npm run check:tools-template     # node tools/verify/tools-template.mjs
npm run verify:cold-start        # node tools/verify/cold-start.mjs
npm run verify                  # all hub assertions (includes fanout-check)
npm run lock:check
npm run locales:check
npm run verify:deploy           # slim + asset/base-url/orphan/llms assertions
node tools/ci/release-gate.mjs --json
# targeted: test:dead-asset-refs, test:asset-origin, test:ensure-pages,
#           test:heartbeat, test:locale, test:redirect, test:remark-root-refs,
#           test:sync-assets, test:sync-orphans
```

Locale (in a locale checkout; the template's `package.json` lists them):

```bash
npm run translate:selftest
npm run translate:verify
node tools/verify/checkpoint.mjs
npm run verify
npm run verify:deploy
node tools/ci/release-gate.mjs --json
```

A change is validated when the targeted test and the full relevant gate set are
green, and when the number the change targets has moved. Attach the numbers to
the commit or PR.

### 5.3 Propagation verification

- Code: `state/locale-code.json` names your `hub_sha`; every affected repo shows
  `result: pushed`; the locale commit exists; `tools-drift.mjs` is clean.
- Content: the `content: sync from hub <sha>` commit exists in the locale
  repository and its `pages.yml` run started.
- Registry/structure: every repository's `locales.json` key fields agree, the
  build meta matches, and `fanout-check` passes after the rebuilds.
- LLM config: `state/llm-config.json` has the current fingerprint and no
  `last_failure`.

### 5.4 Observation

See §3.11. The shortest honest definition of "done": the next batches show the
targeted counter improving and the release gate stays truthful.

### 5.5 Rollback

See §3.12. The one-line rule: revert forward, never rewrite a remote branch.

### 5.6 Sync quirks worth remembering

- **`.gitignore` is not in the code whitelist.** A state file added to the
  pipeline after a repository was scaffolded may still be ignored there. The
  locale `pages.yml` therefore force-adds `work/translate/quarantine.json` and
  `work/translate/intentional-english.json`. When adding another committed state
  file, add it to the workflow's `git add` list (and to
  `work/translate/README.md`), not only to `.gitignore`.
- **`state/` is never synced.** Each repository owns its chain, quota, README and
  translation state; the template's `state/chain.json` is only the initial seed.
- **`i18n/`, `docs/`, `glossary/` and `locales.json` are never written by code
  sync.** Content comes from `publish.mjs`; overlays and glossaries belong to the
  locale.
- **`README.md` and `TRANSLATION.md` are excluded from code sync** because they
  are localized in place. The template's English `README.md` is the scaffold
  source; the locale's own README is a translation product.
- **`package.json` is merged, not overwritten**: dependencies and scripts only.
- **Code-sync commits carry `[skip ci]`**, so they do not start a round. The
  next chain dispatch uses the new code.
- **Pure content pushes trigger the locale workflow by push**; `content-fanout`
  dispatch is reserved for registry/structure changes. The hub `pages.yml`
  ignores pushes that only change `state/**`.
- **Heartbeat is the clock.** Cron is a backup; do not conclude "nothing is
  running" from an empty schedule.
- **Pages artifact upload must happen in the build job**: jobs do not share a
  workspace, and the deploy job only consumes the uploaded artifact.

---

## 6. Session handoff

A new session should do this before touching anything:

1. **Read** (in this order): this file, [`REBUILD.md`](REBUILD.md),
   [`EVOLUTION-BACKLOG.md`](EVOLUTION-BACKLOG.md), [`DECISIONS.md`](DECISIONS.md),
   then the file for the area you will touch (for example
   [`ARCHITECTURE-MULTISITE.md`](ARCHITECTURE-MULTISITE.md) for publish,
   [`ONBOARDING.md`](ONBOARDING.md) for a new locale,
   `templates/locale-repo/TRANSLATION.md` for the translation pipeline).
2. **Inspect the live state**, not the last conversation's memory:

   ```bash
   cd ../mikrotik_manual_zh_hans && git fetch origin
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_zh_hans/main/state/chain.json
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_zh_hans/main/work/translate/quarantine.json
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_zh_hans/main/work/translate/intentional-english.json
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/heartbeat.json
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/locale-code.json
   curl -s https://raw.githubusercontent.com/newwlfz/mikrotik_manual_i18n/main/state/llm-config.json
   curl -s -o /dev/null -w '%{http_code}\n' https://newwlfz.github.io/mikrotik_manual_zh_hans/
   ```

   With a locale checkout, prefer `npm run translate:pending -- --json --pages`,
   `npm run translate:verify` and `node tools/ci/release-gate.mjs --json`.
3. **Do not re-litigate recorded decisions.** Check `DECISIONS.md` and the
   decision log in §7 first. If you believe a decision is wrong, write the new
   evidence and propose a change; do not silently revert it.
4. **Keep the frontier visible.** Update §6.1 and the backlog when the frontier
   moves. A future session should be able to tell what was in progress and what
   was deliberately left.
5. **After the work**: run the gates, propagate, observe, and update
   `EVOLUTION-BACKLOG.md` (status, next step, evidence) and §7 if a decision was
   made. A session that leaves no trace forces the next one to rediscover
   everything.

### 6.1 Current frontier (as of 2026-12-21)

These are snapshots, not guarantees. Refresh them with the commands above.

| Fact | Value | Source |
| --- | --- | --- |
| Hub `main` | `60ecd03cf` (`fix(translate): a mixed table identity is not a notation echo`), 2026-12-21 04:01 +08, before this guide's commit | `git log -1` |
| Registered locales | `en`, `zh-Hans` (zh-Hant is not in `locales.json` yet) | `locales.json` |
| zh-Hans chain | `pending=9`, `halted=false`, `consecutive_stalls=5`, `last_outcome=no_progress`, `next_attempt=2026-12-21T02:44:05Z` | live `state/chain.json`, fetched 2026-12-21 ~10:40 +08 |
| zh-Hans quarantine | 21 entries; reasons `table-rows-untranslated:1` ×15, `echo` ×5, `not_translated` ×1 | live `quarantine.json`, 2026-12-21 ~11:10 +08 |
| zh-Hans intentional ledger | 1978 entries: `heading-exempt` 1945, `tm-identity` 23, `policy-satisfied` 10 | live `intentional-english.json` |
| Latest evolution audit | 4 triggers: `chain-stalls`, `quarantine-review`, `dead-asset-expiry` (8 entries expiring), `force-translate-review` (8 entries) | `node tools/ci/evolution-audit.mjs --dry-run`, 2026-12-21 ~11:12 +08 |
| Sites | hub and zh-Hans both answered HTTP 200 | `curl -o /dev/null -w '%{http_code}'` |

The nine remaining pending units are the current tail of the zh-Hans chain. A
new session should start by naming the exact nine pages
(`translate:pending --json --pages`) and checking whether they are table
blocks, notation, or policy skips before deciding the layer.

---

## 7. Decision log

The canonical architecture decisions (D1–D9) are in
[`DECISIONS.md`](DECISIONS.md): keep every version, one repository per language,
share assets from the hub, translation memory is repository state, runs are
resumable, partial output is never published, adding a locale is a local
reviewed change, the registry is the single source of truth, one shared English
README in the template.

This log records later operational decisions. Dates and commit ids are from the
repository history at the time of writing; where no single commit isolates a
decision, the row says so.

| Decision | Why | Recorded in | Date / commit |
| --- | --- | --- | --- |
| **Hub-only orchestration; locale repositories run only translate/build/deploy** | One place owns publish, heartbeat, bootstrap, release, code/config sync and upstream sync; a locale owns its overlays and its one site. Keeps the trust boundary and makes a locale failure containable. | `ARCHITECTURE-MULTISITE.md`, `guides/CI.md`, workflows | Phase split; history has a squashed base (`c5d987e76`, 2026-12-12). No single commit. |
| **Locale deploy job + final release gate after build** | A build exit 0 is not a release. The final gate re-checks the real `verify:deploy` exit, pending, `translate:verify` and the checkpoint after the artifact exists. | `templates/locale-repo/.github/workflows/pages.yml` | `46f3792d2` (2026-12-11) |
| **Hub is the asset host; `ASSET_ORIGIN` is the hub's base address** | Language sites ship no `static/`; the value must include the hub's base path or every `/img/…` 404s. Root-absolute attachment links keep the same origin. | `DECISIONS.md` D3, `guides/CI.md` | `d003d970e`, `68c43d10b`, `d4088b8f1` (2026-12-11) |
| **Batch budget 25 → 30 minutes; a chain clamps to ≥30** | A batch should spend its time translating, not recounting, and a chain must not inherit a tiny manual budget. The 25-minute value is visible in the 2026-12-12 `run.json`. | `templates/locale-repo/.github/workflows/pages.yml` | `7e7466cd4` (2026-12-20); earlier raise `947d30ea7` (2026-12-07) |
| **Halt classification** | Content-class failure and fatal auth (401/402/403) halt for 6 h. Retryable infrastructure (`timeout`, `network`, `server_error`, `config_error` incl. HTTP 410) gets a 10-minute backoff and no halt. 429 backs off from quota headers and halts only after ≥3 stalled batches. Cancelled runs are a no-op; a run with no gate conclusion gets a short retry. | `pages.yml` (`Chain preflight`, `Classify`, `Record chain state`), `state/chain.json` | `ddc33e433`, `ee20a4938` (2026-12-07), `f6aac865b` (2026-12-17), `34618cbfa` (2026-12-17) |
| **Heartbeat reads live LLM config and re-derives locale targets every round** | The registry and repository variables can change while a 5-hour heartbeat runs; a job-start snapshot would dispatch the wrong set or miss a config change. `github.token` is refused (403) for the variables API, so the live read falls back to a REST call with `CROSS_REPO_TOKEN`; a failed sync is retried after a 10-minute backoff and attempt throttle, not suppressed for 24 h. | `heartbeat.yml` | `065d7d23a` (2026-12-12), `02ab16f7f` (2026-12-14) |
| **Quarantine is a committed cross-batch ledger** | Without it every job starts empty and pays for the same failing block again; quarantined blocks stay pending, never "done". | `tools/translate/lib/quarantine.mjs`, `work/translate/README.md` | `3c7fbbc08` (2026-12-20), force-add `56ce8cb34` (2026-12-20), toolchain retry `4382697ed` (2026-12-20) |
| **Pending is incremental; pages have a wall-clock cap; planning is cost-ordered** | A full pending recount per page dominated the batch (13–22 s per page), one stubborn page ate the budget, and a repair run should pick the cheapest pages first. The checkpoint falls back to a full recount when a delta cannot be trusted (error, keep-English lock, narrowed `--kinds`). | `tools/translate/lib/pending-tracker.mjs`, `page-cap.mjs`, `page-order.mjs`; `config/translation.yml` | `3c7fbbc08` (2026-12-20) |
| **Upstream-owned content is canonicalised before structure comparison; sidebar additions are declared in a build ledger** | The 12-25 localization of the Quick Guides landing (`<QuickGuideCardList />`, whole-page exclusion narrowing) replaced upstream category-description paragraphs with a card component in the hub's `hardware/index.md`; the probe compared that local MDX rendering against the official rendered HTML and reported `hardware-structure-diff` on every run, while `--update` then died at `verify-sidebar` because `build-sidebars` merges unreachable pages into the tree but `verify-sidebar` compared the tree to the raw crawl. Fix the data flow, not the gate: `HARDWARE_RENDER_LAYER` in `tools/sync/lib/official-zones.mjs` canonicalises locally-owned card rendering back to upstream prose (and derives categories, breadcrumb parent, pagination from the committed upstream category plan + manifest), activating 5 previously `unavailable` dimensions; `build-sidebars.mjs` writes `data/manifests/sidebar-build-<v>.json` declaring its added docs, and `sidebar-consistency.mjs` verifies against that plan so undeclared extras, stale declarations and dropped docs still fail closed. Generic across locales, no whitelist or threshold relaxation. | `tools/sync/lib/official-zones.mjs`, `tools/sync/build-sidebars.mjs`, `tools/verify/sidebar-consistency.mjs` + tests | `c8228e2d8`, `722dac3ed` (2026-12-29) |
| **Table repair works at row level** | A table that is "mostly there" must keep its translated rows; demanding a perfect row replaced real progress with English, and a frozen table identity could hide English rows. | `tools/translate/lib/table-repair.mjs`, `blocks.mjs` | `2e1092209` (2026-12-20), `a8faa6e70`, `278c5cd7c`, `60ecd03cf` (2026-12-21) |
| **Escaped placeholders and inline code are compared as source structure** | `\<REASON\>` is text, not a JSX tag: masking only the backslash made an escaped placeholder and a bare tag identical, so a translation that dropped the escape passed every per-block check and the assembled page failed the MDX compile. Inline code must survive as source structure, not as an exact multiset, because a faithful answer may merge or split a span. | `tools/translate/lib/blocks.mjs`, `assess-translation.mjs`, `mdx-guard.test.mjs` | `50d612b43` (2026-12-17), `2e1092209` and `5eea519ff` (2026-12-20) |
| **A bad block is salvaged, not paid for by reverting the page** | When the assembled page is invalid, only the offending blocks go back to English and the rest is written; the page is reverted only if no plan works. Quarantine is consulted before a TM hit so a stubborn block is not paid for every batch. | `tools/translate/lib/page-salvage.mjs`, `index.mjs`, `quarantine.mjs` | `5eea519ff` (2026-12-20) |
| **Intentional-English audit ledger** | `keep-english.json` only records what the model returned unchanged; policy skips left no trace, so a prose table could vanish as a "parameter table". The ledger names the rule per block and `verify` fails closed on an unidentified entry. | `tools/translate/lib/intentional-english.mjs`, `verify.mjs` | No single commit isolates it (squashed base plus later table series); the latest change to the library is `ad153f760` (2026-12-20) |
| **Mirror phase direction (P0 → P1 → P2)** | P0 is correctness of the current batch and fail-closed gates (a pre-P0 checkpoint exists). P1 is the chain state machine and mutual keep-alive, plus the materialize phases (`P1-B`/`P1-C` in `tools/sync/materialize.mjs`). P2 is the longer-term mirror reconciliation and asset manifest work in the backlog. New work joins the lowest band it meets; do not renumber. | Code comments (`pages.yml` "P1", `materialize.mjs` P1-B/P1-C), `checkpoint/2026-12-12-pre-p0`, `EVOLUTION-BACKLOG.md` | Working labels, no single defining document |

If you make a new decision, add a row with the reason, the file it is recorded
in, and a date or commit you verified. If you change an old one, do not rewrite
history: add the new row and point the old one at it.

---

## 8. Known limitations and open architecture

The longer-term direction is "P2": reconcile the mirror as one graph instead of
special-casing each section, and give a locale a way to verify the hub's assets
offline. None of this is a prerequisite for today's release.

- **P1 mirror reconciliation engine.** Pages, assets, links and overlays still
  have section-specific paths: `tools/sync/lib/link-resolver.mjs` notes that
  hardware/blog/changelog are read from the current trees in P1, and
  `materialize.mjs` has separate P1-B/P1-C phases. The target is one resolver and
  one materialization model for every section, with fixtures proving identical
  output.
- **P2 hub asset manifest for offline locale verification.** A language build
  sets `ASSET_ORIGIN`, so `verify:deploy` can only *count* external references; it
  cannot prove the hub actually serves them (`DECISIONS.md` D3). A published
  manifest (path → hash) would let the locale verify every `/img/`, `/assets/`,
  `/videos/` and `/hardware/img/` reference offline.
- **Static orphan cleanup.** `verify:orphan-assets` reports unreferenced files in
  `static/img`, `static/assets/files`, `static/assets/images`, `static/videos` and
  `static/hardware/img`, but only `fetch-assets --prune` (images) and
  `prune-orphans` (pages) actually delete anything. A reviewed `--apply` path is
  missing for the other subtrees.
- **8 dead-asset hardware PDFs.** `config/dead-asset-refs.yml` suppresses eight
  upstream-dead references with `until: 2026-12-31`. An expired entry fails the
  gate. Recover the files, rewrite the references, or renew with a documented
  reason.
- **zh-Hant bootstrap.** `locales.json` registers `en` and `zh-Hans` only. The
  runbook (`guides/ZH_HANT_RUNBOOK.md`), the profile
  (`templates/locale-repo/config/locale-profiles/zh-Hant.md`) and the alias table
  exist; the repository, PAT grant, LLM variables and Pages source do not (or are
  not registered here yet).
- **Policy-data consolidation.** `force-translate.yml`, the English-only prefix
  list, heading exemptions and dead-asset entries accumulate one case at a time.
  The ritual in §4.4.1 is the way to turn repeated cases into generic rules.
- **The final tail / table blocks and site deployment.** As of 2026-12-21 the
  zh-Hans chain reports `pending=9` with `no_progress` and five consecutive
  stalls, while both sites answer 200. This is an "as of" observation: refresh
  it before acting, and do not declare the chain finished while pending is
  non-zero.
- **Budget review after throughput.** The 30-minute default and the ≥30 floor
  were chosen without throughput data from a converged chain. Re-read the token
  counts and pending trend over several batches before changing them.
- **Keep-English lock review.** Locks are silent by design: a wrong lock hides
  prose. The ledger makes policy skips visible, but locks themselves need
  periodic sampling (see the backlog).

---

## 9. Glossary

| Term | Meaning |
| --- | --- |
| **hub** | The English repository (`mikrotik_manual_i18n`): source, toolchain, registry, orchestration |
| **locale repository** | A per-language repository that owns one translation overlay and builds one site |
| **template** | `templates/locale-repo/`: the authoritative copy of the shared locale toolchain and workflow |
| **content roots** | The 11 entries in `CONTENT_ROOTS`; the publish set is those plus `locales.json` |
| **publish / fan-out** | `tools/content/publish.mjs` pushing content to a locale repository, then dispatching its workflow |
| **code sync** | `sync-locale-code.yml` rendering the template into a locale repository |
| **overlay** | The translated Markdown under `i18n/<locale>/`; generated, never hand-edited as a fix |
| **pending** | Units the translator still has to produce: blocks + titles + sidebar labels + descriptions + comment lines. The release gate reads it. |
| **unit** | One translatable thing: a block, a title, a sidebar label, a description or a comment line |
| **batch** | One bounded translate run (default 30 minutes) that persists its progress |
| **chain** | The self-dispatching sequence of batches; its state is `state/chain.json` |
| **checkpoint** | The explicit start/per-page/stop record, asserted by `tools/verify/checkpoint.mjs` |
| **release gate** | `tools/ci/release-gate.mjs`: the only release criterion (pending 0, verify 0, deploy gate 0, extra gates 0, terminal checkpoint) |
| **debt** | The outstanding counters in the verify report (`untranslatedBlocks`, `untranslatedHeadings`, `descriptionEnglish`, `overlayInflation`, `anchorMismatch`, `mdxErrors`, …) |
| **block error** | A block the model could not translate and that stayed English; recorded in `run.json.block_errors` |
| **keep-English lock** | A unit the model returned unchanged that carries no translatable prose; remembered in `keep-english.json` |
| **quarantine** | A cross-batch ledger of blocks that keep failing; they stay English and pending during a cooldown |
| **intentional English** | A block skipped by policy without asking the model; recorded with its rule id in `intentional-english.json` |
| **policy data** | Reviewable YAML that decides English-only, forced, heading, legal and dead-asset cases |
| `halted` | The chain is intentionally stopped; heartbeat will not dispatch it until a config change or a forced run |
| `no_progress` | A batch that ran but did not reduce pending; backs off instead of passing |
| **fan-out check** | `tools/content/fanout-check.mjs`: cross-repository registry/structure/build-meta consistency |
| **checkpoint tag** | A git tag such as `checkpoint/2026-12-12-pre-p0`, with an offline bundle under `archive/checkpoints/` |
| **P0 / P1 / P2** | Working priority bands: P0 current correctness and gates, P1 chain state machine and mirror phases, P2 longer-term reconciliation and asset-manifest work |
