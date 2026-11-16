# UA-T8 (#451) PART 3: ASSETS / CI / DOCS — the 93 T8-rest placeholders

Branch `ws-4/upstream-absorb`, worktree `dust-upstream-absorb`, uncommitted
working tree on top of 478e674b71. Ours = `f3f1439603`, theirs =
`a23e5bef54` (T3 rebrand of upstream @ 851fba0b73). Reading-based
verification only: 3-way md5 state of all 93 (all were CUR=OURS on entry),
git show diffs, dependency-existence greps, YAML safe_load, import-resolution
sweep (python). No builds, no tests, no installs. Nothing committed/pushed.

Error oracle = `/tmp/tsgo-t8p2s.log` (652 errors). Of THIS packet's files,
16 carried errors in ours (labs 12, ManageSkills 8, ConversationLayout 3,
VerifyPage 3, RegionalToggle 3, KillPage 3, EmailVerificationFlow 3,
InviteChoose 2, JoinPage 2, NoWorkspace 2, useProjectTasksPanelState 1,
AddTaskComposer 1, TaskSubComponents 1) — every one was ours-stale against
the merged dependency set and is resolved by taking theirs / deleting.
resources_icons.tsx (25) and PodSettingsTab.tsx (22) are NOT in this packet's
list (successor's 19-file commit).

Result: 34 tree changes (31 modified + 3 deleted), 59 keep-ours/no-write.

## 1. .github (10 files)

Ground truth established first: our stack stood the wsl2 runner down
2026-11-04 ("Hosted again" comments, ubuntu-latest everywhere in ours) so
there were NO wsl2 labels to re-apply — the convention's guard is vacuously
satisfied; what must survive instead is our cost/trigger machinery. PR #464's
three security backports (`slack-check-deployment-blocked/action.yml`,
`claude.yml`, `deploy-spa-production.yaml`) are NOT in this list and are
untouched (verified: `git diff f3f1439603 HEAD --stat` on those three shows
only our own post-merge backport changes, and no file here edits them).

| File | Decision | One-liner |
|---|---|---|
| `actions/build-image/action.yml` | theirs + our preview URL | Upstream evolution (dd_api_key input, Datadog build-args + front-sse sourcemaps, Bake dual-target front build, PUSH_LATEST restructure, canary handling removed, custom-models fallback `{"version":2,...}` which the merged `CustomModelsFileSchema` z.literal(2) REQUIRES — ours' v1 fallback would fail zod). Only rebrand-back: preview URL restored to `${CF_BRANCH}--uday.prossimatech.com` (theirs' `app.preview.` subdomain is a mechanical rebrand that doesn't exist in our DNS). Dormant for us (GCP path; our real build is build-aws.yml which references this action in comments only). |
| `workflows/build-canary-image.yml` | DELETED | Upstream deleted it (log: `UD`); only reference left is a build-aws.yml COMMENT (grep-verified no `uses:` anywhere). |
| `workflows/deploy.yml` | theirs wholesale | Upstream's regions→cells refactor, front-collab component, `actions: read`, sandbox-img-verify (exists on branch), short_sha from env not checkout. All referenced local actions/workflows exist. Dormant for our AWS deploys; depot_region default changes us→eu (upstream's, accepted — dormant). |
| `workflows/build-uday-sandbox.yml` | keep OURS | Upstream's ONLY changes are the push+`check-changes` dorny paths-filter trigger refactor and a `@Uday/pod` comment casing — trigger-filter changes are explicitly out of bounds; our PR-only + concurrency + timeout-45 machinery stands. |
| `workflows/build-and-test-connectors.yml` | ours + native postgres services | Theirs' runner-managed `services: postgres` block (mirror.gcr.io/postgres:14.13, pg_isready health check, same db/creds/port 5433) replaces the retired EXTERNAL `dust-tt/postgresql-action` — upstream's own change here, and it removes a dust-tt dependency. Kept ours: triggers, concurrency, timeouts, ci:full gate, DB_SSL=disable, cleanup step (its own docs: services containers are runner-managed; sweep is a no-op belt). NOT taken: i18n job (see UNRESOLVED-1), node 24.14.0 pin (our setup-node-deps default + .nvmrc = 24.16.0), lingui/i18n paths additions (trigger filters). |
| `workflows/build-and-test-front.yml` | ours + one env | Took theirs' `NODE_OPTIONS: "--trace-deprecation"` on the test job (pure diagnostic). NOT taken (their-infra we consciously differ on): 6-shard matrix (ours 3), apt sandbox install (ours sandbox-tools action — documented apt-mirror blackhole fix), oxlint frame-lint globals, lint-job split with i18n:check, trigger/path changes, cleanup/timeout removals. `dust-tt/postgresql-action` stays here AND in front-api — identical in theirs (upstream kept it there; only connectors was migrated). |
| `workflows/build-and-test-front-api.yml` | ours + swagger/bundled-deps | Took theirs' swagger check extended to `routes/swagger-private.json` (file exists on branch) and new `npm run check:bundled-deps` step (script exists in front-api/package.json). Rest as connectors (triggers, 8-shard, sandbox-tools, DB_SSL, cleanup, timeouts all ours). |
| `workflows/format-check.yml` | keep OURS | Theirs is the oxlint/oxfmt world ("Format/lint checks (oxc)", test:oxlint-plugin) — our tree runs Biome (package.json has format/test:grit scripts, no test:oxlint-plugin; current workflows grep biome only). See UNRESOLVED-3. |
| `workflows/deploy-spa.yaml` | ours + sourcemap pair | Took theirs' coupled pair: `BUILD_SOURCEMAPS: ${{ github.ref_name == 'main' }}` + heap 8192 (merged front-spa/vite.config.ts reads BUILD_SOURCEMAPS — ours ran sourcemaps always at 6144). Kept ours: `prossima` env option + `skip_slack` input (our no-Slack-secrets reality), our preview URLs, `--release-version=${{ github.sha }}`. |
| `.github/BUG_REPORT_GUIDELINES.md` | keep OURS | Theirs' only change points marketing docs at `uday.prossimatech.com/docs` — a path our Hostinger static site does not serve. |

All 8 YAML files re-validated with `yaml.safe_load` after editing (AGENTS.md
gotcha class).

## 2. front/components (27 files)

Pattern confirmed by oracle + import sweep: theirs = upstream's lingui/cells/
locale/TopBanners evolution and the merged tree's dependency set already
follows it; ours was pre-merge stale (12 errors in the two labs pages alone).

Taken THEIRS (24) — each then brand-swept (0 dust/uday.tt/wrong-domain
bytes; JoinPage's uday.prossimatech.com terms links match ours) and
import-swept (every `@app/...`/`@marketing/...` import resolves in the
current tree; lingui already used by resolved files e.g. FairUsageModal;
SparkleLocaleProvider exists):

| File | Why theirs |
|---|---|
| `pages/workspace/model_providers/RegionalModelsOnlyToggle.tsx` | Region→Cell model (useRunsOnRegionalHosting + CellContext), lingui MessageDescriptor config; ours errored on merged PageHeader (3). REGIONAL_MODELS_ONLY_TOGGLE_CONFIG de-exported — zero external consumers. |
| `pages/email/ValidationPage.tsx` | lingui Trans; UdayLogoSquare now from sparkle (exists); ours' PRODUCT_NAME hardcode replaced by theirs' literal "Uday" (brand-correct). |
| `pages/onboarding/InviteChoosePage.tsx` | CellContext + lingui + ActiveRoleType; ours errored (2). |
| `pages/onboarding/JoinPage.tsx` | LocaleSync, useFormatErrorDescription, GetJoinResponseBody typing, 404-on-unknown-workspace rework; ours errored (2). |
| `assistant/conversation/interactive_content/PublicInteractiveContentHeader.tsx` | FrameBetaChip + hasFrameFunctions + signed-in logo link goes to app not marketing. |
| `onboarding/ProfileOnboardingSteps.tsx` | PronounPresetChips, locale picker (types/locale), MAX_USER_PRONOUNS_LENGTH; exports JOB_TYPE_LABELS that the already-resolved MemberDetails needs. |
| `pages/MaintenancePage.tsx` | lingui maintenance-code map rework. |
| `pages/builder/skills/CreateSkillPage.tsx` | Custom404 + useWorkspacePermissions gate + lingui title. |
| `pages/onboarding/LoginErrorPage.tsx` | componentized LoginErrorMessage + lingui. |
| `pages/share/EmailVerificationFlow.tsx` | useFormatErrorDescription + lingui; ours errored (3). |
| `sparkle/AppContentLayout.tsx` | TrialBanner/SubscriptionEndBanner → TopBanners (exists). |
| `sparkle/OnboardingLayout.tsx` | lingui title + Pick<LightWorkspaceType,"name"> narrowing. |
| `pages/onboarding/VerifyPage.tsx` | formatNumber + plural + lingui; ours errored (3). |
| `assistant/conversation/ConversationLayout.tsx` | BlockedActionsProvider, children-based ConversationSidePanelContainer; ours errored (3) on the old prop shape. |
| `pages/builder/skills/EditSkillPage.tsx` | RedactedSkillMessage + lingui title. |
| `pages/builder/skills/ManageSkillsPage.tsx` | Full upstream rewrite onto manageTracking/FilterPanel/SkillSearchTable (927 diff lines); ours referenced 4 modules/exports that no longer exist (8 errors) incl. flag `admin_governance_skill_publication` absent from the merged flag union. Ours' one `--suppress` biome marker drops with it — the check-bulk-suppressions workflow only blocks NET-NEW markers (shrinkage allowed). |
| `pages/pod/PodLayout.tsx` | BlockedActionsProvider + lingui title. |
| `pages/onboarding/NoWorkspacePage.tsx` | datadogLogs + config-driven CTA + lingui; ours errored (2). |
| `pod/tasks/AddTaskComposer.tsx` | merged utils dropped MANUAL_ADD_TASK_PLACEHOLDER (ours errored); theirs' slimmer composer. |
| `.../project_tasks/useProjectTasksPanelState.ts` | compareStrings grouping; ours used flag `pod_default_agent` absent from merged union (errored). |
| `.../project_tasks/projectTasksPanelTypes.ts` | drops GroupedTasksByAssignee (zero consumers, grep-verified) and PodTaskPriority typing; consumer PodTasksPanelContext (resolved elsewhere) matches theirs' export set. |
| `pod/tasks/TaskSubComponents.tsx` | timeAgoFrom moved to lib/client/relative_time (ours' lib/utils import errored); drops POD_MANAGER_AGENT_SID usage. |
| `pod/tasks/TaskOverflowMenu.tsx` | priority-menu removal consistent with the task-model changes above. |
| `poke/pages/KillPage.tsx` | DegradedModelsDialog + cells chips + usePokeDegradedModels (all exist); ours errored (3). |
| `WorkspacePicker.tsx` | **keep OURS** — our 4e21468f82 "make org workspace switches instant": non-SSO-enforced org workspaces open directly `/w/${sId}/` instead of the AuthKit round trip (seconds on our WorkOS-hosted login). Theirs always routes through `/api/workos/login?organizationId=`. Ours compiles clean (0 oracle errors); theirs' lingui/narrowing not taken. See UNRESOLVED-5. |
| `pages/workspace/labs/LabsPage.tsx` | **DELETED** — upstream deleted the labs feature; ours referenced `@app/components/labs/FeatureAccessButton` + `@app/types/labs` which do not exist on the merged tree (3 errors). Zero references repo-wide. |
| `pages/workspace/labs/TranscriptsPage.tsx` | **DELETED** — same (9 errors). |

## 3. sparkle/src (13 files) — keep OURS, zero writes

The 12 `logo/uday/*.tsx`: theirs carries upstream's dust-confetti logo ART
(#FFAA0D/#E2F78C/#FFC3DF/#418B5C/#E14322 paths — the T3 transform renamed
identifiers but cannot redraw art); ours is the real Uday mark (#0A66C2).
Component APIs are byte-identical (same `const Svg... = (props:
SVGProps<SVGSVGElement>)` shape, same export names, same index re-exports)
so keeping ours is drop-in for every merged consumer; the branch's
`logo/uday/index.ts` already matches. `SpinnerBrand.tsx`: absent in theirs
(our component) — kept.

## 4. front/public + marketing/public (40 files) — our assets win, zero writes

- 17 front/public + 23 marketing/public entries: 36 are ABSENT-in-ours (the
  rebrand-era prune of dust-derived Mono/White/Gray/zip/brand-sheet assets) —
  prunes stand (log class DU/UA); restoring any would ship upstream's dust
  art under uday names.
- 4 present-and-differing binaries kept ours: `Uday_LogoSquare.svg` +
  `Uday_Logo.png` (front/public/landing/logos/uday) and
  `systemavatar/uday_avatar_full.png` — all three are live-referenced
  (mcp_server/server.ts, workspace_branding/paths.ts, email templates,
  types/assistant/avatar.ts, useSetupNotifications) and ours are the real
  brand mark. (`Uday_LogoSquare.png` likewise.) See UNRESOLVED-2 for the one
  page that still points at pruned files.

## 5. x/ + marketing/components (3 files)

- `x/henry/uday-apply/src/index.ts`: keep OURS — theirs' regex domain is
  `uday.tt`, a half-applied transform artifact; ours matches
  `uday.prossimatech.com`.
- `x/henry/uday-hive/tests/lib/shell.test.ts`: keep OURS — theirs deletes our
  four `biome-ignore lint/suspicious/noTemplateCurlyInString` comments which
  our Biome format-check needs.
- `marketing/components/home/LandingLayout.tsx`: THEIRS + our biome-ignore
  header restored. Theirs is the real functional evolution (session-replay
  consent via CookieBanner modes + UDAY_SESSION_REPLAY_CONSENT, LogoListsProvider
  Contentful logo bars, SkipLandingPrompt, workos returnTo login link, Button
  not LegacyButton) with every dependency present on the branch (CookieBanner
  new API, LogoListsContext, SkipLandingPrompt, logo_bars, session_replay lib,
  FooterNavigation onOpenCookieSettings). Ours-only bits dropped: the
  AnnouncementBanner usage (upstream retired it; the component file remains,
  now unreferenced — UNRESOLVED-6) and the inline old CookieBanner. Our
  `// biome-ignore-all lint/plugin/noNextImports` header re-added because
  theirs imports next/head/router/script and our biome.json loads the
  noNextImports grit plugin.

## UNRESOLVED

1. **i18n CI checks not wired** — upstream added `npm run i18n:check` jobs
   (connectors i18n job, front lint job) but the merged ROOT package.json has
   ZERO i18n scripts (resolved to ours elsewhere), so those jobs would fail
   every run. Lingui infra is half-present (lingui.config.ts,
   scripts/i18n/action.yml, lingui imports in resolved components). Deciding
   packet: whoever owns package.json scripts (i18n:extract/check) — then the
   two job blocks from theirs can be lifted in verbatim.
2. **marketing brand-resources page dead links** —
   `marketing/pages/home/brand-resources.tsx` (resolved in another packet,
   linked from menu config) references `/static/landing/logos/uday/Uday_Brand_Logo.zip`
   and `brand_ressources_logos.svg` which stay pruned. Operator call: supply
   real Uday brand assets under that path or drop the page/menu entry. Theirs'
   copies are dust art — NOT restorable.
3. **oxlint/oxfmt migration not absorbed** — `.oxlintrc.json`/`.oxfmtrc.json`
   exist in the tree (merge artifacts) but all scripts/workflows run Biome.
   Upstream's format-check.yml (oxc) is parked until that tooling decision.
4. **deploy.yml / build-image action are upstream-shaped and dormant** — our
   production deploys are build-aws.yml + deploy_gate.sh; the GCP/Depot cells
   machinery will not run here. Kept current-with-upstream to minimize future
   merge friction; depot_region default flipped us→eu (dormant).
5. **WorkspacePicker** kept ours (our auth perf feature); if upstream's
   lingui-ized shape is wanted later, the SSO-direct-open branch logic must be
   ported into it — do not take theirs verbatim.
6. **AnnouncementBanner.tsx orphaned** (upstream-retired usage; file kept on
   branch, zero references) — delete or re-wire per marketing's call.

## Verification evidence

- Entry state: 93/93 CUR=OURS (md5 vs f3f1439603) — matches the packet's
  placeholder premise; exit state: 34 paths in `git status` (31 M + 3 D),
  59 keep-ours unchanged.
- YAML: 8 workflows/actions safe_load OK after edits.
- Imports: python sweep of every `@app/*`/`@marketing/*` import in all 25
  theirs-taken files → ALL RESOLVE (manageTracking is `.ts` not `.tsx`).
- Deletions safe: build-canary referenced only in a build-aws.yml comment;
  Labs/Transcripts pages zero references repo-wide (front, front-spa,
  sparkle).
- Brand: 0 `dust`/`dust-tt`/`uday.tt`/`app.prossimatech` bytes introduced;
  the two remaining `dust-tt/postgresql-action` uses in front/front-api are
  identical in theirs (upstream kept them there; only connectors migrated).
- Oracle accounting: all 16 erroring files in this packet resolved via
  theirs/deletion; classes outside this packet (resources_icons, PodSettingsTab,
  tiptap, sparkle platform logos) untouched.
