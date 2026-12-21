# Evolution backlog

Open work for the mirror, written so that a future session can pick the top
item up without the conversation that produced it. The triage method, fix
ladder and propagation rules are in [`EVOLUTION.md`](EVOLUTION.md); this file
is only the list.

## How to use this backlog

1. **Pick from the top**, but read the item's "Check first" line before
   starting: a backlog entry is a snapshot, and the live state may have moved.
2. **Verify against live state**, not against this file: `state/chain.json`,
   `pending`, the Release gate, `state/heartbeat.json`, `state/locale-code.json`.
   Commands are in `EVOLUTION.md` §3.1 and §6.
3. **Work on a branch**, keep one logical change per commit, and put the
   evidence (before/after numbers, gate names) in the commit body.
4. **Update this file in the same change**: status, what you learned, the next
   step if the item is not finished. A backlog that lies is worse than none.
5. **Do not close an item because a run is green.** Close it when its
   acceptance criterion is met and the change has propagated and been observed
   for 1–3 batches.

Status vocabulary: `open` (nobody started), `in-progress` (a session is on it),
`blocked` (needs a human, a credential or another item), `watch` (monitor, no
change now), `done` (acceptance met; keep the row for one cycle, then delete it).

## How you know it's time

The weekly **Evolution audit** (`.github/workflows/evolution-audit.yml`) reads
the policy data and every locale ledger and writes
`state/evolution-report.json`. When a review trigger fires it opens or updates
one GitHub Issue labelled `evolution`, titled `[evolution-audit] review needed`;
when nothing fires it stays quiet (and closes a stale issue). The trigger table,
thresholds and manual commands are in
[`EVOLUTION.md` §4.6](EVOLUTION.md#46-how-you-know-its-time-the-evolution-audit).

So the loop is: the issue appears → read the linked report → pick the matching
item below (or add one) → triage with `EVOLUTION.md` → update this file → close
the issue when the trigger is resolved or accepted.

## Index

| Id | Item | Band | Status |
| --- | --- | --- | --- |
| EVO-01 | Bootstrap zh-Hant | P1 | blocked |
| EVO-02 | P1 mirror reconciliation engine | P1 | open |
| EVO-03 | P2 hub asset manifest for offline locale verification | P2 | open |
| EVO-04 | Static orphan cleanup for the non-image static subtrees | P2 | open |
| EVO-05 | Eight dead-asset hardware PDFs (expire 2026-12-31) | P1 | done |
| EVO-06 | Consolidate policy data (force-translate and English-only review) | P1 | in-progress |
| EVO-07 | Review the intentional-English ledger | P1 | in-progress |
| EVO-08 | Final tail: 9 pending blocks and site deployment | P0 | done |
| EVO-09 | Review the 30-minute batch budget after throughput data | P1 | watch |
| EVO-10 | Review keep-English locks for hidden prose | P1 | open |
| EVO-11 | Make `fanout-check` a CI hard gate on a three-checkout runner | P2 | open |
| EVO-12 | Tune the evolution-audit thresholds after a few weekly reports | P2 | watch |
| EVO-13 | Restore the eight hardware PDF attachments | P2 | open |

---

## EVO-01 Bootstrap zh-Hant

| Field | Value |
| --- | --- |
| Status | `blocked` |
| Band | P1 |
| Why | `locales.json` registers only `en` and `zh-Hans`. The Traditional Chinese site is the next product target, and the whole mechanism (profile, alias table, runbook, template) already exists. Until it is registered and bootstrapped, every zh-Hant fix is unobservable and the template's zh-Hant paths are untested. |
| Check first | `node -e "console.log(Object.keys(require('./locales.json').locales))"` in the hub; `curl -s -o /dev/null -w '%{http_code}' https://newwlfz.github.io/mikrotik_manual_zh_hant/` |
| Next step | Follow [`ZH_HANT_RUNBOOK.md`](ZH_HANT_RUNBOOK.md) / [`ONBOARDING.md`](ONBOARDING.md): create the empty repository, grant `CROSS_REPO_TOKEN`, set the LLM variables/secret and Pages source, register `zh-Hant` in `locales.json` (with `available: false` first if the remote does not exist yet), run `bootstrap-locales.yml` with `dry_run=true` and then for real, publish, and let the chain run. |
| Relevant files | `locales.json`, `config/locales/catalog.yml`, `config/locales/aliases.yml`, `templates/locale-repo/config/locale-profiles/zh-Hant.md`, `guides/ZH_HANT_RUNBOOK.md`, `guides/ONBOARDING.md`, `.github/workflows/bootstrap-locales.yml` |
| Acceptance | `zh-Hant` is registered and available; its repository builds and deploys; the language dropdown, `hreflang` and redirect agree on all sites; `fanout-check` passes; the first translation chain converges or is explicitly quarantined with a documented reason. |
| Notes | A registry flip is a global event: every site must be rebuilt. Do not hand-edit the registry in a language repository. |

---

## EVO-02 P1 mirror reconciliation engine

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P1 |
| Why | Pages, assets, links and overlays still have section-specific paths. `tools/sync/lib/link-resolver.mjs` says hardware/blog/changelog are read from the current trees in P1, and `tools/sync/materialize.mjs` has separate P1-B/P1-C phases. Every new section or version multiplies the special cases and the places a link can be rewritten differently. |
| Check first | Read the P1 comments in `tools/sync/materialize.mjs` and `tools/sync/lib/link-resolver.mjs`; list the section-specific branches with `grep -n "section" tools/sync/lib/link-resolver.mjs` |
| Next step | Write a short design note (one resolver, one materialization model, per-section inputs only as data), then implement it behind fixtures that compare old and new output page by page. Migrate one section at a time, keeping the archive drills green. |
| Relevant files | `tools/sync/materialize.mjs`, `tools/sync/lib/link-resolver.mjs`, `tools/sync/lib/update.mjs`, `tools/verify/archive-fidelity.mjs`, `templates/locale-repo/tools/sync/**` |
| Acceptance | One resolver/materializer serves every section; a fixture set proves byte-identical output for current and archived versions on a sample; no section-specific branch remains except declared data; `npm run verify` and the archive drills pass. |

---

## EVO-03 P2 hub asset manifest for offline locale verification

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P2 |
| Why | A language build sets `ASSET_ORIGIN`, so its `verify:deploy` can only count external references. It cannot prove the hub actually serves every `/img/`, `/assets/`, `/videos/` or `/hardware/img/` file it references (`DECISIONS.md` D3). A hub rename or a pruned asset breaks all language sites at once, discovered only by a reader. |
| Check first | `npm run verify:deploy` in a locale checkout (if available); inspect `tools/verify/asset-refs.mjs` external-reference branch and `tools/build/slim.mjs` `ASSET_HOST` handling |
| Next step | Define a small manifest (path, size, sha256, generated_at, hub base) published with the hub artifact; make the locale verifier read it and check every external reference offline; add the manifest to the deploy gate and a fixture for a missing entry. Keep the existing local checks unchanged as the second line of defence. |
| Relevant files | `tools/verify/asset-refs.mjs`, `tools/verify/lib/asset-origin.mjs`, `tools/build/slim.mjs`, `static/`, `templates/locale-repo/tools/verify/asset-refs.mjs`, `templates/locale-repo/tools/verify/asset-origin.test.mjs` |
| Acceptance | A locale build can fail offline when it references an asset the hub manifest does not list; a hub file removed without a manifest update is caught before deploy; the manifest is regenerated by `verify:deploy` (or the build) and tested. |

---

## EVO-04 Static orphan cleanup for the non-image static subtrees

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P2 |
| Why | `verify:orphan-assets` reports unreferenced files in `static/img`, `static/assets/files`, `static/assets/images`, `static/videos` and `static/hardware/img`, but only `fetch-assets --prune` (images) and `prune-orphans` (pages) delete anything. The other subtrees grow forever; leftover files inflate the Pages artifact and hide real references. |
| Check first | `node tools/verify/orphan-assets.mjs --json` (report mode) and count orphans per subtree; `du -sh static/*` |
| Next step | Add a reviewed `--apply` path (dry run by default) that deletes only reported orphans, never files referenced by `upstream/`, `corrections/`, captured HTML or dynamic constructs; refuse on dynamic root-absolute constructions; add a regression fixture and wire the check into `verify` without making the prune automatic in `pages.yml` until it is proven. |
| Relevant files | `tools/verify/orphan-assets.mjs`, `tools/sync/prune-orphans.mjs`, `tools/sync/fetch-assets.mjs`, `config/mirror.yml`, `package.json` |
| Acceptance | A dry run lists every orphan with its subtree; `--apply` deletes exactly those; a second run reports zero; all referenced assets still resolve; `npm run verify` passes; the deletion is a documented, reviewable step. |

---

## EVO-05 Eight dead-asset hardware PDFs (expire 2026-12-31)

| Field | Value |
| --- | --- |
| Status | `done` (allowlist resolved 2026-12-21; attachment repair follows in EVO-13) |
| Band | P1 |
| Why | Eight Intercel/RDS hardware PDF references are suppressed by `config/dead-asset-refs.yml` because upstream no longer serves them. The entries expire on 2026-12-31; an expired entry fails the gate. They also hide real user-facing attachments. |
| Check first | `grep -n 'ref:\|until:' config/dead-asset-refs.yml`; `npm run verify:dead-asset-refs`; check the official hardware pages for a recovered file |
| Next step | Before the expiry, either recover the files (upstream or an archive) and remove the entry, or rewrite the reference to a live target, or renew the entry with a new documented date and an issue. Never extend silently: the `until` field is the reminder. |
| Relevant files | `config/dead-asset-refs.yml`, `tools/verify/dead-asset-refs.mjs`, `hardware/lte-products/intercell.md`, `tools/lib/dead-asset-refs.mjs` |
| Resolution | 2026-12-21: `git grep '/hardware/img/' -- '*.md' '*.mdx' '*.ts' '*.json' '*.yml'` matched only `config/dead-asset-refs.yml` and its template copy, so the eight entries suppressed no live reference; their expiry was the only remaining effect. Both allowlists are now empty. The PDF bytes survive in `archive/2026-12-04-pre-session/.../static/assets/files/` (content-addressed), while the hardware pages still link them relatively (`./img/…`), which the dead-asset gate does not scan. Restoring them is a content task (EVO-13), not an allowlist entry. |
| Acceptance | Met for the allowlist: no entry, no expiry trigger, the gate has nothing to suppress. |

---

## EVO-06 Consolidate policy data (force-translate and English-only review)

| Field | Value |
| --- | --- |
| Status | `in-progress` |
| Band | P1 |
| Why | `force-translate.yml`, `english-only-blocks.yml`, heading exemptions and dead-asset entries accumulate one case at a time. Left alone, the data becomes a second, unreviewed classifier that hides debt. The review triggers in `EVOLUTION.md` §4.4 say when a shape must become generic. |
| Check first | Counts: `grep -c '^  - ' templates/locale-repo/config/english-only-blocks.yml`, `grep -c '^  - ' templates/locale-repo/config/force-translate.yml`, `grep -c '^  - ' templates/locale-repo/config/technical-headings.yml`. Then read the last `run.json.block_errors` and the intentional ledger rule counts. |
| Next step | 2026-12-21: the eight `force-translate.yml` entries were all the same shape (one natural word + a notation token + a trailing `:`/`.`), so `isTranslatableProse` now accepts that shape and the list is empty. Remaining: review the English-only prefixes and heading exemptions with the ritual in `EVOLUTION.md` §4.4.1; a repeated shape ≥3 or in ≥2 locales becomes a generic matcher with a test. |
| Relevant files | `templates/locale-repo/config/force-translate.yml`, `english-only-blocks.yml`, `technical-headings.yml`, `policy-blocks.yml`, `dead-asset-refs.yml`, `templates/locale-repo/tools/translate/lib/units.mjs`, `blocks.mjs`, `tools/translate/selftest.mjs` |
| Acceptance | Each remaining data entry has a stated reason and scope; every remaining entry was re-justified in this review; promoted shapes have fixtures; the data entry count went down or every remaining entry was re-justified; `translate:selftest` and `translate:verify` pass. |

---

## EVO-07 Review the intentional-English ledger

| Field | Value |
| --- | --- |
| Status | `in-progress` |
| Band | P1 |
| Why | The ledger is the only audit trail for blocks skipped by policy. As of 2026-12-21 the zh-Hans ledger has 1978 entries: `heading-exempt` 1945, `tm-identity` 23, `policy-satisfied` 10. A single rule owning 98% of the entries is either correct (headings really are data) or a broad exemption hiding debt; the count alone cannot tell. |
| Check first | Fetch `work/translate/intentional-english.json` from the locale repository, group by `rule` and by `file` (script in `EVOLUTION.md` §4.4.1 step 1), and compare with `technical-headings.yml`'s `keep_exact`. |
| Next step | Sample 20 `heading-exempt` entries per section, check the heading against `keep_exact` / `must_translate`, and decide for each: correct exemption, missing policy entry, or classifier bug. Repeat for `tm-identity` (is the TM value really identity?) and `policy-satisfied` (is the policy block still justified?). Promote or remove in the same commit series. |
| Relevant files | `work/translate/intentional-english.json` (locale), `templates/locale-repo/tools/translate/lib/intentional-english.mjs`, `verify.mjs`, `config/technical-headings.yml`, `config/english-only-blocks.yml`, `config/policy-blocks.yml` |
| Acceptance | No `unidentified` entry and no ledger error; every rule has a reviewed owner and a documented reason; the sample's doubtful entries are fixed or explicitly kept; `translate:verify` passes with the ledger read. |

---

## EVO-08 Final tail: 9 pending blocks and site deployment

| Field | Value |
| --- | --- |
| Status | `done` (2026-12-21: pending 0, quarantine 0, release gate pass, zh-Hans build and deploy green, live pages verified) |
| Band | P0 |
| Why | As of 2026-12-21T00:44Z the zh-Hans chain reports `pending=9`, `halted=false`, `consecutive_stalls=5`, `last_outcome=no_progress`; the quarantine ledger has 21 entries (13 `table-rows-untranslated:1`, 7 `echo`, 1 `not_translated`). The site is deployed and answers 200, but nine units never converge, so the release gate cannot pass. |
| Check first | Refresh `state/chain.json` and run `npm run translate:pending -- --json --pages` in a locale checkout; list the nine pages; read their `block_errors` samples and quarantine reasons; check whether each is table repair, notation, policy skip or model failure. |
| Next step | Classify each of the nine with the buckets in `EVOLUTION.md` §3.5. For table rows, check `table-repair.mjs` progress and the identity/quarantine interaction; for `echo`, check the notation classifier and English-only data; for `not_translated`, check the assessment and the model output. Fix the layer, propagate, then observe pending fall to 0. If a block is genuinely non-translatable, the fix is a policy entry with a rule id, not a manual overlay edit. |
| Relevant files | `templates/locale-repo/tools/translate/lib/table-repair.mjs`, `blocks.mjs`, `quarantine.mjs`, `assess-translation.mjs`, `config/english-only-blocks.yml`, `config/technical-headings.yml`, `config/force-translate.yml`, `work/translate/{run,quarantine,intentional-english}.json` (locale) |
| Resolution | 2026-12-21: the tail was 8 blocks, each one table row. Five were classifier false positives (enum/value lists such as `memory、disk、echo、remote` and `dot1x (guest vlan)` counted as English prose); `tableRowIsEnglish` now treats a list with no function word and no sentence mark as notation when it carries Han characters or a Chinese separator, and `sentenceEvidence` checks word adjacency in the text instead of after notation was filtered out. Three were real English rows the model did translate but the pipeline discarded: `repairTableWithModel` now retries the remaining prose runs in rounds (up to eight runs), keeps the tag skeleton by falling back to the run pass when a cell answer breaks it, and translates mixed Chinese+English runs while preserving inline code; the batch loop no longer lets `alignMdxStructure`'s row repair revert a row that just passed the row-level shape check. `QUARANTINE_TOOLCHAIN` was bumped 7→8→9 so entries recorded under the old acceptance rules retried (the 23-entry ledger is now empty). The eight force-translate entries became a generic lead-in label rule. The chain's stall counter also stopped counting `pending 0 -> 0` as a stall. Observed pending trend: 8 → 4 → 3 → 1 → 0; the release gate then reported `release=pass` and the zh-Hans build/deploy succeeded. |
| Acceptance | Met: `pending=0`; `translate:verify` exit 0; `verify:deploy` exit 0; `release=pass`; zh-Hans `pages.yml` build and deploy green; live pages answer 200 and show Chinese (marvell Features table `功能/描述`, wireless frequency row `信道频率值…`, dot1x `认证信息`, raw `内置链`). |

---

## EVO-09 Review the 30-minute batch budget after throughput data

| Field | Value |
| --- | --- |
| Status | `watch` |
| Band | P1 |
| Why | The default batch budget was raised from 25 to 30 minutes (`7e7466cd4`) and a chain clamps to at least 30, but the choice was made without throughput data from a converged chain. Too short wastes rounds on planning; too long delays feedback and risks the job timeout. |
| Check first | Read `run.json` (`budget_minutes`, `stopped`, `limit`, `tokens`, `translated`, `llm_translated`, `tm_reused`) over the last 5–10 batches and `chain.history` for the pending trend. |
| Next step | Compare cost per pending unit and pending drop per batch at the current budget; if the batch is consistently stopping on `budget-minutes` long before the per-page work is exhausted, or if it never reaches the budget, record the evidence and change `budget-minutes` (and the chain floor) deliberately. |
| Relevant files | `templates/locale-repo/.github/workflows/pages.yml` (`budget-minutes`, the ≥30 clamp), `config/translation.yml` (`page_max_ms`), `work/translate/run.json` |
| Acceptance | A written decision with the measured numbers (keep or change), a matching workflow value, and one observed batch confirming the effect. |

---

## EVO-10 Review keep-English locks for hidden prose

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P1 |
| Why | `keep-english.json` locks units the model returned unchanged. A correct lock is notation; a wrong lock permanently hides English prose from both the planner and `pending`, and no ledger records *why* a lock exists (unlike the intentional ledger). |
| Check first | In a locale checkout: group `keep-english.json` blocks by section and sample the longest entries; check whether each contains a sentence (prose) or notation; compare with `force-translate.yml` and `intentional-english.json`. |
| Next step | Build a small sampling script (or use `npm run translate:verify`'s `intentionalEnglish`/lock counts as a cross-check) and review the longest/most suspicious locks. For a wrong lock: force-translate the block temporarily, fix the classifier that locked it, then remove the lock and the force entry. Document the review in the backlog. |
| Relevant files | `work/translate/keep-english.json` (locale), `templates/locale-repo/tools/translate/lib/keep-english.mjs`, `units.mjs`, `config/force-translate.yml` |
| Acceptance | A sampled review is recorded; every sampled prose lock is removed or justified; no lock hides an untranslated sentence; `pending` accounting is explained by the remaining locks. |

---

## EVO-11 Make `fanout-check` a CI hard gate on a three-checkout runner

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P2 |
| Why | `fanout-check` is a hard gate in the hub's local `npm run verify`, but in CI it is advisory (`continue-on-error: true`) because the runner has only the hub checkout and the locale sites' `build/index.html` is untracked. Registry or structure drift can therefore land while Actions stays green. |
| Check first | `node tools/content/fanout-check.mjs --check` locally; read the advisory step in `.github/workflows/pages.yml` and the note in `guides/CONTRACT.md` §2.3/§7.4. |
| Next step | Provide a runner (or job) with all three checkouts and their built `build/index.html`, or a documented way to reconstruct the build meta; then switch the advisory step to fail-closed. Do not relax the assertion to get there. |
| Relevant files | `.github/workflows/pages.yml`, `tools/content/fanout-check.mjs`, `tools/content/sync-contract.mjs`, `guides/FANOUT.md`, `guides/CONTRACT.md` |
| Acceptance | CI fails on real registry/structure/build-meta drift; the check is clean on a real three-checkout run; the advisory marker is removed. |

---

## EVO-12 Tune the evolution-audit thresholds after a few weekly reports

| Field | Value |
| --- | --- |
| Status | `watch` |
| Band | P2 |
| Why | The audit's first thresholds are guesses grounded in the 2026-12-21 counts (`consecutive_stalls >= 3`, quarantine `>= 5` active or `failures >= 2`, dead-asset warning 14 days, policy growth `> 20%` with `>= 5` new entries or `>= 25` absolute). Too tight and the issue becomes noise that gets ignored; too loose and a real accumulation hides. |
| Check first | The last few `state/evolution-report.json` commits and the closed `evolution` issues: which trigger repeated without a matching fix, and which was missed. |
| Next step | After 3–4 weekly runs, compare each trigger's firings with what a session actually did. Adjust only `THRESHOLDS` in `tools/ci/evolution-audit.mjs` (with the test fixtures updated in the same commit), never the workflow's decision logic. |
| Relevant files | `tools/ci/evolution-audit.mjs`, `tools/ci/evolution-audit.test.mjs`, `state/evolution-report.json`, `guides/EVOLUTION.md` §4.6 |
| Acceptance | A written decision with the observed firing counts (keep or change each threshold), updated tests, and one audit run confirming the new behaviour. |

---

## EVO-13 Restore the eight hardware PDF attachments

| Field | Value |
| --- | --- |
| Status | `open` |
| Band | P2 |
| Why | The hardware pages link eight PDFs relatively (`./img/intercell-….pdf`, `./img/rds-tray-sticker-set.pdf`) and the files are gone from the tree, so a reader gets a 404. The dead-asset allowlist never covered this shape (it only matches root-absolute refs), so removing those entries changed nothing for the reader. The bytes survive in the offline archive, and the RDS file is still served upstream. |
| Check first | `grep -rn './img/.*\.pdf' hardware`; `find archive -name 'intercell-*.pdf' -o -name 'rds-tray-*.pdf'`; `curl -sI https://manual.mikrotik.com/assets/files/rds-tray-sticker-set-321bec8e5d4d6671e9f982018c3e5e4d.pdf` |
| Next step | Restore the recovered PDFs to the location the pages resolve (`hardware/<page>/img/`) and let the sync's `fix-links` + PDF cache rewrite them, or teach the pipeline to rewrite relative attachment links through `data/manifests/hardware-pdf.json`. Then `npm run verify:dead-asset-refs`, `verify:assets` and `verify:orphan-assets` must pass. Do not re-add an allowlist entry. |
| Relevant files | `hardware/lte-products/intercell.md`, `hardware/ethernet-routers/rose-data-server.md`, `tools/sync/fix-links.mjs`, `tools/sync/sync-pdfs.mjs`, `data/manifests/hardware-pdf.json`, `archive/2026-12-04-pre-session/` |
| Acceptance | Every hardware PDF link resolves in the build; the recovered files are reachable from the page; no dead-asset allowlist entry is needed; the verifiers pass. |
