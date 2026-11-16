# UA-T10 (#453): verification sweep + equivalence report

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`. Nothing
committed/pushed. Logs: `/home/dust/t10-*.log` (tsgo runs 1–3, oxlint, pg_restore, chain
dry/exec), equivalence scratch: `/home/dust/t10-equiv/`.

## A1. tsgo sweep — 575 → 480, every error classified

`cd front && npx tsgo --noEmit` (NODE_ENV=test, symlink-farm node_modules): run 1 = **575
errors / 262 files**. Three fix rounds (trivially-provable only) landed **−90**, then **−7
with +2 reverted** (a rename that cascaded 2→4 was rolled back) → final oracle
`/home/dust/t10-final.log` = **480 errors**. Post-fix smoke: models.test.ts still 27/27.

### Fixes landed this ticket (all trivially provable, details in §A1.1)

| Fix | Files | Errors cleared |
|---|---|---|
| OpenSearch type renames, T7-documented mapping extended | 21 `lib/api/analytics|assistant|programmatic_usage|groups` files | 67 |
| Duplicate `estypes` import (@elastic line 19 behind the opensearch line 1) | `lib/api/assistant/observability/overview.ts` | 3 |
| Sparkle logo export GAP: `platforms/index.ts` lost 31 re-export lines (all 32 .tsx present), `registry.ts` lost the same 92 — restored theirs + kept fork's `ZohoLogo` | `sparkle/src/logo/platforms/index.ts`, `registry.ts` | (28 persist as stale-dist class; clears at `npm run -w sparkle build`) |
| Orphaned `span?.setTag` statements (tracer import already gone) | `lib/api/tables.ts`, `lib/api/poke/plugins/data_sources/remove_old_documents.ts` | 9 |
| Duplicate `import { ... } from "@app/lib/api/sandbox/image"` block | `scripts/sandbox_image_build.ts` | 6 |
| `buildTaskKickoffPrompt` destructure missing `dueAt, priority` its own type declares | `lib/project_task/start_agent.ts` | 5 |
| `estypes.SortResults`→`SearchSortResults`, `: estypes.Sort`→`: SearchSort` (opensearch names, used by our own elasticsearch.ts facade) | `lib/api/credits/consumption_export.ts`, `lib/api/analytics/consumption/export_lines.ts` | 3 |
| Aggregation renames round 2 (SingleBucket/StringTerms/Composite → verified 2.13 counterparts) | 6 analytics/search files | 7 net |
| REVERTED: ranking.ts `estypes.Sort[Combinations]` → `SearchSort` (cascaded 2→4 via `SearchFieldSort` literal mismatch) | `lib/{skill,agent}_search/ranking.ts` | kept as (b) |

### Final classification of the 480 (script: root-cause first, cascade assigned to its file's root)

**(a) Missing-dep / version-skew / stale-build — 103 errors, clear at reviewer install+build
(TC §2 command sequence; no code fixes needed):**

| Subclass | N | Explanation |
|---|---|---|
| a1 date-fns@4 / @date-fns/tz / cldr-core | 27 | installed 3.6.0/1.4.1 vs declared ^4.1.0/^1.5.0; `in:` option + `mapZone` + windowsZones (T8P2S §5 documented) |
| a2 @anthropic-ai/sdk 0.110 installed vs ^0.131 declared | 28 | AnthropicMessageParam/BetaMessageParam/output_config/mcp_tool_listing/input_transformations shapes (T8P2S §5 documented) |
| a3 Upstream deps NOT yet in merged front/package.json | 18 | archiver(3), peggy, pseudolocale, re2-wasm, @tiptap/extension-collaboration(+caret)/extension-table, @elastic/elasticsearch×4 migrations — ALL in TC §2 "Observed but OUT of TC scope" delta (upstream declares every one); clear when reviewer applies `git diff a23e5bef54 -- front/package.json` + install |
| a4 Stale sparkle dist | 28 | resources_icons 25 + ConversationActions 2 + providers/types 1 — src now has the logos (this ticket's restore); `npm run -w sparkle build` regenerates dist |
| a5 Moonshot endpoints dropped (T5 model-set decision) | 2 | 2 test files import the removed kimi endpoints via setups.ts (T5B §cross-notes 3) |

**(c) Test-file fixture classes — 116 errors** (files matching `*.test.*|/tests/|test-suites|
setups|Factory`): UserFactory.withEmail (8), MarkdownFilePreview resolveImageUrl props (7),
facets/store Ok-vs-Result envelope fixtures, endpoint-test TS2740 checker-map drift (54 ×
ResponseChecker r-xhigh keys), BrowserMCPTransport arity (3), conversational-building-evals
seeds — all fixture/registry drift against merged sources, documented across T5B/T8P2S/T8P4.

**(b) Genuine remaining — 261 errors / ~120 files** (the honest number; each needs a real
fix, not text):

| Subclass | N | Files (representative) |
|---|---|---|
| b1 Files importing excised/never-merged @app modules (+cascades) | 46 | space_resource.ts (@app/types/dfs), labs_transcripts.ts, run_model.ts (@app/logger/tracer), sandbox/tools/index.ts, UdayAppSection/PodConversationsTab/PodSettingsTab (missing components), temporal/project_task/worker.ts, send_activation_nudge.ts, pod_functions.ts, takeaway action-items.ts |
| b2 Flat-call / overload mismatches vs opensearch+winston client | 27 | agent_search/index*.ts, skill_search/index*.ts, start_worker.ts (logger arg order), webbrowse.ts, backfill scripts — the T8P1 UNRESOLVED-2 class, opensearch-migration owner |
| b3 ApiResponse envelope field access (.items/.errors/.timed_out) | 17 | same search/store family — body-nesting rewrite needed |
| b4 OpenSearch type names with no 1:1 counterpart in 2.13 | 13 | ranking.ts Sort/SortCombinations, messages_export MultiTermsAggregate, active_users_metrics — need structural aliases or local types |
| b5 builder-role supersession follow-through | 12 | membership/signup/workspace.ts, Roles.ts, client/members.ts, governance.ts, api-keys/utils — types/user.ts still defines `builder` (T8P1 UNRESOLVED-6: drop when last callers land) |
| b6 project-tasks / pod_default_agent seam | 5 | start_agent.ts hasPodDefaultAgentFeature, useProjectTasksPanelState, TaskDirectiveBlock (T8P3 documented the flag removal) |
| b7 Missing internal exports (provider keep-ours vs theirs' consumers) | 23 | _layout renderEmailWithI18n/EmailGreeting ×4 templates, SpaceLinks ×3, RenameMountItem ×2, filterAgentsByRequestedSpaces/enrichAgentConfigurations (views.ts = T8P1 UNRESOLVED-1 cascade), deleteWorkOSUser, getTemporalWorkerConnection, useSkills, GroupSpaceKind, WorkspaceSandboxEnvVarKind, LegacyProgrammaticUsagePanel, TaskDuePriorityChips, PodSettingsOptionLabel |
| b8 regions/D6 class | 9 | login.ts SessionWithUser.region, regions/lookup.ts, RegionalModelsOnlyToggle, useNovuClient, transcribe_service, backward_compatibility, workos/user |
| b9 Long tail (1–3 errors/file, ~80 files) | 109 | mostly MANUAL-EXCEPTIONS/T1R3 files mid-reconciliation: views.ts 8, PodSettingsTab 15, Roles 4, email templates, editor components, KillPage, provider_selection bedrock, mistral "eu"/"global" clients ×3 |

**Honest post-install projection:** reviewer npm install + package.json delta + sparkle/sdks
builds clear (a)=103 → **377 expected** [(b) 261 + (c) 116], of which (c) largely follows the
(b) source fixes (fixtures track sources).

## A2. Regression suites — 4/4 green at expected counts

| Suite | Result |
|---|---|
| `lib/api/assistant/models.test.ts` | **27/27** (re-run post-fixes: still 27/27) |
| `lib/api/assistant/conversation.test.ts` | **102/102** |
| `lib/model_tiers/enabled_models.test.ts` | **21/21** |
| `lib/resources/agent_resource.test.ts` | **100/100** |

## A3. oxlint probe — runs (not env-broken)

`cd front && npx oxlint .` via the symlink farm: **oxlint 1.68.0** (target pin 1.86.0 per
TC), 7,261 files / 13.9s / 8 threads → **0 warnings, 375 errors**. Rule census:
`uday/noRawSql` 219 (upstream-merged analytics/migrations use raw SQL — real lint debt for
the reviewer's pinned run), `consistent-type-specifier-style` 64, `no-unused-vars` 39,
`uday/noBulkLodash` 24, consistent-type-imports 8, noUnverifiedWorkspaceBypass 7, rest ≤4.
Probe only — TC §1: the reviewer's pinned 1.86.0 `npm run lint` is the authority.

## A4. Editor-grants chain rehearsal — 15/15 execute-green, 3 repairs + 1 prod-impacting redis fix

T9's `ua_rehearsal` is in FINAL state (post-deploy 51 applied, group_agents dropped), so the
chain was rehearsed on a REBUILT intermediate state in a fresh `ua_t10`:
`pg_restore` of the preserved prod dump (exit 0; workspaces 8, groups 86, group_agents 84,
ledger 81 — byte-exact prod pre-state) → `migration:apply:pre-deploy` **97/97** → the three
agents backfills with T9's fixes (identity 75/current/head; run under **NODE_ENV=
development** — NODE_ENV=test trips the CLS transaction assertion in `withTransaction`,
first-run failure documented) → chain.

**Dry-run found 3 blockers, all repaired in-worktree (T9's "repair as needed" owed leg):**

1. **`lib/api/redis.ts` had LOST the `import { resolveRedisTlsSocketOptions } from
   "@app/lib/api/redis_tls"` while keeping its call site** — fatal `ReferenceError` for 7 of
   the 15 chain scripts at boot. This is COMPILED INTO front-api/front-workers: any
   REDIS_CACHE_URI consumer would crash at runtime. Restored the import (T8-rest redis.ts
   UU resolution dropped it). The single most important find of the rehearsal.
2. **`20260903_backfill_agent_editor_grants.ts`** called two APIs removed by the
   agents-table split: `AgentResource.fromAgentConfigurationModel` → replaced with
   `dangerouslyFromConfigurationModels(auth, [configuration])`; `GroupResource.
   fetchByAgentConfiguration`/`getActiveMembers` → raw-SQL group_agents↔groups join (the
   table exists until post-deploy 20260921) + `GroupMembershipModel` active window +
   `UserResource.fetchByIds(sIds)`. (Their own tree has this script broken identically —
   upstream retired it; ours must run it for the cutover.)
3. **`20260921_delete_agent_editor_groups.ts`** imported the excised `GroupAgentModel`
   (count + destroy) → raw `SELECT COUNT(*)` / `DELETE FROM group_agents` — the exact
   UA-T9 Fix-2 idiom, comment references it.

**Execution (all 15, in T9 §5 order, REDIS_CACHE_URI=redis://localhost:6399 disposable
daemon, shut down after):** all exit 0.

| Measure | Before (prod dump) | After chain |
|---|---|---|
| groups | 86 (43 agent_editors, 16 regular_auto, 9 space_editors, 8 system, 8 global, 1 skill_editors, 1 regular_manual) | **93** (75 regular_auto, 8 global, 8 system, 1 regular_manual, 1 skill_editors) — agent_editors 43→0 (deleted by 0921), space_editors 9→0 (converted by 0819), +59 grant regular_auto (0903: txF19TxDsq alone 38 agents → 36 editor grants) |
| group_agents | 84 | **0** (all rows belonged to agent_editors; deleted with them — the table then drops cleanly in post-deploy) |
| group_permissions | 32 (16 agent + 16 frame) | **82** (agent 58, frame 16, space 8) |
| groups.grantedRole | — | all NULL — CORRECT: the 0909 backfill only touches `kind='provisioned'` legacy role-name groups; prod has zero |
| orphans | — | 0 dangling group_permissions; 0 keys referencing deleted groups (0921's key sweep verified) |
| safety | — | agents 75 intact, agentId NULLs 0, head-fields mismatch 0, conversations 357 / agent_messages 466 untouched, ledger 178 = 81+97 |

## B. Equivalence report — merged tree vs rebrand_script(upstream@851fba0b)

Method: `git archive a23e5bef54` (ua-transform, v2+biome) exported to
`/home/dust/t10-equiv/theirs`; worktree TRACKED files to `ours`; `diff -rq` → 1,711
file-level deltas. Zero conflict markers tree-wide. Subtrctions and residuals:

| Bucket | Count | Disposition |
|---|---|---|
| Differing common files | **802** | 439 in RESOLUTION-LOG (MANUAL-EXCEPTIONS 39 + packet lists) + **363 residual**: 101 byte-identical to fork-main f3f1439603 (merge kept ours wholesale → ENGINEERING); 262 post-merge-modified — 218 multi-signature-tagged over their actual diffs (opensearch 30, servable-models, obs-purge, brand/regions, razorpay/credits, web-session, pod/E-series, login-screen/TC, logo-restore, CI-hardening, i18n) + 44 hand-reviewed (coupons poke UI, freshservice BM25 fix #248, E-series mount adapter, image_converter/tika removal, @google-cloud/storage→file_storage, scrub_workspace split, `IndustrY_PAGE_MAP` = PRE-EXISTING fork rebrand artifact [flagged cosmetic, consistent at all uses], frames @Uday→@uday = TC, T9/T10 migration fixes) → all ENGINEERING or PACKET-RESOLVED |
| Only-in-ours | **717** | 39 in-log + 575 ENGINEERING (fork model set: model_constructors 152 + llms 91; web-session 17; infra 47; prag 66; coupons/razorpay routes; login_screen.ts [TC re-port]; branding_guard; Zoho logo; litellm config; audit schemas; connectors S3/readiness/shutdown; core fork bins 26) + 103 excluded per ticket (docs 16, change-reports 12, .scratch 71, .zcode 4 — session/historical records) |
| Only-in-theirs | **192** | 51 in-log (deleted-upstream DU list) + 141: **dfs excision 130** (dfs/* tree, front/lib/{api/,}dfs/*, models/resources dfs_*, tests/utils/dfs, types/dfs.ts, the two excluded pre-deploy migrations, build-and-test-dfs.yml, install-fdb/ensure-fdb) + **observability deletions 6** (statsd.ts, tracer-config, telemetry parsers/conf, debug statsd script) + **gcs→s3 5** (core gcs.rs/gcs_background.rs, egress-proxy gcs.rs) — all documented packet decisions (T6A/T6B/T6C/observability) |
| **GAP** | **0** | every residual classified; the one candidate found (sparkle logo exports, §A1) was FIXED in this ticket |

## Verification ledger

- tsgo runs: 575 → 485 → 478 (+2 reverted = 480 final classified); logs t10-tsgo{,2,3}.log.
- Suites: 27/102/21/100 + post-fix smoke 27/27.
- oxlint: 1.68.0 probe, 0 warnings / 375 errors (t10-oxlint.log).
- Chain: 15 scripts dry-run + execute exit 0 (t10-dry-*.log / t10-exec-*.log); ua_t10 left in place for inspector re-query.
- Equivalence: 1,711 deltas, 0 conflict markers, GAP=0 (t10-equiv/ lists: differ-tagged.txt, ours-only-rest.txt, theirs-only-rest.txt).

## Worktree changes (uncommitted, this ticket)

front: 21 analytics/observability files (type renames), overview.ts, tables.ts,
remove_old_documents.ts, sandbox_image_build.ts, start_agent.ts, consumption_export.ts,
export_lines.ts, redis.ts, skills/agents/search.ts, facets/top/programmatic_cost_export.ts;
migrations: 20260903 (two API repairs), 20260921 (GroupAgentModel repair);
sparkle: platforms/index.ts + registry.ts (logo export restore + Zoho kept).
