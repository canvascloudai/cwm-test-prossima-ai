# TC — Tooling Close-Out (upstream-absorb #451, pre-T9/T10)

Date: 2026-11-16 · Branch: `ws-4/upstream-absorb` · Worktree: `/home/dust/dust-upstream-absorb`
Scope: oxlint/oxfmt adoption wiring, declarative dep updates, `@Uday/`→`@uday/` frame-runtime
unification (T8P4 flag 1), workos login-screen kill-switch verification (T8P4 flag 2), biome
reference sweep. Per the spec decision (#447): the oxlint/oxfmt swap rides INSIDE the merge.
**No commits, no npm installs, no full lint/tsgo/vitest runs** — the reviewer runs the command
sequence below at merge time. Probes allowed and run: `npx oxlint --version` (resolved 1.68.0
through the node_modules symlink farm; the install pins **1.86.0**) and three single-file lint
probes (all `0 warnings and 0 errors`, confirming the converted disable syntax parses).

---

## 1. oxlint/oxfmt adoption (mirrors upstream #34057)

Already arrived WITH the merge (no action needed, verified): `.oxlintrc.json`, `.oxfmtrc.json`,
`oxlint-plugins/uday.mjs` + `uday.test.mjs`, `lefthook.yml` (oxfmt/oxfmt commands already
oxc-based — zero biome/grit refs remain in it), `.vscode/settings.json` + `.devcontainer`
(oxc extension), `viz/package.json` + `sparkle/package.json` (biome format scripts already
removed), `front/package.json` scripts (no biome-era scripts ever existed there — nothing to
swap), `x/henry/uday-hive/package.json` (own oxlint/oxfmt), `check-bulk-suppressions.yml`
and `main-breakage-notify.yml` (already upstream-shaped).

What TC wired:

| File | Change | Reason |
|---|---|---|
| `package.json` (root) | scripts: biome `format/format:ci/format:lefthook/format:changed` + `test:grit` OUT; `lint`/`lint:fix` (oxlint over the package list, rebranded `cli/uday-cli`/`cli/uday-sandbox/*` paths **+ `web-session`** — downstream-only package, keeps the old biome gate's coverage), `format`/`format:check` (oxfmt), `format:ci` = `lint && format:check`, `format:lefthook` (oxfmt --no-error-on-unmatched-pattern), `test:oxlint-plugin` (`node --test oxlint-plugins/uday.test.mjs`) IN | upstream #34057 script set; `format:changed` dropped (biome `--changed` had no oxfmt counterpart; the changed-files CI gate below replaces it) |
| `package.json` (root) devDeps | `@biomejs/biome` 2.5.1 and `@getgrit/cli` OUT; `oxlint` 1.86.0, `oxfmt` 0.71.0, `@lingui/cli`/`@lingui/conf`/`@lingui/format-po` 6.4.0 IN; `knip` ^5.80.0 → ^6.38.0 | lint engine swap; root lingui CLI pins serve root `lingui.config.ts` (upstream placement) |
| `package.json` (root) | `packageManager`: `npm@11.11.0` → `npm@11.19.0`; overrides: `undici` ^7.24.0 → ^8.11.2 + ADD `"@elastic/transport": { "undici": "^6.29.0" }` | npm 11.19.0 program item; the transport sub-override is upstream's paired carve-out for the undici-8 override — taking one without the other breaks @elastic/transport resolution |
| `biome.json` | DELETED | superseded by `.oxlintrc.json`/`.oxfmtrc.json` |
| `.grit/` (29 files) | DELETED | upstream deleted .grit in #34057; the patterns live on as oxlint plugin rules in `oxlint-plugins/uday.mjs`; with biome.json gone nothing consumes .grit |
| `.github/workflows/format-check.yml` | name → "(oxc)"; path triggers `biome.json/**`/`biome-plugins/**`/`.grit/**` → `.oxlintrc.json`/`.oxfmtrc.json`/`oxlint-plugins/**`; changed-files step now runs `npx oxlint --` + `npx oxfmt --check --no-error-on-unmatched-pattern --` per 200-file batch; full-repo step unchanged (`npm run format:ci`, now lint+format:check); `GritQL Plugin Tests`/`test:grit` → `Lint Plugin Tests`/`test:oxlint-plugin` | OUR hardened structure (PR-only + weekly drift backstop + batching + concurrency + circuit breaker) kept, engine swapped; the biome "No files were processed" vacuous-pass special-case dropped — oxfmt's flag + oxlint's exit-0 cover it |
| `.github/workflows/build-test-web-session.yml` | `Lint (biome): npx biome check web-session/` → `Lint (oxlint) + format check (oxfmt): npx oxlint web-session/ && npx oxfmt --check web-session/` | last biome invocation in CI; web-session also added to root `lint`/`lint:fix` lists |

**Not done by design:** whole-tree reformat — the merge carried upstream's oxfmt formatting for
upstream files; downstream-only files (web-session, our components) may still be biome-shaped.
`npm run format` (oxfmt --write) at install time IS the gate; expect a one-time reformat commit.

## 2. Dependency updates (declarative only — no lockfile edits, no npm runs)

`front/package.json` (all justified by imports verified in the merged tree):

| Entry | Change | Justification |
|---|---|---|
| `undici` | ^7.24.0 → ^8.11.2 | program item; matches connectors + upstream front; root override bumped in tandem |
| `uuid` | ^9.0.0 → ^11.1.1; `@types/uuid` ^9.0.1 REMOVED from devDeps | uuid@11 ships its own types; upstream dropped @types/uuid with the bump |
| `@anthropic-ai/sdk` | ^0.110.0 → ^0.131.0 | program item (0.131.x); front-api already at ^0.131.0 post-merge |
| `date-fns` | ^3.6.0 → ^4.1.0; ADD `@date-fns/tz` ^1.5.0, `cldr-core` ^48.2.0 | outlook rendering gap: `front/lib/api/actions/servers/outlook/rendering.ts` imports cldr-core + @date-fns/tz; `front/types/shared/utils/date_utils.ts`, `front/lib/api/timezone.ts`, temporal activation_scheduler also import @date-fns/tz |
| `@lingui/core` / `@lingui/react` | ADD 6.4.0 (deps); devDeps ADD `@lingui/babel-plugin-lingui-macro`/`@lingui/cli`/`@lingui/format-po` 6.4.0 | **currently shim-linked**: this worktree's `node_modules/@lingui` is a symlink into `/home/dust/dust/node_modules` (the OOM-workaround farm). All imports are real (front/lib, front/components, i18n catalogs). A real `npm install` at merge time replaces the shim — mirrored upstream's exact dep placement (core/react regular, tooling dev) |
| `yjs` ^13.6.33, `@hocuspocus/provider` ^4.7.0, `@tiptap/y-tiptap` ^3.0.9 | ADD deps; `@hocuspocus/server` ^4.7.0 ADD devDeps | collab editing merged in: `front/lib/api/collab/*`, `front/hooks/useCollabConnection.ts`, `front/components/editor/document/*` import them |

Root `package.json`: npm 11.19.0 (`packageManager`), knip ^6.38.0, undici override — see §1 table.
Dockerfiles: `dockerfiles/front.Dockerfile`, `dockerfiles/connectors.Dockerfile`,
`dockerfiles/web-session.Dockerfile` `npm@11.11.0` → `npm@11.19.0` (the other four were already
11.19.0). `.github/actions/setup-node-deps/action.yml` already 11.19.0.

**Observed but OUT of TC scope** (for the T9/T10 reviewer — front/package.json kept-ours across
the merge still diverges from upstream beyond the enumerated set): tiptap ^3.19→^3.31 family,
`marked` ^17, `jose`, `tar`, `re2-wasm`, `protobufjs`, `mdast-util-from-markdown`, `peggy`,
`pseudolocale`, `@elastic/elasticsearch`, `@grpc/grpc-js`, `@opentelemetry/sdk-trace-node`,
`@types/mdast`, root `tsx` ^4.21.0, and the `dd-trace`/`@novu/framework`/`@google-cloud/storage-transfer`
overrides. Full delta: `git diff a23e5bef54 -- front/package.json package.json`.

### Exact npm command sequence for the reviewer

```bash
cd <repo root>   # the real checkout that will run CI — NOT the symlink-farm worktree
# node_modules in the absorb worktree is a symlink farm into /home/dust/dust's install
# (the npm-ci-OOM workaround). A real install must start clean so nothing writes through links:
rm -rf node_modules
npm install                      # single root lockfile covers ALL workspaces incl. front (no front lockfile exists);
                                 # regenerates package-lock.json, installs oxlint 1.86.0/oxfmt 0.71.0/knip 6,
                                 # REAL @lingui 6.4.0 (shim replaced), applies undici ^8.11.2 override
npm run -w sdks/js build         # dist/ needed by dependents/tests (AGENTS.md gotcha)
npm run -w sparkle build         # same
npx lefthook install             # re-pin pre-commit hooks to the swapped lefthook.yml
npm run format                   # oxfmt --write — THE one-shot format gate (expect a reformat commit)
npm run lint                     # oxlint over the full package list
npm run format:check             # oxfmt --check (CI parity)
npm run test:oxlint-plugin       # node --test oxlint-plugins/uday.test.mjs
```

No separate front install exists to run (npm workspaces hoist; front has no lockfile).

### Cargo note

T8P2 made `Cargo.toml`/`Cargo.lock` a UNION in all three cargo projects (`core/`,
`cli/uday-sandbox/`, `egress-proxy/`). **`cargo update` (or at minimum `cargo check`) is owed in
each at merge time** to converge the locks with the union manifests — no cargo runs in TC.

## 3. `@Uday/` vs `@uday/` frame-runtime unification (T8P4 flag 1) — DONE

Canonical: **`@uday/` (lowercase)**. Proof chain: upstream original (851fba0b73) was uniformly
lowercase `@dust/pod`; the T3 rebrand transform mechanically produced the capital `@Uday/`
artifact in the rebranded base; OUR fork pinned `@uday/pod` v0.1.0 in the E-series image lineage
(`pod/package.json` name, `pod/bun.lock`, `POD_PACKAGE_NAME="@uday/pod"`, installed at
`/opt/npm-global/lib/node_modules/@uday/pod`); npm/bun scope resolution is case-sensitive on
Linux — capital specifiers cannot resolve against the installed package. The split was live-visible:
`viz/app/components/VisualizationWrapper.tsx` (the render path, ours) keyed scope maps on
`@uday/slideshow/*` while the merged `viz/app/lib/frame-runtime-scope.ts` (fed to typegen by
`viz/lib/frame-runtime-types/runtime.ts`) keyed `@Uday/*` — frames typed against one map would
miss the other.

Text-only `@Uday/` → `@uday/` across **42 files** (29 code: functions-runner + pod self-imports
— `pod/*.test.ts` imported `@Uday/pod` while `pod/index.test.ts` imported `@uday/pod`, the
clearest artifact — `front/lib/api/frames/extract_tool_calls.ts`'s load-bearing
`moduleSpecifier.text !== "@uday/pod"` check, instructions_v2/frames_v2 skill texts, viz
frame-runtime maps; 4 asset/rule files incl. `frame-rules.cjs`'s `!== "@uday/react-hooks"` check
and `upsert_pod_package_to_sandbox.sh`'s REMOTE_PATH push target; 3 living READMEs; 6 seed
`.txt` sources). Verified: ZERO `@Uday/` remains outside historical docs; the `@Uday` prose
mention in `x/daph/co-edition/README.md:76` ("@Uday can you refine this" — an agent mention,
not a specifier) deliberately untouched; resolution targets all lowercase and mutually
consistent (scope maps, imports list, moduleSpecifier checks, bun.lock name, POD_PACKAGE_NAME).

## 4. workos/[action].ts login-screen kill switch (T8P4 flag 2) — was MISSING, RE-PORTED

The T8P4 packet deferred reconciliation ("reconcile at merge-back"); TC is that close-out.
Finding: the merge did not merely drop the ternary — the ENTIRE mechanism was absent
(the absorb base f3f1439603 predates it; origin/main added it after). `isLoginScreenEnabled`
had zero call sites. Re-ported from origin/main, all sites:

1. `front/lib/api/config.ts` — `isLoginScreenEnabled()` (env `LOGIN_SCREEN_ENABLED`, absent = off) + provenance comment.
2. `front-api/routes/login_screen.ts` — **new file**: public `GET /api/login-screen` → `{enabled}` (the SPA's runtime toggle).
3. `front-api/app.ts` — `loginScreenApp` import + `apiApp.route("/login-screen", ...)` (registered before `/login`).
4. `front-api/routes/workos/[action].ts` — handleLogout default: `isLoginScreenEnabled() ? "/signin" : config.getStaticWebsiteUrl()`.
5. `front/lib/api/login.ts` — planSelection redirect for fresh creators now gated by `config.isLoginScreenEnabled()` (was UNCONDITIONAL post-merge — the silent behavior regression).
6. `front/lib/iam/workspaces.ts` — `FeatureFlagResource.enable(refreshedWorkspace, "prepaid_packs_razorpay")` now inside `if (config.isLoginScreenEnabled())`. **This supersedes T7's ungated re-application** — T7 applied the base-era block before the kill-switch mechanism existed on main; origin/main's gate is the newer operator intent (the flag is only consumed by the plan screen the switch gates). Flagged here for the reviewer's awareness.
7. `front/components/pages/onboarding/SignInPage.tsx` — runtime consult (`clientFetch("/api/login-screen")`, bounce to WorkOS-hosted login when disabled, spinner while asking, availability-first on fetch failure) — the divergence vs origin/main was exactly this hunk (+52 lines).
8. `front/components/pages/onboarding/SignInPage.test.tsx` — taken from origin/main verbatim (kill-switch tests: bounce preserves returnTo/sign-up hint, availability-first, enabled render).

`config` import added to `workspaces.ts` (was absent). All eight sites now match origin/main's semantics.

## 5. Biome sweep — every remaining reference disposition

**Updated by TC** (beyond §1): 4 bulk-marker files
(`UdayAppSection.tsx`, `WebhookEditionFilters.tsx`, `RenameFileDialog.tsx`,
`PodConversationsTab.tsx`) — the `// biome-ignore lint/correctness/noUnusedImports: ignored
\`--suppress\`` markers guarded unused `React` default imports (verified zero `React.` usages);
removed the marker AND the unused `React,` default import — the honest fix the
bulk-suppressions workflow demands (count shrinks). 8 suppression conversions to the oxlint
idiom `// oxlint-disable[-next-line] uday/<rule> -- reason` (rule names verified present in
`oxlint-plugins/uday.mjs`): `front/types/user.ts` (enforceClientTypesInPublicApi),
`front/scripts/backfill_uday_wire_types.ts` (noUnverifiedWorkspaceBypass), 3× marketing
`nextjsPageComponentNaming`, 3× marketing `noNextImports` (biome-ignore-all → oxlint-disable).
`front/lib/actions/mcp_internal_actions/feature_flags_sdk_parity.ts` — "biome boundary rule" →
"lint boundary rule" (prose). `SETUP.md` — dev recipe now `npm run format` + `npm run lint`.

**Deliberately KEPT (with reasons):**

| File(s) | Reason |
|---|---|
| `package-lock.json` | regenerated wholesale by the reviewer's `npm install`; TC does not edit lockfiles |
| `.github/workflows/check-bulk-suppressions.yml` | verbatim-upstream; its "Biome migration" text POLICES the leftover `--suppress` markers (historical marker name is the feature) |
| `.git-blame-ignore-revs` | historical commit descriptions (mass-format commits were named "migrate X to Biome formatting") |
| `AGENTS.md`, `change-reports/`, `docs/upstream-absorb/packets/`, `.scratch/` | historical session/decision records — biome was current when written; rewriting would falsify the record |
| `scripts/rebrand-uday.py`, `scripts/rebrand_uday_map.json` | T1/T3 historical transform tooling, already executed; its `run_biome` only applied when biome existed |
| `0001-Beta-App-Ready-with-chat-features.patch` | historical patch artifact |
| `x/daph/co-edition/WORK.md`, `x/henry/uday-hive/**` | scratch space (`x/**` excluded from oxlint/oxfmt); uday-hive's own package.json already runs oxlint/oxfmt; WORK.md correctly DESCRIBES the new world |
| `.claude/skills/uday-flavify/.../64-*.md` | false positive — "inte**grit**y" |

Dangerfiles (`front/dangerfile.ts`, `connectors/dangerfile.ts`): zero biome references — clean.

## Verification performed (within constraints)

- `npx oxlint --version` → 1.68.0 (symlink-farm resolution; target pin is 1.86.0 via install).
- Single-file probes on `front/types/user.ts`, `marketing/pages/home/support.tsx`,
  `front/components/file_explorer/RenameFileDialog.tsx` → `0 warnings and 0 errors` (converted
  disable directives parse; note 1.68≠1.86 — final authority is the reviewer's pinned run).
- `git grep '@Uday/'` → only historical docs. No migrations touched. No lockfiles touched.
  No `dust` bytes introduced (pre-existing `vnd.dust` MIME literals in
  `backfill_uday_wire_types.ts` untouched — only its suppression comment converted).
- Python `json.loads` round-trip on both edited package.json files (valid JSON, 2-space indent).
- YAML sanity: format-check.yml and build-test-web-session.yml edited as whole-file/precise
  edits; reviewer should still run `actionlint` (lefthook does, when installed).
