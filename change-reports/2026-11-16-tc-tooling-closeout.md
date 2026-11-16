# Change report — TC tooling close-out (upstream-absorb #451)

**Task:** "TOOLING CLOSE-OUT of the upstream-absorb program" — oxlint/oxfmt adoption wiring,
declarative dependency updates, `@Uday/`→`@uday/` frame-runtime unification (T8P4 flag 1),
workos login-screen kill-switch verification (T8P4 flag 2), biome reference sweep.
**Date:** 2026-11-16 · **Branch:** `ws-4/upstream-absorb` · **Worktree:** `/home/dust/dust-upstream-absorb`
**Range:** uncommitted (fixed point `26183fb4c4`) — 99 tracked files, +405 / −1490, plus 2 new
files (`front-api/routes/login_screen.ts`, `docs/upstream-absorb/packets/TC-tooling-closeout.md`).
The −1490 is dominated by the deliberate `.grit/` (29 files) + `biome.json` deletions.
**Companion artifact:** `docs/upstream-absorb/packets/TC-tooling-closeout.md` — the reviewer-facing
packet with the exact npm command sequence, cargo note, and kept-biome list. This report adds the
hunk-level depth.

## What was asked / what was done

Five scopes. (1) The merge had already delivered upstream's oxlint/oxfmt configs, plugin,
lefthook, and editor settings — what was still OURS (biome) was the root package.json
scripts+deps, the format-check CI workflow, the web-session CI lint step, biome.json, and
`.grit/`; all swapped/deleted, with no whole-tree reformat (the install-time `npm run format`
is the gate). (2) Enumerated dependency updates applied declaratively to root + front
package.json (no lockfile edits). (3) The frame-runtime package-specifier casing unified to the
canonical lowercase `@uday/` across 42 files — the capital form was a T3 rebrand-transform
artifact that rode the T8 merge in and could never resolve on Linux. (4) The login-screen kill
switch had not survived — the entire mechanism was absent; all eight sites re-ported from
origin/main. (5) Every remaining biome reference updated or dispositioned (kept list in the packet).

## Walkthrough

### Scope 1 — oxlint/oxfmt wiring

> **`package.json` (root) — scripts block**
>
> ```diff
> -    "format": "biome check --write --error-on-warnings .",
> -    "format:ci": "biome ci --error-on-warnings .",
> -    "format:lefthook": "biome check --write --error-on-warnings --no-errors-on-unmatched",
> -    "format:changed": "biome check --write --error-on-warnings --changed",
> -    "test:grit": "command -v grit >/dev/null 2>&1 || … && grit patterns test",
> +    "lint": "oxlint sdks/js viz extension cli/uday-cli firebase-functions sparkle connectors front-spa front front-api marketing cli/uday-sandbox/functions-runner cli/uday-sandbox/pod web-session",
> +    "lint:fix": "oxlint --fix …(same list)…",
> +    "format": "oxfmt --write '**/*.{js,jsx,ts,tsx,css,scss}'",
> +    "format:check": "oxfmt --check '**/*.{js,jsx,ts,tsx,css,scss}'",
> +    "format:ci": "npm run lint && npm run format:check",
> +    "format:lefthook": "oxfmt --write --no-error-on-unmatched-pattern",
> +    "test:oxlint-plugin": "node --test oxlint-plugins/uday.test.mjs",
> ```
>
> **Code:** lint/format now drive oxlint/oxfmt binaries resolved from the new devDeps; lefthook's
> pre-existing `oxfmt` hook (`npm run format:lefthook -- {staged_files}`) and `oxlint` hook
> (`npx oxlint {staged_files}`) finally have backing scripts.
> **Logic:** mirrors upstream #34057's script set with our rebranded path names; `web-session` is
> appended to the lint lists so the downstream-only package keeps the coverage its old biome CI
> step provided. `format:changed` is dropped (biome `--changed` has no oxfmt counterpart; the
> changed-files CI gate replaces it).
> **Technical:** `format:ci` composes lint+format-check so one script remains the CI contract.

> **`package.json` (root) — devDeps / packageManager / overrides**
>
> ```diff
> -    "@biomejs/biome": "2.5.1",
> -    "@getgrit/cli": "0.1.0-alpha.1743007075",
> -    "knip": "^5.80.0",
> +    "@lingui/cli": "6.4.0",  "@lingui/conf": "6.4.0",  "@lingui/format-po": "6.4.0",
> +    "knip": "^6.38.0",
> +    "oxfmt": "0.71.0",  "oxlint": "1.86.0",
> ```
> plus `"packageManager": "npm@11.11.0"` → `"npm@11.19.0"`, override `"undici": "^7.24.0"` →
> `"^8.11.2"`, and the added `"@elastic/transport": { "undici": "^6.29.0" }` sub-override.
>
> **Code:** removes the biome+grit toolchain, adds the oxc one at upstream's exact pins.
> **Logic:** knip 6 and npm 11.19.0 are program items; the lingui pins give root `lingui.config.ts`
> real resolvable imports (today the worktree resolves them through a symlink shim).
> **Technical:** the `@elastic/transport` sub-override is upstream's paired carve-out — forcing
> undici ^8 repo-wide without it breaks transport's resolution; taking one half only would be a
> latent install failure. Lockfile untouched; the reviewer's `npm install` rewrites it.

> **`biome.json` + `.grit/` (29 files) — deleted**
>
> **Code:** the biome config and all gritql patterns are gone from the tree.
> **Logic:** upstream deleted both in #34057; every pattern lives on as a rule in
> `oxlint-plugins/uday.mjs` (verified: noUnverifiedWorkspaceBypass, enforceClientTypesInPublicApi,
> noNextImports, nextjsPageComponentNaming all present), so `.grit` has no consumer.
> **Technical:** deleting them before the reviewer's install means a stale `npx biome` fails
> loudly instead of silently formatting with defaults — the failure mode `x/daph/co-edition/WORK.md`
> warns about.

> **`.github/workflows/format-check.yml` — engine swap, structure kept**
>
> ```diff
> -name: Format/lint checks (Biome)
> +name: Format/lint checks (oxc)
>      paths: …
> -      - biome.json
> -      - "**/biome.json"
> -      - "biome-plugins/**"
> -      - ".grit/**"
> +      - .oxlintrc.json
> +      - .oxfmtrc.json
> +      - "oxlint-plugins/**"
> ```
> the changed-files step's inner loop:
> ```diff
> -            if ! out=$(npx biome ci --error-on-warnings -- "${batch[@]}" 2>&1); then
> -              if grep -q "No files were processed" <<<"$out"; then … continue; fi
> +            if ! out=$(npx oxlint -- "${batch[@]}" 2>&1); then … fail=1; continue; fi
> +            if ! out=$(npx oxfmt --check --no-error-on-unmatched-pattern -- "${batch[@]}" 2>&1); then … fail=1; continue; fi
> ```
> and `GritQL Plugin Tests: npm run test:grit` → `Lint Plugin Tests: npm run test:oxlint-plugin`.
>
> **Code:** PR runs lint+format-check per 200-file batch against origin/main's diff; the weekly
> schedule/dispatch still runs the full-repo `npm run format:ci`.
> **Logic:** our cost-program hardening (PR-only triggers, drift backstop, batching after the
> live 3,272-file argv failure, concurrency cancel, 20-min circuit breaker) is preserved verbatim —
> only the engine changed.
> **Technical:** the biome-specific "No files were processed" vacuous-pass grep is dropped —
> oxfmt's `--no-error-on-unmatched-pattern` and oxlint's exit-0 cover that class natively; the
> candidate extension filter drops `json` (oxlint doesn't lint JSON; oxfmt's script glob doesn't
> include it) so a JSON-only diff passes vacuously instead of erroring.

> **`.github/workflows/build-test-web-session.yml`**
>
> ```diff
> -      - name: Lint (biome)
> -        run: npx biome check web-session/
> +      - name: Lint (oxlint) + format check (oxfmt)
> +        run: |
> +          npx oxlint web-session/
> +          npx oxfmt --check web-session/
> ```
>
> **Code/Logic/Technical:** the last biome invocation in CI; both tools read the root configs
(`.oxlintrc.json` has no web-session ignore), preserving the old gate's scope. web-session files
are biome-formatted, so `oxfmt --check` may fail here first — that is the gate doing its job;
`npm run format` rewrites them at install time.

> **`dockerfiles/{front,connectors,web-session}.Dockerfile`** — `npm install -g npm@11.11.0` →
> `npm@11.19.0` (the other four Dockerfiles and `setup-node-deps` were already 11.19.0).
> **Code:** image-build npm pin aligned with `packageManager`. **Logic/Technical:** keeps
> lockfile generation on the same npm major/minor everywhere; next image build picks it up.

### Scope 2 — dependency updates (`front/package.json`, declarative)

Bumps: `undici` ^8.11.2, `uuid` ^11.1.1 (+ `@types/uuid` removed from devDeps — uuid 11 ships
types; keeping the ^9 stub would shadow them), `@anthropic-ai/sdk` ^0.131.0, `date-fns` ^4.1.0.
Additions (deps): `@date-fns/tz` ^1.5.0, `cldr-core` ^48.2.0 (both imported by
`front/lib/api/actions/servers/outlook/rendering.ts`; @date-fns/tz also by date_utils/timezone/
activation_scheduler), `@lingui/core`/`@lingui/react` 6.4.0 (imported across front/lib +
components; today they resolve only through the node_modules symlink shim), `yjs` ^13.6.33,
`@hocuspocus/provider` ^4.7.0, `@tiptap/y-tiptap` ^3.0.9 (collab editing: `front/lib/api/collab/*`,
`front/hooks/useCollabConnection.ts`, editor document files). devDeps additions:
`@hocuspocus/server` ^4.7.0, `@lingui/babel-plugin-lingui-macro`/`@lingui/cli`/`@lingui/format-po`
6.4.0 — mirroring upstream's exact regular/dev placement. All import justifications were grep-
verified in the merged tree (listed in the packet). Out-of-scope remainder of the front/package.json
kept-ours delta (tiptap ^3.31 family, marked ^17, jose, tar, re2-wasm, protobufjs,
@elastic/elasticsearch, root tsx, three more overrides) is enumerated for the T9/T10 reviewer in
the packet — deliberately NOT taken here.

### Scope 3 — `@Uday/` → `@uday/` unification (42 files, one mechanical hunk class)

Sed-level text replacement `@Uday/` → `@uday/` across 29 code files, 4 asset/rule files
(incl. the load-bearing `frame-rules.cjs` `node.source.value !== "@uday/react-hooks"` check and
`upsert_pod_package_to_sandbox.sh`'s `REMOTE_PATH=/opt/npm-global/lib/node_modules/@uday/pod`),
3 living READMEs, 6 seed `.txt` sources. **Code:** every frame-runtime module specifier, scope-map
key, typegen fixture, skill instruction, and pod self-import now uses lowercase.
> **Logic:** canonical proof — upstream original 851fba0b73 was uniformly `@dust/pod`; the capital
> `@Uday/` is a T3 rebrand-transform artifact; our fork's live image lineage installs
> `@uday/pod` v0.1.0 (`pod/package.json` name, `bun.lock`, `POD_PACKAGE_NAME`, ECR-built
> uday-base 0.8.61). npm/bun scopes are case-sensitive on Linux: capital specifiers could never
> resolve — e.g. `pod/context.test.ts` imported `@Uday/pod` while sibling `pod/index.test.ts`
> imported `@uday/pod` (the split inside one directory was itself the artifact), and
> `extract_tool_calls.ts`'s `moduleSpecifier.text !== "@Uday/pod"` check would silently miss
> lowercase-written frames.
> **Technical:** the live render path (`VisualizationWrapper.tsx`, kept-ours) keyed `@uday/*`
> while merged typegen (`frame-runtime-scope.ts` via `runtime.ts`) keyed `@Uday/*` — frames typed
> against one map would 404 on the other at render; unifying removes the divergence. The
> `@Uday` agent-mention in `x/daph/co-edition/README.md:76` (no slash) is deliberately untouched;
> historical packets/change-reports keep the capital form as the record of the finding.

### Scope 4 — kill switch re-port (8 files)

> **`front/lib/api/config.ts`** — `isLoginScreenEnabled()` re-added after `isZohoLoginEnabled`
> (env `LOGIN_SCREEN_ENABLED === "true"` via `EnvironmentConfig.getOptionalEnvVariable`;
> absent = off), with a provenance comment naming the T8P4 flag-2 re-port.
> **Code:** boolean config getter like its siblings. **Logic:** default-OFF gate for the in-app
> sign-in screen + first-login plan selection (PR #442); the merge base predated it, so the T8
> merge silently dropped it. **Technical:** optional env — boot does not require the variable;
> flipping it needs front-api + front-workers task-def env + roll (per the origin/main comment).

> **`front-api/routes/login_screen.ts`** — NEW file: public `GET /api/login-screen` →
> `{enabled: boolean}` (hono app, `@ignoreswagger`).
> **Logic:** the SPA's runtime toggle — one server flag decides whether /signin renders; no SPA
> re-upload needed to flip. **Technical:** unauthenticated by design (a boolean, leaks nothing);
> returns 200 always so transport failures default to rendering (availability-first).

> **`front-api/app.ts`** — `import { loginScreenApp }` + `apiApp.route("/login-screen", …)`
> registered before `/login`. **Technical:** distinct prefixes, no Hono shadowing; placement
> mirrors origin/main.

> **`front-api/routes/workos/[action].ts`** — handleLogout default target:
> ```diff
> -    : "/signin";
> +    : config.isLoginScreenEnabled()
> +      ? "/signin"
> +      : config.getStaticWebsiteUrl();
> ```
> **Logic:** logout lands on the in-app screen only when the feature is live; otherwise the
> pre-feature marketing-site behavior. **Technical:** `/signin`'s route only exists in the
> matching SPA bundle — redirecting there without it is a 404, hence the gate.

> **`front/lib/api/login.ts`** — plan-selection redirect for fresh workspace creators now
> `if (isFirstLogin && targetFlow === "created" && config.isLoginScreenEnabled())`.
> **Logic:** post-merge this was UNCONDITIONAL — the one real behavior regression found: every
> new-workspace first login would redirect to a plan screen whose route the current SPA bundle
> may not carry. **Technical:** gate restores the pre-feature `/welcome` shape by default.

> **`front/lib/iam/workspaces.ts`** — `FeatureFlagResource.enable(refreshedWorkspace,
> "prepaid_packs_razorpay")` wrapped in `if (config.isLoginScreenEnabled())` (+ `config` import
> added). **Logic:** the flag exists to power the plan screen's purchase rail; gating it with the
> screen keeps new workspaces at their pre-feature shape when the feature is off. **Technical:**
> this SUPERSEDES T7's ungated re-application — T7 applied the base-era block before the kill
> switch existed on main; flagged in the packet for reviewer awareness. With the switch off,
> workspaces created meanwhile lack the flag; enabling the screen later does not backfill it
> (accepted: the rail's global default is OFF and purchases fail honestly server-side).

> **`front/components/pages/onboarding/SignInPage.tsx` + `.test.tsx`** — the runtime consult
> re-ported verbatim from origin/main (`clientFetch("/api/login-screen")`, `screenEnabled`
> state, spinner gate, bounce to WorkOS-hosted login preserving returnTo/screenHint, catch →
> render). The test file taken wholesale from origin/main (+95/−12: bounce/availability tests).
> **Technical:** `useEffect` cleanup guards setState-after-unmount; `window.location.replace`
> (not href) so the disabled bounce doesn't pollute history.

### Scope 5 — biome sweep (12 files)

> **4 bulk-marker files** (`UdayAppSection.tsx`, `WebhookEditionFilters.tsx`,
> `RenameFileDialog.tsx`, `PodConversationsTab.tsx`) — the
> `// biome-ignore lint/correctness/noUnusedImports: ignored using \`--suppress\`` marker AND the
> unused `React,` default import removed (verified zero `React.` usages per file).
> **Logic:** the marker is the bulk-suppression debt the check-bulk-suppressions workflow polices
> ("shrink, never copy"); deleting it with the unused import is the demanded fix, and it
> pre-empts the noUnusedReactImport rule (#34057 added it precisely for this pattern).
> **8 suppression conversions** to `// oxlint-disable[-next-line] uday/<rule> -- reason` —
> `front/types/user.ts` (enforceClientTypesInPublicApi, guards OUR WorkOSOrganizationType client
> import in types/), `front/scripts/backfill_uday_wire_types.ts` (noUnverifiedWorkspaceBypass,
> bypass verified above it), 3× marketing `nextjsPageComponentNaming`, 3× marketing
> `noNextImports` (biome-ignore-all → file-level `oxlint-disable`). Rule names verified present
> in `oxlint-plugins/uday.mjs`; three probe files lint clean under the symlinked oxlint.
> **Prose:** `feature_flags_sdk_parity.ts` "biome boundary rule" → "lint boundary rule";
> `SETUP.md` dev recipe → `npm run format` + `npm run lint`.
> **Kept** (full table in the packet): package-lock.json (regenerated by install),
> check-bulk-suppressions.yml (verbatim upstream — the marker text IS the feature),
> .git-blame-ignore-revs, AGENTS.md/change-reports/packets/.scratch (historical records),
> scripts/rebrand-uday.py + map (executed T1/T3 tooling), 0001-*.patch, x/ scratch (excluded
> from both tools), and one inteGRITy grep false-positive.

## Architecture impact

```mermaid
flowchart LR
  subgraph gates["Lint/format gates (after TC)"]
    LH[lefthook pre-commit<br/>oxfmt + oxlint hooks] --> RS[root package.json<br/>format / lint / test:oxlint-plugin]
    FC[CI format-check.yml<br/>PR: batched oxlint+oxfmt vs origin/main<br/>weekly: full npm run format:ci] --> RS
    WS[CI build-test-web-session.yml<br/>oxlint + oxfmt web-session/] --> RS
  end
  RS --> OC[oxlint 1.86.0 + oxfmt 0.71.0<br/>+ oxlint-plugins/uday.mjs]
  RS --> LING["@lingui/* 6.4.0 real deps<br/>(replaces node_modules shim)"]
```

```mermaid
flowchart LR
  subgraph loginscreen["LOGIN_SCREEN_ENABLED (default off)"]
    CFG[config.isLoginScreenEnabled] --> LS["GET /api/login-screen"]
    LS --> SPA[SignInPage consult<br/>enabled? render : bounce to WorkOS]
    CFG --> WO[workos logout target<br/>signin vs marketing site]
    CFG --> LOGIN[login.ts planSelection gate]
    CFG --> WS2[workspaces.ts<br/>prepaid_packs_razorpay seed]
  end
```

Layers touched: developer toolchain (root package.json, lefthook consumers, CI gates, editor
configs already oxc), the frame-runtime contract (specifier casing is now single-valued end to
end: instructions → typegen → render map → sandbox-installed package), and the auth/session
surface (kill switch restores an env-gated feature boundary across front-api routes, login
redirects, workspace seeding, and the SPA).

## Pros and cons

**Pros** — lint/format engine matches upstream exactly (future absorbs stop carrying tooling
conflicts); CI keeps the cost-program hardening; web-session stays covered; the frame-runtime
split (a would-be runtime 404 class) is eliminated; the kill switch removes a silent unconditional
plan-selection redirect; bulk-suppression debt shrinks by four; every remaining biome reference has
a named disposition.

**Cons** — (a) `front/package.json` still diverges from upstream beyond the enumerated set
(tiptap/marked/jose/… — deliberate, packet-listed for T9/T10); (b) `oxfmt --check` on
biome-formatted downstream files (web-session first) will fail until the one-shot
`npm run format` runs — that churn lands in the reviewer's reformat commit, not here;
(c) the workspace.ts gate supersedes a recorded T7 decision (documented, needs reviewer sign-off);
(d) probes ran under oxlint 1.68 (symlink farm), not the pinned 1.86.0 — final authority is the
reviewer's installed run; (e) root `tsx` ^4.21.0 and three upstream overrides not taken (out of
enumerated scope).

## Risks & follow-ups

1. Reviewer MUST run the packet's npm sequence (rm -rf node_modules first — the worktree's is a
   symlink farm into /home/dust/dust; installing through it would write into the other checkout).
2. `cargo update` owed in core/, cli/uday-sandbox/, egress-proxy/ (T8P2 union manifests).
3. If the plan screen ships before LOGIN_SCREEN_ENABLED is flipped ON, fresh creators get /welcome
   (pre-feature shape) — intended; workspaces created while OFF never get the razorpay flag at
   creation (accepted, see walkthrough).
4. oxlint 1.86 vs 1.68 rule drift: the converted `uday/<rule>` disables parsed clean under 1.68;
   the installed 1.86 run is the authority.
5. `.grit/` deletion assumes no external automation references it — none found in the tree.

## Verification (run within the stated constraints)

- `npx oxlint --version` → `Version: 1.68.0` (symlink-farm resolution; pin is 1.86.0 via install).
- Single-file probes: `npx oxlint front/types/user.ts` → `0 warnings and 0 errors`;
  `npx oxlint marketing/pages/home/support.tsx front/components/file_explorer/RenameFileDialog.tsx`
  → `0 warnings and 0 errors on 2 files`.
- `git grep '@Uday/'` → matches only in change-reports/ + docs/upstream-absorb/packets/ (historical).
- `grep -rn 'isLoginScreenEnabled'` → 6 live sites + tests (config def, route, app.ts via route,
  workos ternary, login gate, workspaces gate).
- Python `json.loads` round-trip on both edited package.json files → valid, 2-space indent.
- `git status` → 99 tracked + 2 new files; ZERO files under any migrations/ path; no lockfile
  edits; no `dust` bytes introduced (pre-existing `vnd.dust` MIME literals in
  backfill_uday_wire_types.ts untouched — only its suppression comment converted).
- NOT run (by instruction): npm install, full oxlint/oxfmt over the tree, tsgo, vitest, cargo,
  YAML actionlint (reviewer's lefthook/CI covers it).
