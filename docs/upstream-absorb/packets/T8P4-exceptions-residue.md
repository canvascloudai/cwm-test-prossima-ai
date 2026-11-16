# UA-T8 (#451) PART 4 (final): MANUAL EXCEPTIONS + T1 RESIDUE

Branch `ws-4/upstream-absorb`, worktree `dust-upstream-absorb`, clean tree on
top of 341b470ecb. Ours = `f3f1439603`, theirs = `a23e5bef54` (T3 rebrand of
upstream @ 851fba0b73), merge commit = `5d8edbdde2`. Reading-based verification
only: 3-way md5 state of every file (HEAD vs f3 vs origin/main), `git diff`
hunks, `git log --oneline` per file for supersede attribution, grep sweeps.
No builds, no tests, no installs, nothing committed/pushed.

## Part A — MANUAL-EXCEPTIONS (39 files)

Method: `git show HEAD:<f> | md5sum` vs `git show f3f1439603:<f> | md5sum`.
Result: **37/39 byte-identical to ours (VERIFIED)**, 2 re-resolved by packets
(SUPERSEDED). Exception descriptions below are the ours-side content that the
rebrand script cannot produce — grouped by why.

### A1. Semantic de-branding prose (script cannot choose the replacement noun)

A rename script swaps tokens; it cannot decide that "the dust client" should
become "the client", not "the uday client". These files are ours for their
prose alone (code identical to theirs):

| File | Exception (what stays ours) | Status |
|---|---|---|
| `cli/uday-cli/src/ui/commands/Auth.tsx` | comment "Reset the **client**" (theirs: "the uday client") | VERIFIED |
| `cli/uday-cli/src/ui/commands/NonInteractiveChat.tsx` | comment "Get **the client**" (theirs: "Get uday client") | VERIFIED |
| `core/src/oauth/providers/salesforce.rs` | comment "**our** documented static egress IPs" (theirs: "Uday's documented…") | VERIFIED |
| `front/lib/api/poke/plugins/data_sources/notion_url_sync.ts` | error "Unreachable: Invalid response from **the API**" (theirs: "…from uday API") | VERIFIED |
| `front/lib/models/agent/actions/remote_mcp_server.ts` | hyphenation "Uday**-**configurable input" (theirs: "Uday configurable") | VERIFIED |
| `sparkle/src/lib/avatar/utils.ts` | "extracts emojis … from a **system avatar url**" (theirs: "from a Uday url") | VERIFIED |
| `front/lib/development.ts` | "check if the user is **a super user**" + our role union keeps `builder` | VERIFIED |
| `cli/uday-cli/src/ui/commands/Chat.tsx` | default-agent fallback name `"Uday"` + comment "Auto-select **the default agent**" | VERIFIED |
| `front/lib/resources/app_resource.ts` | "Only **Uday super users** can clone apps" (prose) + `@cc` capability doc comment for `uday_app` | VERIFIED |
| `front/lib/api/assistant/configuration/views.ts` | ours-only view composition (favorite states, global agents, group resource); doc-comment prose ours | VERIFIED |

### A2. getAppUrl() email templates + ours-only email engineering

Hosts must come from config at runtime, never literals — a static rename
cannot know that:

| File | Exception | Status |
|---|---|---|
| `front/lib/notifications/email-templates/_layout.tsx` | logo + preferences links via `${config.getAppUrl()}` (theirs: hardcoded `https://uday.prossimatech.com/...` + lingui `Trans` wrappers); plain-string title/alt | VERIFIED |
| `front/lib/api/email.ts` | ours-only raw-SendGrid scope (`getSgMailClient` export, GitHub deletion email, html-escaper) — theirs split/refactored this file differently | VERIFIED |
| `front/lib/api/assistant/email/email_trigger.ts` | sign-up links via `${config.getAppUrl()}`; ours API shape (filepath vs Buffer, regions config not cells, LightAgentConfigurationType) | VERIFIED |
| `front/mailing/20230421-api_users.ts` | docs-href shaping: `/runs#create-a-run` not `/docs/runs#create-a-run` (our Hostinger site has no `/docs` root) | VERIFIED |

### A3. Docs-root href shaping (our static site serves no `/docs`)

| File | Exception | Status |
|---|---|---|
| `marketing/components/home/menu/config.ts` | menu href `https://uday.prossimatech.com` (theirs: `.../docs`) | VERIFIED |
| `marketing/components/home/content/Product/PlatformIntroSection.tsx` | CTA href apex, not `/docs` | VERIFIED |
| `marketing/pages/home/support.tsx` | support mailto `support@prossimatech.com` (theirs `ashish@`), `/developers` not `/docs/developers`, apex not `/docs`, `biome-ignore` comment not `oxlint-disable` | VERIFIED |
| `cli/uday-cli/src/ui/commands/SkillInit.tsx` | skill preamble: no URL sentence (theirs links `https://uday.prossimatech.com`), CLI named as `` `uday` `` code ticks | VERIFIED |

### A4. Ours-only engineering (no theirs-side counterpart to map — feature divergence)

| File | Exception | Status |
|---|---|---|
| `extension/shared/tools/takeScreenshotOrAttachFileTool.ts` | ours-only tool body (MCPError/Result, extracted-text cap, egress clientFetch) | VERIFIED |
| `front/components/shared/skills/SkillsContext.tsx` | ours-only SkillsProvider context over swr `useSkills` | VERIFIED |
| `front/lib/api/projects/default_agent.ts` | ours-only `resolvePodDefaultAgentId` (`pod_default_agent` flag + ProjectMetadataResource) | VERIFIED |
| `front/types/shared/utils/markdown.ts` | ours-only directive processors (build_skill/agent, document comments, skill suggestions) + de-branded doc header | VERIFIED |
| `front/types/assistant/agent.ts` | ~~brand prose + ours type shape~~ re-resolved by T8P2S | **SUPERSEDED (T8P2S, 478e674b71)** |
| `front/lib/resources/skill/code_defined/global/activation.ts` | ~~skill instructions prose~~ one token moved by T8P1: `schedules_management`→`triggers_management` (registry rename; rest still ours) | **SUPERSEDED (T8P1, c0eedf228b)** |
| `front/lib/resources/skill/code_defined/global/pptx.ts` | ours-only skill-instructions rewrite (flag-gated Computer availability, different guidance text) | VERIFIED |
| `front/scripts/move_company_space_to_restricted.ts` | ours-only `managementMode` (manual/group) option + GroupSpaceModel | VERIFIED |
| `front/lib/client/BrowserMCPTransport.ts` | ours long-poll/heartbeat transport (theirs: event-source-manager rewrite) | VERIFIED |
| `front/lib/api/poke/plugins/data_sources/notion_url_sync.ts` | (also A1) | VERIFIED |

### A5. Pre-lingui component generation (upstream's i18n migration is not a rebrand)

Upstream wrapped every user-visible string in `useLingui`/`Trans`/`msg`;
our tree has no lingui runtime for these surfaces. Taking theirs verbatim
would change imports and runtime behavior — not text:

| File | Exception | Status |
|---|---|---|
| `extension/ui/components/conversation/ConversationContainer.tsx` | plain-string copy (no `msg`/`useLingui`), ours side-panel hook set | VERIFIED |
| `extension/ui/pages/LoginPage.tsx` | raw `authError.message` (theirs: per-code lingui message map) | VERIFIED |
| `extension/ui/pages/SubscribePage.tsx` | `RegionContext` (theirs: `CellContext`) + plain labels | VERIFIED |
| `front/components/agent_builder/capabilities/shared/UdayAppSection.tsx` | ours import graph (AgentBuilderFormContext/SpacesContext) + biome suppress markers | VERIFIED |
| `front/components/agent_builder/triggers/webhook/WebhookEditionFilters.tsx` | ours types (`BaseWebhookPreset`/`WebhookEvent`) + ours error/pluralize utils | VERIFIED |
| `front/components/assistant/conversation/AgentInputBar.tsx` | ours component evolution (our motion constants, no lingui) | VERIFIED |
| `front/components/assistant/conversation/input_bar/InputBarButtons.tsx` | ours subcomponent wiring (AttachmentsPicker, InputBarContainer types) | VERIFIED |
| `front/components/editor/input_bar/useHandleMentions.tsx` | ours mention-resolution semantics + "falling back to the default agent" prose | VERIFIED |
| `front/components/pod/conversation/PodConversationsTab.tsx` | ours ActivationNextSteps inclusion + ours date-bucket utils | VERIFIED |
| `front/components/spaces/mcp/RequestActionsModal.tsx` | plain strings + `getMcpServerDisplayName` import (theirs: view-variant helper) | VERIFIED |
| `front/components/workspace/settings/WorkspaceDefaultAgentPicker.tsx` | ours feature-flagged row (`workspace_default_agent`) + plain warning copy | VERIFIED |
| `sparkle/src/components/Spinner.tsx` | ours palette hexes (stone ramp), plain `aria-label="Loading"`, "legacy spinner" prose | VERIFIED |

**Part A counts: 37 VERIFIED, 2 SUPERSEDED (T8P1: activation.ts, T8P2S: agent.ts), 0 failed verification.**

## Part B — T1R3-RESIDUE (121 files)

Method: 3-way md5 (HEAD vs `f3f1439603` vs `origin/main`) + per-file
`git log 5d8edbdde2..HEAD` for packet attribution.

**Headline: ZERO fixes were needed.** 108 of 121 files were already resolved
KEEP-OURS at the merge commit itself (byte-identical to ours at f3 — the
mechanical-resolution pass had left ours in place for exactly the non-
engineering deltas this list describes) and no packet touched them since; the
remaining 13 were re-resolved by T6/T8P1/T8P2/T8P2S packets. 107 of the 108
also match `origin/main` byte-for-byte; the single divergence is
`front-api/routes/workos/[action].ts` where our main moved AFTER the absorb
base (login-screen kill switch, `config.isLoginScreenEnabled()` — see Flags).

### Rules extracted (mapping-table candidates for future absorbs)

Direction is theirs→ours (what the T3 rebrand script got wrong vs our main):

| # | Rule | Shape |
|---|---|---|
| R1 | **Apex-host URL shaping** — drop subdomain tiers we do not run | `blog.`/`poke.`/`www.`/`viz.`/`eu.viz.`/`front-ext.`/`webhook-router.`/`us-api.`/`eu.`/`eu2.` → `uday.prossimatech.com`; `*.preview.uday…` → `*.uday…`; per-region API servers → single `https://api.prossimatech.com` ("Uday API"); drop `*_CELL_*` env vars and `${CELL…}` decorations; absolute avatar URLs → relative `/static/…` |
| R2 | **Mention handle is lowercase in prose** | `@Uday +agent` → `@uday +agent` (Teams manifest, mailings, Slack marketing) |
| R3 | **Product noun is capitalized in prose** | "the uday skill" → "the Uday skill" (CLI README/Help) — note the deliberate split vs R2: handle lowercase, product noun capitalized |
| R4 | **Package/scope identity** | `@Uday/pod` → `@uday/pod`; `@Uday/react-hooks` → `@uday/react-hooks` (test/prose specifiers); `@uday-tt/*` npm scope → `@prossima-ai/Beta-App-ProssimaAI*`; git remote `uday-tt/uday` → `prossima-ai/Beta-App-ProssimaAI` |
| R5 | **Support address** | `ashish@prossimatech.com` → `support@prossimatech.com` |
| R6 | **Rename ⇒ re-sort imports** | the in-place rename breaks rustfmt/biome order (`uday` crate now sorts after `elasticsearch`; `UDAY_*` now sorts after `get*` case-insensitively) — formatter must re-run after rename |
| R7 | **Lint-tool comment prose** | `oxlint-disable-next-line uday/…` → `biome-ignore lint/plugin/…` (our tree runs Biome) |
| R8 | **Identity domain + de-branded prose** | super-user provider `uday.prossimatech.com` → `prossimatech.com`; "Uday super users" → "Super users" |
| R9 | **Content identity** | marketing team list, customer-story assets = OUR people/urls — no token rule possible |

### Per-file table

Status key: LEFT-AT-OURS (keep-ours, verified byte-equal f3, no action),
SUPERSEDED (packet re-resolved; residue absorbed by an engineering decision).

| File | Action | Rule / note |
|---|---|---|
| `cli/uday-sandbox/pod/index.test.ts` | left | ENG (AA pair): ours Pod-database API vs upstream SandboxDatabase* aliases — heaviest "T1" misclassification; keep-ours correct |
| `cli/uday-sandbox/pod/index.ts` | left | ENG (AA pair, same as above) |
| `firebase-functions/slack-webhook-router/README.md` | left | R1 (cells collapse) + prose |
| `firebase-functions/slack-webhook-router/src/config.ts` | left | R1 (CELL_00002 vars/urls) |
| `firebase-functions/webhook-router/README.md` | left | R1 (regional endpoints/cells) |
| `firebase-functions/webhook-router/src/config.ts` | left | R1 |
| `front-api/public/swagger.json` | left | R1 swagger region collapse → `api.prossimatech.com` |
| `front-api/swagger.json` | left | R1 swagger region collapse |
| `front-api/routes/subtle1.test.ts` | left | R1 (`us-api.` host) |
| `front-api/routes/poke/templates/pull.test.ts` | left | R4/R1 mix (small diff) |
| `front-api/routes/v1/w/[wId]/assistant/agent_configurations/[sId]/index.test.ts` | left | ENG (ours test harness) |
| `front-api/routes/v1/w/[wId]/assistant/conversations/[cId]/mentions/suggestions.test.ts` | left | ENG |
| `front-api/routes/v1/w/[wId]/assistant/mentions/suggestions.test.ts` | left | ENG |
| `front-api/routes/v1/w/[wId]/triggers/hooks/[webhookSourceId]/[webhookSourceUrlSecret]/index.test.ts` | left | ENG |
| `front-api/routes/v1/w/[wId]/triggers/hooks/[webhookSourceId]/[webhookSourceUrlSecret]/index.ts` | left | ENG (ours route body) |
| `front-api/routes/w/[wId]/assistant/conversations/[cId]/messages/index.ts` | left | ENG (pagination/statsd deltas) |
| `front-api/routes/w/[wId]/assistant/mentions/index.test.ts` | left | ENG |
| `front-api/routes/w/[wId]/analytics/overview.ts` | left | ENG (68-line ours-side delta: ours observability/analytics composition) |
| `front-api/routes/w/[wId]/data_sources/[dsId]/managed/notion/webhook_config.ts` | left | R1 (`webhook-router.` subdomain) + ours `@cc` tag |
| `front-api/routes/w/[wId]/files/[fileId]/index.test.ts` | SUPERSEDED | T6 storage packet (4b87dbd104) |
| `front-api/routes/w/[wId]/files/index.test.ts` | SUPERSEDED | T6 storage packet |
| `front-api/routes/w/[wId]/index.ts` | left | ENG (203-line ours-side delta) |
| `front-api/routes/w/[wId]/mcp/index.ts` | left | ENG (audit imports) |
| `front-api/routes/w/[wId]/services/transcribe/index.ts` | left | ENG (statsd/policies) |
| `front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/datasets/[name]/index.ts` | left | ENG (resource-method auth `appResource.canWrite`) |
| `front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/datasets/index.ts` | left | ENG (same) |
| `front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/runs/index.ts` | left | ENG (same) + R8 prose |
| `front-api/routes/w/[wId]/spaces/[spaceId]/mcp_views/index.ts` | SUPERSEDED | T8P1 (c0eedf228b) |
| `front-api/routes/w/[wId]/spaces/[spaceId]/project_metadata.ts` | left | ENG (pod default-agent wiring) |
| `front-api/routes/w/[wId]/spaces/[spaceId]/project_tasks/index.ts` | left | ENG (PostPodTaskBodySchema) |
| `front-api/routes/workos/[action].ts` | left | =OURS(f3); **origin/main diverges** (login-screen kill switch added on main after the absorb base) — reconcile at merge-back, not here (see Flags) |
| `front/components/file_explorer/MarkdownFilePreview.test.tsx` | left | R1 (`www.` strip) |
| `front/components/members/Roles.ts` | SUPERSEDED | T8P1 — lingui MessageDescriptor role-label refactor (was misclassified T1: i18n migration ≠ text residue) |
| `front/components/pages/share/SharedFramePage.tsx` | left | ENG (108-line ours-side delta) |
| `front/components/pod/settings/PodSettingsTab.tsx` | left | ENG + brand prose (16 brand-lines) |
| `front/lib/api/actions/servers/common/viz/instructions.ts` | left | ENG (ours viz instructions text) |
| `front/lib/api/actions/servers/interactive_content/instructions.ts` | SUPERSEDED | T8P2S — upstream FILES_MOVE/pod-section evolution |
| `front/lib/api/actions/servers/interactive_content/instructions_v2.ts` | SUPERSEDED | T8P2S — carries `@Uday/react-hooks` (see Flags) |
| `front/lib/api/assistant/conversation.test.ts` | SUPERSEDED | T8P2S — post-branches rewrite |
| `front/lib/api/assistant/conversation/branches.ts` | SUPERSEDED (deleted) | T8P2S — upstream deleted; forks replace branches |
| `front/lib/api/assistant/conversation/branches.test.ts` | SUPERSEDED (deleted) | T8P2S |
| `front/lib/api/assistant/conversation/mention_suggestions.test.ts` | left | R1 (test email domain `@uday.prossimatech.com`) |
| `front/lib/api/bundler/bundle_module.test.ts` | left | R4 (`@uday/react-hooks` specifier) |
| `front/lib/api/poke/mcp_diagnostics.test.ts` | left | R1 (`poke.` host) |
| `front/lib/api/poke/plugins/data_sources/slack_whitelist_bot.ts` | left | R1 (`eu.` help URL) + ENG imports |
| `front/lib/api/poke/plugins/spaces/send_activation_nudge.ts` | left | ENG (201-line ours-side delta: ours ActivationPodResource plugin) |
| `front/lib/api/sandbox/image/pod_package.test.ts` | left | R4 (`@uday/pod`) |
| `front/lib/api/sandbox/image/pod_package.ts` | left | R4 — `POD_PACKAGE_NAME = "@uday/pod"` (load-bearing constant) |
| `front/lib/api/viz/publish_frame.test.ts` | left | R4 (`@uday/react-hooks`) |
| `front/mailing/20240308-weekly-update.ts` | left | R1 (`blog.`) + R2 (`@uday +agent`) |
| `front/migrations/20251120_email_sunset_reasoning_tool.ts` | left | R5 (support@) |
| `front/tests/takeaway-evals/test-suites/action-items.ts` | left | ENG (303-line ours-side delta) |
| `front/tests/utils/UserFactory.ts` | left | R8 (super-user provider `prossimatech.com`) |
| `front/types/assistant/avatar.ts` | left | R1-relative (`UDAY_AVATAR_URL = "/static/systemavatar/…"`) |
| `.github/configs/europe-west1/.env.edge` | left | R1 (region/cell env collapse) |
| `.github/configs/europe-west1/.env.prod` | left | R1 |
| `.github/configs/us-central1/.env.edge` | left | R1 |
| `.github/configs/us-central1/.env.prod` | left | R1 (+ ours-only `NEXT_PUBLIC_UDAY_ZOHO_LOGIN=0`) |
| `cli/uday-cli/README.md` | left | R3 ("the Uday skill") |
| `cli/uday-cli/src/ui/Help.tsx` | left | R3 |
| `cli/uday-sandbox/functions-runner/bun.lock` | left | R4 (scope lock entries) |
| `cli/uday-sandbox/functions-runner/db/common.ts` | left | R4 (`@uday/pod` prose) |
| `cli/uday-sandbox/functions-runner/db/query.ts` | left | R4/ENG |
| `cli/uday-sandbox/functions-runner/package.json` | left | R4 (`@prossima-ai/Beta-App-ProssimaAI-functions-runner`) |
| `cli/uday-sandbox/pod/bun.lock` | left | R4 |
| `cli/uday-sandbox/pod/package.json` | left | R4 (`@uday/pod` 0.1.0 vs theirs `@Uday/pod` 0.7.0 + zod dep) |
| `cli/uday-sandbox/src/commands/db/list.rs` | left | R4 (`@uday/pod` prose) |
| `cli/uday-sandbox/src/commands/function/mod.rs` | left | R4 prose + ENG (clap docs) |
| `connectors/src/connectors/slack/lib/workspace_limits.ts` | left | R2/R5 prose + ENG (block shape) |
| `connectors/teams-app-package/manifest.json` | left | R2 (mention bullets `@uday`) |
| `core/bin/elasticsearch/backfill_index.rs` | left | R6 (import re-sort) |
| `core/bin/elasticsearch/create_index.rs` | left | R6/ENG |
| `core/bin/elasticsearch/export_nodes.rs` | left | R6 — canonical example: rename put `use uday::` before `elasticsearch::`, ours re-sorted |
| `core/bin/migrations/20241203_fix_created_dsdocs.rs` | left | R6 |
| `core/bin/migrations/20250701_backfill_tables_gcs_files.rs` | left | R6 |
| `core/bin/qdrant/create_collection.rs` | SUPERSEDED | T8P2 — param'd shard counts, `LEGACY_SHARD_KEY_COUNT`, `app.notion.com/p/uday-tt` link |
| `core/bin/qdrant/migrate_embedder.rs` | left | R6/ENG |
| `core/bin/qdrant/migrator.rs` | left | R6/ENG |
| `core/bin/qdrant/qdrant_reshard.rs` | left | ENG |
| `core/bin/qdrant/qdrant_shard_rebalance_suggestions.rs` | left | ENG (839-line ours-side delta) |
| `core/bin/qdrant/shard_key_breakdown.rs` | SUPERSEDED | T8P2 — `get_json` resilience + `QdrantTenant` |
| `core/bin/qdrant/test/fill_random_points.rs` | SUPERSEDED | T8P2 — `assign_shard_key`/`QdrantTenant` |
| `core/src/blocks/curl.rs` | left | R1 (`www.` strip) + rustfmt re-wrap |
| `core/src/data_sources/data_source.rs` | SUPERSEDED | T8P2 — `QdrantTenant` + notion URL form |
| `core/src/oauth/tests/functional_connections.rs` | left | R6/ENG |
| `core/src/oauth/tests/functional_credentials.rs` | left | R6 |
| `extension/.env.production` | left | R1 (`front-ext.`, eu hosts, cell vars) |
| `extension/platforms/chrome/manifests/manifest.production.json` | left | R1 (CSP: wildcard + `viz.`/`eu.viz.` → apex) |
| `extension/platforms/chrome/manifests/manifest.release.json` | left | R1 |
| `extension/platforms/firefox/manifests/manifest.production.json` | left | R1 |
| `extension/platforms/firefox/manifests/manifest.release.json` | left | R1 |
| `front/lib/resources/skill/code_defined/global/pod_functions.ts` | left | ENG (182-line ours-side delta) |
| `knip.ts` | left | R1 (`blog.` comment) + R4 (tsconfig scope paths) |
| `marketing/components/home/content/Industry/IndustryTemplate.tsx` | left | R6 (import order) + R1 |
| `marketing/components/home/content/Solutions/CustomerStoriesSection.tsx` | left | R1 (`blog.` image urls) |
| `marketing/components/home/content/Solutions/configs/dataConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/engineeringConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/itConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/knowledgeConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/legalConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/marketingConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/peopleConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/productivityConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/salesConfig.tsx` | left | R1 |
| `marketing/components/home/content/Solutions/configs/supportConfig.tsx` | left | R1 |
| `marketing/components/home/content/shared/team.ts` | left | R9 — OUR team members/links (content identity) |
| `marketing/next.config.js` | left | R1 (CSP `viz.`/`eu.viz.`) + posthog rewrites |
| `marketing/pages/home/index.tsx` | left | R1 |
| `marketing/pages/home/slack/slack-integration.tsx` | left | R2 (`@uday`) + R6 + R7 (biome-ignore) |
| `preview-proxy/README.md` | left | R1 (`*.preview.` tier) |
| `preview-proxy/src/index.js` | left | R1 |
| `preview-proxy/wrangler.toml` | left | R1 |
| `prodbox/init.sh` | left | R4 (git remote) + R1-cell (`${REGION}` prompt, no CELL) |
| `sparkle/src/stories/MessageCard.stories.tsx` | left | R1 (`blog.` cover urls) |
| `viz/app/components/VisualizationWrapper.tsx` | left | R4 (`@uday/react-hooks` alias map — see Flags) + ENG |
| `viz/next.config.mjs` | left | R1 (hosts) |
| `x/henry/uday-hive/src/lib/environment.ts` | left | R6 (`UDAY_*` sorts after `get*`) |
| `x/henry/uday-hive/src/lib/ports.ts` | left | R6/ENG |
| `x/henry/uday-hive/src/lib/scripts.ts` | left | R6 |
| `x/henry/uday-hive/tests/lib/paths.test.ts` | left | R6 |

**Part B counts: 121 total = 108 LEFT (keep-ours verified, 0 edits needed) + 13 SUPERSEDED (11 re-resolved + 2 deleted). Rules extracted: 9 (R1–R9).**

## Flags (operator-relevant, found during verification)

1. **`@Uday/` vs `@uday/` runtime split in the merged tree.** The NEW upstream
   frame-runtime files taken wholesale register `@Uday/react-hooks`
   (`viz/app/lib/frame-runtime-scope.ts:52`, `viz/app/lib/frame-runtime-imports.ts:13`),
   and T8P2S's instructions_v2 teaches the model to import `@Uday/react-hooks`.
   But our retained validation/render path expects `@uday/react-hooks`
   (`front/lib/api/viz/validate_frame_pod_functions.ts:13`,
   `viz/app/components/VisualizationWrapper.tsx:469`, `bundle_module.test.ts`,
   `publish_frame.test.ts`) and `POD_PACKAGE_NAME = "@uday/pod"`
   (`front/lib/api/sandbox/image/pod_package.ts`). Whichever specifier the
   model writes, one of the two paths will not resolve it. Not fixable as
   text-only residue (the new runtime files are upstream engineering, outside
   this packet's lists); needs a deliberate unification pass.
2. **`front-api/routes/workos/[action].ts`**: worktree = ours-at-f3 by rule,
   but `origin/main` has since added the login-screen kill switch
   (`config.isLoginScreenEnabled()` branching logout redirect). That change
   belongs to our main's post-base history and must survive the merge-back —
   do not lose it when the absorb branch lands.
3. **T1 misclassification ceiling**: `cli/uday-sandbox/pod/index.ts` +
   `index.test.ts` (AA pair, full Sandbox↔Pod database API divergence) and
   `front/components/members/Roles.ts` (lingui migration) were classified as
   text residue but are engineering. All were resolved correctly anyway
   (keep-ours / T8P1); recorded so UA-T2's classifier is not trusted for
   these shapes next time.

## Verification evidence

- Part A: md5 HEAD vs f3 — 37 identical, 2 differ; the 2 attributed to
  packets via `git log --oneline -3 -- <f>` (c0eedf228b=T8P1, 478e674b71=T8P2S)
  and cross-checked against T8P1-core.md line 77 / T8P2S-successor.md line 29.
- Part B: 3-way md5 table (`.scratch`-equivalent run in /tmp): 107 `=OURS
  main=ours`, 1 `=OURS MAIN-DIFFERS` (workos), 11 `DIFF main=ours` (all
  packet-touched), 2 absent (branches, deleted by T8P2S). All 13 confirmed by
  `git log 5d8edbdde2..HEAD -- <f>`.
- Conflict-marker grep over all 121+39 existing files: zero hits.
- Dust-byte sweep (`dust-tt|dust.tt|\bdust\b`, case-insensitive) over all 158
  existing files in the worktree: **zero hits** — no dust bytes introduced
  (and none pre-existing).
- No file was modified by this packet (git status clean before and after);
  therefore zero import/export changes by construction.
