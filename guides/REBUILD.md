# Rebuild the English Hub from Scratch

Scope: rebuild the English hub repository from zero and let GitHub Actions take over (sync, build, deploy, heartbeat).

## Prerequisites

- A GitHub account with permission to create repos.
- A Personal Access Token (PAT) for cross-repo automation:
  - **Fine-grained PAT (recommended):** grant the target hub + locale repos. Permissions: **Contents** (Read and write), **Actions** (Read and write), **Workflows** (Read and write), **Secrets** (Read and write), **Variables** (Read and write), **Pages** (Read and write). Repository access must include every repo the hub pushes to.
  - **Classic PAT alternative:** `repo` + `workflow` scopes.
  - **Important:** deleting and recreating a GitHub repository can invalidate a fine-grained PAT's repository grant (the repo ID changes). After recreation, re-authorize the PAT for the new repo or regenerate it; otherwise cross-repo pushes/dispatches fail with 403.
- Local tools: Node.js **24+**, `git`. `gh` (GitHub CLI) is optional but the examples below use it.

## Step 0 — Produce (or reuse) the base (source-only)

If the hub repository still exists, clone it and export as below. If it has already been deleted, do **NOT** try to clone it: reuse a previously verified base directory (this workspace keeps `base-export/`), or re-export from a surviving full clone (`export-src/`):

```bash
node tools/content/export-base.mjs --verify <base-dir>   # must print PASS
```

Only if no verified base exists should you reconstruct one from a surviving clone.

From a clone of the current hub (this repo), on a clean `main` (repo still exists path):

```bash
git clone https://github.com/<OWNER>/mikrotik_manual_i18n.git
cd mikrotik_manual_i18n
npm ci
node tools/content/export-base.mjs --out ../base --from origin/main --archives 7.25,7.24
node tools/content/export-base.mjs --verify ../base
```

`--verify` must print `PASS`.

Notes:
- The base is **source-only**: it contains toolchain/templates/config/workflows/guides, but **no** `docs/`, `upstream/`, or `static/` content.
- Expect about **538** files today (535-file scaffold + `config/locales/catalog.yml` + this guide + the materialize regression test). Always trust `--verify`; never hand-curate the count.
- The base is state-reset (`state/heartbeat.json` owner null, lease 0) and `locales.json` is en-only; never copy live runtime state into it.

## Step 1 — Create an empty repository

Create a new **public** repo (e.g. `<OWNER>/mikrotik_manual_i18n`), default branch `main`, with **no** README, no `.gitignore`, no license (it must be empty so the first push is clean).

```bash
gh repo create <OWNER>/mikrotik_manual_i18n --public --add-readme=false
# or create it in the GitHub UI: leave "Add a README" / .gitignore / license unchecked.
```

## Step 2 — Configure BEFORE the first push

Set these before pushing so the first workflow runs succeed.

**Secrets** (Settings → Secrets and variables → Actions → Secrets):
- `CROSS_REPO_TOKEN` — the PAT from Prerequisites.
- `LLM_API_KEY` — LLM provider key (used by sync/translation jobs).

**Variables** (Settings → Secrets and variables → Actions → Variables):
- `LLM_BASE_URL` — e.g. `https://api.openai.com/v1` (or your provider base URL).
- `LLM_MODEL` — model name.
- `LLM_TIMEOUT_MS` — request timeout in milliseconds (e.g. `120000`).

**Pages**: Settings → Pages → **Source = GitHub Actions**. (New repos default to "Deploy from a branch" / legacy Jekyll; leaving it breaks `deploy-pages`.)

**Actions permissions**: Settings → Actions → General → Workflow permissions = **Read and write permissions** (and allow Actions to create/approve PRs if your policy requires it).

`gh` examples (placeholders — do not paste real secrets into shell history you share):

```bash
gh secret set CROSS_REPO_TOKEN --repo <OWNER>/mikrotik_manual_i18n --body "<PAT>"
gh secret set LLM_API_KEY      --repo <OWNER>/mikrotik_manual_i18n --body "<LLM_API_KEY>"

gh variable set LLM_BASE_URL   --repo <OWNER>/mikrotik_manual_i18n --body "https://api.example.com/v1"
gh variable set LLM_MODEL      --repo <OWNER>/mikrotik_manual_i18n --body "<MODEL_NAME>"
gh variable set LLM_TIMEOUT_MS --repo <OWNER>/mikrotik_manual_i18n --body "120000"

# Pages: switch to GitHub Actions build type (requires gh with appropriate scope/admin).
gh api -X PUT repos/<OWNER>/mikrotik_manual_i18n/pages \
  -f build_type=workflow

# Workflow permissions: read/write
gh api -X PUT repos/<OWNER>/mikrotik_manual_i18n/actions/permissions/workflow \
  -f default_workflow_permissions=write \
  -F can_approve_pull_request_reviews=false
```

## Step 3 — Push the base

```bash
cd ../base
git init -b main
git add -A
git commit -m "chore: initial hub base"
git remote add origin https://github.com/<OWNER>/mikrotik_manual_i18n.git
git push -u origin main
```

## Step 4 — The automatic chain (no manual Sync click)

The push triggers `Build and deploy site` (`pages.yml`). Expected chain:

1. **probe** (cold start): `data/manifests/current-version.json` is missing → the probe skips the build (run stays **green**, no ENOENT) and dispatches `sync.yml` with `force=true`. (~seconds)
2. **Sync upstream documentation** (`sync.yml`): runs the full upstream sync, commits content, and dispatches Pages. (~40–70 min on a first full sync; depends on upstream/network.)
3. **Build and deploy site** (`pages.yml`): builds and deploys. (~10–16 min)
4. **deploy**: GitHub Pages publishes the artifact.
5. **ensure-heartbeat**: starts/ensures the heartbeat lease loop.

No manual "Run workflow" for Sync is needed on a cold start.

## Step 5 — Acceptance checks

Run these (replace `<OWNER>`):

```bash
# Site responds (200)
curl -s -o /dev/null -w "%{http_code}\n" https://<OWNER>.github.io/mikrotik_manual_i18n/
curl -s -o /dev/null -w "%{http_code}\n" https://<OWNER>.github.io/mikrotik_manual_i18n/docs/introduction
curl -s -o /dev/null -w "%{http_code}\n" https://<OWNER>.github.io/mikrotik_manual_i18n/docs/7.25/introduction
curl -s -o /dev/null -w "%{http_code}\n" https://<OWNER>.github.io/mikrotik_manual_i18n/changelog/
curl -s -o /dev/null -w "%{http_code}\n" https://<OWNER>.github.io/mikrotik_manual_i18n/sitemap.xml

# Heartbeat state: owner non-null, lease in the future
python3 - <<'PY'
import json, time, urllib.request
url = "https://raw.githubusercontent.com/<OWNER>/mikrotik_manual_i18n/main/state/heartbeat.json"
d = json.load(urllib.request.urlopen(url))
print(d["owner"], d["lease_until"], "future=", d["lease_until"] > time.time())
PY

# Exactly one live heartbeat run, no failed runs
gh run list --repo <OWNER>/mikrotik_manual_i18n --workflow heartbeat.yml --limit 10
gh run list --repo <OWNER>/mikrotik_manual_i18n --status failure --limit 10

# main advanced by a sync commit
git ls-remote https://github.com/<OWNER>/mikrotik_manual_i18n.git refs/heads/main
# then confirm the head commit message is a "sync: upstream update ..." commit:
gh api repos/<OWNER>/mikrotik_manual_i18n/commits/$(git ls-remote https://github.com/<OWNER>/mikrotik_manual_i18n.git refs/heads/main | cut -f1) --jq .commit.message
```

Acceptance: site URLs return 200; `heartbeat.json` has a non-null `owner` and a `lease_until` in the future; exactly one live heartbeat run; no failed workflow runs; `main` advanced by a `sync: upstream update` commit.

## Step 6 — Add locales later

1. Create an **empty** locale repo (default branch `main`, no README/gitignore/license).
2. Ensure the canonical locale is listed in `config/locales/aliases.yml` (alias/canonical source of truth).
3. Add metadata in `config/locales/catalog.yml`.
4. Add the profile at `templates/locale-repo/config/locale-profiles/<tag>.md`.
5. Run `bootstrap-locales` (Actions → *Bootstrap locale repositories from the skeleton Release*):
   - first with `dry_run=true` to validate;
   - then with `dry_run=false` to create/bootstrap.
   - Input `locales` is comma-separated BCP 47 tags (e.g. `ja-JP,ko-KR`). Variants canonicalize (`zh-HK`/`zh-TW`/`zh-MO` → `zh-Hant`); `en-*` is rejected (hub owns default English).

Locale sites remain 404 until `pending == 0` for that locale (content fully translated/published). This is expected.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Pages deploy fails / legacy Jekyll build | Repo Pages source is "Deploy from a branch". Set `build_type=workflow`: `gh api -X PUT repos/<OWNER>/<REPO>/pages -f build_type=workflow` (Settings → Pages → Source = GitHub Actions). |
| 403 on cross-repo push/dispatch after repo recreation | Fine-grained PAT repo grant was invalidated when the repo was deleted/recreated. Re-authorize the PAT for the new repo or regenerate it; update `CROSS_REPO_TOKEN`. |
| `verify fetched upstream` reports an extra file | Fix the generator/fetch/prune logic. **Never** hand-delete the extra file to silence the check. |
| Zombie heartbeat (stale owner, no progress) | Heartbeat is lease-based (`ensure-heartbeat` reclaims on expiry). Cancel the stale heartbeat run and dispatch `heartbeat.yml` once; the next run re-acquires the lease. |
| ENOENT `data/manifests/current-version.json` on build | Cold-start probe should prevent this (skips build, dispatches sync). If you see a red build with this error, the probe logic is broken — fix `pages.yml` probe, do not paper over it. |
| Locale site 404 before `pending == 0` | Expected. The locale is not published until translation backlog reaches zero. |

## Do not

- Do **not** hand-edit generated content under `docs/`, `hardware/`, or `changelog/`.
- Do **not** relax gates: `check:tools-template`, `verify:cold-start`, `verify:deploy`, `verify:components`, the release gate.
- Do **not** hand-edit `build/index.html` (or other build artifacts).
- Do **not** commit generated content into the base (the base is source-only).
- Do **not** force-push `main`.

## Related guides

- [`EVOLUTION.md`](EVOLUTION.md) — how a defect is triaged, how policy data is
  governed and consolidated, and how a change is validated, propagated,
  observed and rolled back.
- [`EVOLUTION-BACKLOG.md`](EVOLUTION-BACKLOG.md) — the open items, with status,
  next step and acceptance criteria.
