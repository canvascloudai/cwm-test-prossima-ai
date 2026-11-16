# Change report — UA-T8 (#451) Part 3: assets / CI / docs (93 placeholders resolved)

- **Task:** "UA-T8 (#451), PART 3: ASSETS / CI / DOCS — 93 placeholder files" — 3-way resolve (ours `f3f1439603` vs theirs `a23e5bef54` vs current) for files under front/components, sparkle/src, marketing, front/public, .github, x/; final = upstream integrated with our stack.
- **Date:** 2026-11-16 · **Branch:** `ws-4/upstream-absorb` (worktree `/home/dust/dust-upstream-absorb`) · **Range:** uncommitted on top of `478e674b71`.
- **Files:** 34 changed (31 modified, 3 deleted) + 1 new packet doc · **+2061 / −2199** (tracked) + packet (new).
- **Companion packet (full per-area tables + per-file one-liners):** `docs/upstream-absorb/packets/T8P3-assets-ci-docs.md` — that file IS the detailed per-file ledger; this report explains the hunks and decisions.

## What was asked / what was done

All 93 files entered as CUR=OURS (verified by md5 across the three refs). The
task's conventions (take upstream's workflow changes but keep our CI stack;
our brand assets win; upstream's UI with our rebrand intact; docs/x rules)
were applied after establishing ground truth the task brief couldn't have
known: our stack stood the wsl2 runner down on 2026-11-04 (all these
workflows are ubuntu-latest in OURS with "Hosted again" comments), PR #464's
three security backports live in three files NOT on this list, and the
merged tree's dependency set (lingui, cells, locale, TopBanners,
manageTracking) already follows theirs — making ours the stale side for 16
of the component files (oracle-attributed errors).

Resolution shape: 24 components taken theirs (upstream's lingui/cells
evolution, import-swept to prove every dependency resolves), 1 component
kept ours (WorkspacePicker — our 4e21468f82 SSO-direct-open auth feature),
2 deleted (labs pages, orphaned+broken), 10 .github files resolved
case-by-case (2 theirs, 1 theirs+URL fix, 1 deleted, 4 ours+selective
upstream additions, 2 keep-ours), 40 brand assets keep-ours/pruned, 2 x/
keep-ours, 1 marketing component theirs+biome header.

## Walkthrough

### .github (10 files)

**`.github/actions/build-image/action.yml` — theirs + preview URL fix**

```diff
- echo "🏗️ Setting build arg NEXT_PUBLIC_UDAY_APP_URL=https://${CF_BRANCH}--uday.prossimatech.com"   (ours)
+ echo "🏗️ Setting build arg NEXT_PUBLIC_UDAY_APP_URL=https://${CF_BRANCH}--app.preview.uday.prossimatech.com"  (taken from theirs, then)
```
The file was replaced wholesale with theirs, then the two `app.preview.`
preview-URL lines edited back to ours' `--uday.prossimatech.com` form.

- **Code:** theirs adds `dd_api_key` input, Datadog build-args, front-sse
  sourcemap arg, replaces the two-target depot build with a Bake build,
  restructures PUSH_LATEST, deletes the canary branch handling, and changes
  the empty custom-models fallback from `{"models":[]}` to
  `{"version":2,"models":[]}`.
- **Logic:** the version-2 fallback matches the merged
  `CustomModelsFileSchema` (`z.literal(2)`, front/types/assistant/models/
  custom_models.ts:86) — ours' v1 fallback would fail the build-time zod
  parse. The preview-URL revert keeps our real DNS (theirs' `app.preview.`
  is a mechanical rebrand of upstream's domain).
- **Technical:** dormant for us — only deploy.yml + the deleted canary
  workflow invoke this action; build-aws.yml mentions it in comments only.
  No CI or deploy behavior change on our AWS path.

**`.github/workflows/build-canary-image.yml` — DELETED** (upstream deleted
it; log class UD). Reliance check: only reference is a build-aws.yml comment
(line 157). Code/Logic/Technical: removes dead GCP/Depot canary machinery
consistent with theirs' action.yml dropping canary handling.

**`.github/workflows/deploy.yml` — theirs wholesale.** Code: regions→cells
inputs, front-collab component, `actions: read` permission,
sandbox-img-verify call, commit-SHA-from-env step. Logic: upstream's deploy
evolution; every referenced local action/workflow exists on the branch.
Technical: dormant (our deploys are build-aws + deploy_gate.sh); depot
default flips us→eu — accepted, noted UNRESOLVED-4.

**`.github/workflows/build-and-test-connectors.yml` — ours + native
postgres services**

```diff
-      - name: Install Postgres
-        uses: dust-tt/postgresql-action@91c1ba37...
-        with:
-          postgresql docker image: mirror.gcr.io/postgres
-          ...port: 5433
+    services:
+      postgres:
+        image: mirror.gcr.io/postgres:14.13
+        env: {POSTGRES_DB: connectors_test, POSTGRES_USER: test, POSTGRES_PASSWORD: test}
+        ports: ["5433:5432"]
+        options: >- --health-cmd "pg_isready ..." ...
```
- **Code:** the external action step is replaced by a runner-managed service
  container; job steps otherwise unchanged.
- **Logic:** upstream's own change here; removes the dust-tt org dependency
  (brand rule) while keeping identical image/version/db/creds/port; our
  DB_SSL=disable env, cleanup step, timeouts, ci:full gate, triggers all
  stay.
- **Technical:** service containers are runner-managed (our cleanup action's
  own docs say so) — the kept cleanup step is a documented no-op belt.
  Health-check prevents the init-server race. NOT taken from theirs: i18n
  job (root package.json has no i18n scripts — would fail every run,
  UNRESOLVED-1), node 24.14.0 pins (ours is 24.16.0 via action default +
  .nvmrc), lingui path additions (trigger-filter freeze).

**`.github/workflows/build-and-test-front-api.yml` — ours + two steps**

```diff
-      - name: Check swagger.json is up to date
-        ... git diff --exit-code public/swagger.json; ...
+      - name: Check swagger files are up to date
+        ... git diff --exit-code public/swagger.json routes/swagger-private.json; ...
+      - name: Check bundled runtime deps are declared
+        working-directory: front-api
+        run: npm run check:bundled-deps
```
- **Code:** swagger drift check now covers both generated files; new
  bundled-deps check step.
- **Logic:** both artifacts and the script exist on the merged tree — this
  is upstream's guard re-armed where our stack can run it.
- **Technical:** adds two real CI gates; failure mode is a red PR on drift
  (intended).

**`.github/workflows/build-and-test-front.yml` — ours + one env**
`NODE_OPTIONS: "--trace-deprecation"` added to the test job (theirs'
diagnostic). Everything else ours (3-shard matrix, sandbox-tools action,
apt-mirror rationale, DB_SSL, cleanup, triggers). Not taken: 6-shard,
apt/oxlint installs, lint-job split, path changes — each is their-infra we
consciously differ on or depends on unwired i18n.

**`.github/workflows/deploy-spa.yaml` — ours + sourcemap pair**

```diff
-          NODE_OPTIONS: --max-old-space-size=6144
+          # Only main builds upload sourcemaps to Datadog.
+          BUILD_SOURCEMAPS: ${{ github.ref_name == 'main' }}
+          # Vite chunk rendering with sourcemaps exceeds Node's default heap limit.
+          NODE_OPTIONS: "--max-old-space-size=8192"
```
- **Code:** preview builds stop generating sourcemaps; main keeps them with
  a bigger heap.
- **Logic:** the merged front-spa/vite.config.ts:390 reads BUILD_SOURCEMAPS
  (`!== "false"`), so the pair is upstream's build fix for the same tree.
- **Technical:** ours' `prossima` env option, `skip_slack` input, preview
  URLs, github.sha release-version all stay (our runtime reality).

**`.github/workflows/build-uday-sandbox.yml`, `format-check.yml`,
`.github/BUG_REPORT_GUIDELINES.md` — keep OURS, no hunks.** Reasons: trigger
machinery is frozen by convention (sandbox), our lint world is Biome while
theirs is oxlint (format-check, UNRESOLVED-3), and our site serves no /docs
(BUG_REPORT).

### front/components (27 files)

**24 files replaced with theirs** (byte-for-byte `git show a23e5bef54:$f`):
RegionalModelsOnlyToggle, ValidationPage, InviteChoosePage, JoinPage,
PublicInteractiveContentHeader, ProfileOnboardingSteps, MaintenancePage,
CreateSkillPage, LoginErrorPage, EmailVerificationFlow, AppContentLayout,
OnboardingLayout, VerifyPage, ConversationLayout, EditSkillPage,
ManageSkillsPage, PodLayout, NoWorkspacePage, AddTaskComposer,
useProjectTasksPanelState, projectTasksPanelTypes, TaskSubComponents,
TaskOverflowMenu, KillPage.

- **Code (common shape):** upstream's lingui macro adoption (Trans/t/msg),
  RegionContext→CellContext, UdayLogo* imported from sparkle instead of our
  UdayBrand module, and per-file reworks (TopBanners, BlockedActionsProvider,
  CookieBanner modes, Custom404, DegradedModelsDialog, manageTracking
  ManageSkillsPage rewrite, pod-task priority removal).
- **Logic:** the merged tree's shared modules already speak theirs' dialect
  — 16 of these files had oracle errors in OURS (missing exports/modules,
  absent feature flags `pod_default_agent`/`admin_governance_skill_publication`,
  stale prop shapes); theirs is the side the resolved tree typechecks
  against.
- **Technical:** verified before writing — every `@app/*`/`@marketing/*`
  import resolves in the current tree (python sweep; manageTracking is .ts),
  lingui already used by resolved siblings (FairUsageModal) with
  SparkleLocaleProvider mounted, ProfileOnboardingSteps re-exports
  JOB_TYPE_LABELS that resolved MemberDetails imports, dropped exports
  (GroupedTasksByAssignee, REGIONAL_MODELS_ONLY_TOGGLE_CONFIG) have zero
  consumers (grep), ours' one biome `--suppress` marker in ManageSkillsPage
  drops (shrinkage allowed by check-bulk-suppressions).

**`front/components/WorkspacePicker.tsx` — keep OURS.** Code: theirs always
routes org switches through `/api/workos/login?organizationId=`; ours opens
non-SSO-enforced org workspaces directly `/w/${sId}/`. Logic: this is our
commit 4e21468f82 ("make org workspace switches instant — skip the AuthKit
round trip when SSO is not in play") — load-bearing on our WorkOS-hosted
login (seconds per switch). Technical: ours compiles clean (0 oracle
errors); theirs' lingui form parked as UNRESOLVED-5.

**`front/components/pages/workspace/labs/{LabsPage,TranscriptsPage}.tsx` —
DELETED.** Ours imported `@app/components/labs/FeatureAccessButton` and
`@app/types/labs`, both gone from the merged tree (12 combined oracle
errors); upstream deleted the feature; zero references repo-wide
(front/front-spa/sparkle grep).

### sparkle/src (13), front/public + marketing/public (40), x/ (2) — keep OURS, no hunks

- sparkle logos: theirs = upstream's dust-confetti art under renamed
  identifiers; APIs identical (same component names/props/exports, index
  matches) so ours is drop-in. SpinnerBrand is ours-only.
- Assets: 36 pruned entries stay deleted (restoring ships dust art);
  4 present binaries kept ours (live-referenced by mcp_server/server.ts,
  workspace_branding, email templates, avatar types).
- x/: theirs' `uday.tt` regex domain is a transform artifact (ours correct);
  shell.test.ts biome-ignores are load-bearing for our Biome gate.

### marketing/components/home/LandingLayout.tsx — theirs + header

```diff
+// biome-ignore-all lint/plugin/noNextImports: Next.js-specific file
 import { Button } from "@uday-tt/sparkle";
 ...
```
- **Code:** theirs wholesale, prefixed with ours' biome-ignore-all header.
- **Logic:** upstream's cookie-consent rework (session-replay consent,
  CookieBanner modes, footer settings), Contentful LogoListsProvider,
  SkipLandingPrompt, workos returnTo login — all dependencies exist on the
  branch. Ours' AnnouncementBanner usage was upstream's own older shape
  (they retired it; component file remains, now orphaned — UNRESOLVED-6).
- **Technical:** without the header, biome's noNextImports grit plugin
  (biome.json:151) fails format-check on next/head|router|script imports.

### New file: `docs/upstream-absorb/packets/T8P3-assets-ci-docs.md`
The packet ledger: per-area tables, per-file one-liners for all 93, the six
UNRESOLVED items, verification evidence. Follows the T8P1/T8P2/T8P2S packet
series; RESOLUTION-LOG.md is a committed merge artifact that packets do not
edit.

## Architecture impact

```mermaid
flowchart LR
  subgraph CI["our CI stack (unchanged core)"]
    TRIG[triggers: PR paths + merged-tree push + dispatch]
    GATE[ci:full label gates, timeouts, concurrency]
    AWS[build-aws.yml -> ECR -> deploy_gate]
  end
  subgraph taken["upstream integrations (this task)"]
    ACT[build-image action: bake + DD keys + v2 fallback]
    DEP[deploy.yml cells form - dormant]
    SVC[connectors native postgres service]
    SW[swagger-private + bundled-deps gates]
    SM[spa BUILD_SOURCEMAPS main-only]
  end
  subgraph FE["front components (24 theirs)"]
    L[lingui Trans/t] --> PROV[SparkleLocaleProvider]
    C[CellContext] --> TYPES[types/cell]
    M[ManageSkillsPage] --> MT[manageTracking + FilterPanel]
  end
  TRIG --> GATE --> AWS
  taken -. dormant/guard-only .-> CI
  FE --> PROV & TYPES & MT
  WP[WorkspacePicker - OURS] -->|direct open, SSO check| WORKOS[AuthKit org login]
```

- Deploy order: none — no migrations, no API schema change, no env changes;
  everything is source-level and lands with the normal front/workflow PR
  flow. The workflows take effect on the next CI run on this branch.
- Consumers that shift behavior: PR CI (connectors job now uses a service
  container; front-api job gained two gates; spa preview builds skip
  sourcemaps), marketing pages (cookie-consent UI + logo bars), onboarding/
  pod/poke pages (theirs' UX), org switching (unchanged — ours kept).

## Pros and cons

**Pros**
- 16 oracle erroring files resolved at the source (theirs/deletion), not
  patched around; labs feature debt removed cleanly with upstream.
- dust-tt external action dependency removed from connectors; canary dead
  code deleted; custom-models v1 latent build-fail fixed by theirs' v2.
- Brand surface strictly ours: zero dust bytes introduced, logo art ours,
  prunes stand; every theirs-take was import-swept and brand-swept.
- Our CI cost/trigger/security machinery (ci:full, timeouts, concurrency,
  sandbox-tools, DB_SSL, #464 files) fully preserved.

**Cons**
- Divergence grows where upstream moved and we froze (sandbox trigger,
  format-check oxlint, front/front-api postgres action, WorkspacePicker) —
  each future absorb re-pays the comparison cost (documented per-file).
- deploy.yml/build-image now upstream-shaped with GCP/Depot specifics that
  can never run here (kept to minimize merge friction, still noise).
- i18n half-state persists: components use lingui but root scripts/workflow
  checks are unwired (UNRESOLVED-1) — a latent inconsistency until decided.
- AnnouncementBanner + marketing brand-resources page left orphaned/dead-
  linked pending operator calls (UNRESOLVED-2/6).

## Risks & follow-ups

- Type-level regressions inside the 24 theirs-taken files can't be excluded
  without tsgo (forbidden here); mitigated by oracle direction, import
  sweep, and consumer-export checks. Follow-up: run tsgo + biome on the PR.
- Biome may flag something in theirs-taken files (their tree lints with
  oxlint); only the LandingLayout header was provably needed. Same PR CI
  run will catch any other.
- UNRESOLVED ledger lives in the packet (i18n wiring, brand-resources dead
  links, oxlint decision, dormant deploy shape, WorkspacePicker porting
  note, AnnouncementBanner orphan).

## Verification

- 3-way md5 state: 93/93 CUR=OURS on entry; exit `git status`: 31 M + 3 D,
  59 keep-ours untouched (enumerated in packet). `git diff HEAD --stat`:
  34 files, +2061/−2199.
- YAML: `python3 yaml.safe_load` on all 8 workflow/action files → 8× OK
  (re-run after the final comment edit).
- Import sweep: python resolution of every @app/@marketing import in all 25
  theirs-taken files → "ALL RESOLVE" (two runs: batches 1-2, then final
  batch). manageTracking confirmed `.ts`.
- Deletion safety: build-canary-image referenced only in a build-aws.yml
  comment; Labs/Transcripts zero references repo-wide.
- Brand sweep: grep across every written file for `dust|dust-tt|uday.tt|
  app.prossimatech` → only the two pre-existing dust-tt postgres-action uses
  in front/front-api (identical in theirs) and zero new introductions.
- Dependency existence checks: CellContext, types/cell, locale, manageTracking,
  TopBanners, CookieBanner(new API), LogoListsContext, SkipLandingPrompt,
  DegradedModelsDialog, poke cells, swagger-private.json, check:bundled-deps,
  BUILD_SOURCEMAPS consumer — all present (commands and outputs in session
  log; packet §Verification).
- NOT run (out of scope by task rules): tsgo, biome, vitest, npm anything.
