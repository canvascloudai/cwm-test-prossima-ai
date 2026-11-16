# UA-T8 (#451) PART 2 — THE CODE TAIL: 158 placeholder files

Branch `ws-4/upstream-absorb`, worktree `dust-upstream-absorb`. Ours = `f3f1439603`,
theirs = `a23e5bef54` (rebrand transform of upstream @ 851fba0b73), base = `64ceec08`.
Method per file: 3-way (base/ours/theirs) → final = upstream's changes integrated with
our stack, per the T2 conventions. NOT committed/pushed. Verification was grep/import
resolution + the ONE permitted suite run (below) — no tsgo/vitest-wide/builds.

## Triage shape (why many files needed no edit)

- **12 stay-deleted** (ours deleted for the dd-391 purge; upstream kept): statsd.ts,
  sandbox/instrumentation.ts, sandbox/telemetry/index.ts, sandbox/image/telemetry/* (3),
  duration_recorder.ts, llm/usage_metrics.ts, files/processing/image_converter/index.ts,
  connectors text_extraction transform.ts + transformToCSV.ts,
  temporal/agent_loop/activities/instrumentation.ts. Resolution: remain absent.
- **24 keep-ours** (ours-kept features, upstream deleted; all still referenced by the
  merged tree): observability/{tool_step_index, skill_execution, tool_execution,
  skill_usage, tool_latency, tool_breakdown, top_agent_tags, top_agents, top_users,
  feedback_distribution, datasource_retrieval_documents, summary, pod_usage(.test)},
  regions/lookup.ts, poke relocate_user.ts, project_task/worker.ts, space_resource.sandbox.test.ts,
  support.test.ts, core databases_store/{background_processing,object_storage}.rs.
  Of these, five needed import surgery (below); the rest needed nothing.
- **5 PNGs**: keep ours (theirs == base; ours = brand icons).

## 1. Core rust (worktree core/)

| File | Resolution |
|---|---|
| app.rs | theirs (duration_ms rename) + ours' `{Rule, UdayParser}` import order |
| salesforce.rs | theirs (3rd `None` param) + ours' `install_default_tls_provider()` |
| oauth.rs, init_db.rs, core_api.rs, sqlite_worker.rs | KEEP OURS — theirs' only delta vs ours is the crate rename; ours adds TLS-provider, require_database_uri validation, ObjectStorage store, readiness/drain (D3/D4/#88 stack) — all preserved; sqlite_worker additionally takes theirs' SQLITE_WORKER_PORT + result-size error |
| check_table.rs | theirs (remote_schema wrapper + 3rd param) + ours' TLS + import order |
| qdrant/count + delete bins | theirs (multi-tenant API) + ours' import order |
| qdrant.rs | theirs' full QdrantTenant/shard_keys rework + ours' qdrant_ready probe re-added (verbatim + its tests module verbatim) |
| data_source.rs, create_collection.rs, fill_random_points.rs, shard_key_breakdown.rs | **collateral placeholders found by API-reach** (not on the list, same placeholder definition): data_source/shard_key_breakdown/fill = theirs; create_collection = theirs + ours' import position |
| migrations 20241024/20241025/20241204/20250205/20250226, elasticsearch/backfill_folders_index | KEEP OURS — theirs adds only CELL/REGION `deployment_target()` prompts predicated on K8s topology envs this ECS stack never sets (`expect("CELL")` would panic); ours' DbPool + UDAY_REGION kept |
| Cargo.toml | union: ours (vendored eventsource-client, redis TLS features, aws-sdk rustls, test=false) + theirs (gcp_auth 0.12.7, gcp-bigquery-client 0.28, reqwest011 alias, rusqlite hooks/limits, cloud-storage feature drop) |
| Cargo.lock | theirs' fresh resolution + all 85 ours-only entries re-added (aws tree, webpki-roots, tokio-postgres-rustls) + ours' vendored eventsource entry; 714 packages. **Needs one `cargo update` reconciliation on next core build** |

## 2. Connectors

- temporal.ts: OURS (apiConfig/C5 self-hosted Temporal) + theirs' fs/promises swap.
- temporal_monitoring.ts: theirs (new error-cause unwrapping, normalizeError,
  ThirdPartyConfigurationError) minus dd (statsDClient/tracer/tags).
- api_server.ts: OURS (readiness/drain) + theirs' new routes (profiler pre-auth; incremental
  sync + slack summoning_whitelist post-auth, exact theirs placement) − discord webhook (upstream deleted).
- microsoft/file.ts: theirs (lean-items hydration, bounded download, @cc notes) − statsd.
- gdrive spreadsheets/incremental_sync/sync_one_file: theirs (row-capped ranges OOM fix
  etc.) with tracer blocks unwrapped to ours' `(async () => …)` idiom.
- data_sources.ts: theirs + dd purge in ours' exact convention (`_statsDTags` ×5,
  `_elapsed` ×5 catch vars).
- text_extraction/index.ts + transform/transformToCSV: KEEP OURS (theirs' delta is brand
  only; ours is the no-fp-ts rewrite).

## 3. front-api

healthz.ts / healthz/ready.ts → KEEP OURS (theirs = statsd refactor; ours also keeps the
isInShutdown 503 drain behavior theirs removed). healthz/startup.ts → theirs (oxlint
comment) − statsd. streaming.ts → theirs' tagStreaming refactor − tracer.
middlewares/utils.ts → theirs (workspaceId in error logs, requestInstrumentation docs) −
tracer/statsd. instrumentation-config.ts → KEEP OURS (async-catch Langfuse init).
package.json → theirs + our @opensearch-project/opensearch dep. vite.setup.ts → theirs
(devModeConstants mock, viz.uday URL) + ours' stripe/razorpay getters + invitation
template mock (merged config still exports it). branding/index.test.ts → theirs' new
plan-conditioned-rollout test with expectations re-pointed at
BRANDING_DEFAULT_ASSET_PATHS.logo (our asset). email/webhook.test.ts → theirs (cells
mocks — cells/ exists in the merged tree) + ours' detailed unknown-sender assertions.
workos/[action].test.ts → theirs' honoApp integration suite + ours'
resolveLoginProviderParams describe (export verified present in the merged route).

## 4. Temporal ops (worker supervision survives; upstream queue changes taken)

- lib/temporal.ts: OURS (GEN11 + C5) + theirs' worker-connection extraction (moved to
  temporal_worker.ts — already in tree), fs/promises, getActivityContext +
  heartbeat/heartbeatWithoutCancelCheck.
- lib/temporal_monitoring.ts: theirs (runWithTemporalActivityContext, queryTracker) − dd.
- agent_loop/worker.ts: theirs' per-queue split (4 queue names, new activities) + ours'
  O6 non-zero-exit on worker.run error + awaited instrumentation init.
- agent_loop/lib/run_model.ts + wrapper: theirs (heartbeat, consumption, context
  provider) − DurationRecorder/METRICS (ours deleted both modules); wrapper keeps
  withPeriodicHeartbeat.
- scrub_workspace/activities.ts: theirs (notifications/lifecycle refactor) + ours'
  downgradeUpgradedFreeEndedWorkspacesActivity re-grafted (workflows.ts already wires it)
  + plan_codes imports.
- upsert_queue/activities.ts: OURS (object-storage abstraction) + theirs'
  isNonRetryableUpsertError (+ its nonRetryable ApplicationFailure path; test file in
  tree imports it). upsert_tables, sinks, cost_threshold_warnings, project_task/worker →
  KEEP OURS (theirs = dd-only / ours-feature).

## 5. Observability / analytics

- Kept-ours surgery: top_agents (drop-rows contract of merged resolveAnalyticsAgentLabels;
  WorkspaceTopAgentRow inlined — module deleted upstream), top_users (row type inlined),
  overview.ts = theirs' slim fetchAgentOverview + ours' cost-stats block re-added with a
  LOCAL AgentCostStats type (shared types file dropped it upstream; top_agents imports
  from here), summary.ts input baseQuery→agentId + calls adapted to merged fetcher
  signatures, datasource_retrieval.ts imports CONVERSATION_FILES_AGGREGATE_KEY from the
  new shared analytics/observability_constants.
- conversation_rendering/instrumentation.ts: theirs' interface + statsd purged —
  emitConversationRenderingMetrics is now a documented no-op (window_core in tree imports it).
- exports (users/agents/messages/programmatic_cost/feedback): theirs' consumption-scope
  refactors (feedback is the DB-backed rewrite) + @opensearch-project idiom swap
  (estypes alias, MultiBucketAggregate, SearchSortResults).
- agent_usage.ts: theirs (getAgentUsageData, searchConsumptionAnalytics) + os-swap.
- active_users_metrics/context_origin/tool_usage: theirs + os-swap where @elastic appeared.
- programmatic_usage/common.ts: theirs (branch_anchor dropped — branches feature deleted;
  document_comment/analytics_panel/system_activation origins; isProgrammaticUsageFromContext)
  + os-swap. tracking.ts: theirs + ours' maybeLaunchCreditLowBalanceAlert +
  CREDIT_ALERT_THRESHOLD_PERCENT re-export (credits/chat_usage.ts consumes) − statsd.
- activation/user_day_cells.ts: theirs (USER_USAGE_ORIGINS, interactive/run-agent consts)
  + os-swap. production_checks/utils.ts: theirs (IGNORED_CONNECTOR_IDS; front-primary
  accessor consolidated away — no consumers) + ours' FRONT_DB_SSL POOL_OPTIONS on all pools.

## 6. Front/lib platform

- config.ts: **OURS as base** (all 41 ours-only getters — razorpay, temporal C5, redis
  TLS, browserless, sandbox ECR, regions, email templates, workos hostname) + theirs' 24
  new getters appended (collab ×5, imgproxy ×3, dfs ×2, cloudflare ×2, github-app ×2,
  relocation, in-cluster MCP, sandbox viz/datadog/suffix/api-base, legacy-oauth base,
  DFM key, google project, prestop drain) + publicApiBaseUrl helper + timeouts import.
  (First insertion attempt truncated getConvertAPIKey — caught by the enabled_models run,
  rebuilt from pristine with a brace-verified extractor.)
- redis.ts: theirs (new origins union) + ours' TLS socket options + − statsd.
  redis-hybrid-manager.ts: theirs' per-channel pub/sub rework − dd (2 tracer unwraps +
  inline xread + timing). redis.test.ts: KEEP OURS (statsd mock deleted).
- conversation.ts: theirs (branch-feature removal + their changes) − dd + ours'
  prepaid-wallet credits_exhausted block + import re-added.
- mcp_actions.ts: theirs (they independently ship the detached-signal fix) − tracer wrap
  on toolPromise. conversation/fetch.ts, prestop.ts, apps.ts, tables.ts, poke
  remove_old_documents.ts: theirs − dd.
- lock.ts: theirs (LockOwnership etc.) − the traceAcquireResource option (ours' purge).
  agent_builder/server_side_props_helpers.ts: theirs (getMCPServerRequirements, auth.can)
  − tracer.
- login.ts: **OURS** (regions stack + D6 isSameLogicalRegion + plan-selection) + theirs'
  invitation_token_invalid error type + pronouns field. workos/user.ts: KEEP OURS
  (theirs deletes per-user region plumbing our regions stack needs).
- instrumentation/init.ts: theirs' NodeTracerProvider + ours' async dynamic-import boot
  hardening, both preserved.
- workspace_branding/paths.ts: KEEP OURS (both assets exist; ours' landing-logo path is
  the sanctioned one). regions/config.ts + support.ts (@help skill): KEEP OURS (support
  email/prossimatech rules; branding_guard tripwire depends on ours).

## 7. Tool servers & agent stack

- assistant/configuration/helpers.ts: theirs (T8P1 permission-model API) — avatar
  validation moved to agent_image.ts upstream, so ours' S3 #50 fix was ported THERE
  (extractPublicUploadObjectKey + /static/ acceptance; collateral file).
- global_agents family: global_agents.ts + configurations/uday/uday.ts + test = theirs
  (listDefaultGlobalAgentIds export the merged agent_views/agent_search import;
  107-SID enum verified superset; zero dust bytes); configurations/helper.ts = OURS
  (HELPER_PROMPT_TEMPLATE) + theirs' agentModelId/codeDefinedSkillIds field renames.
- skill_management/tools/index.ts: theirs (mountSkillFiles, unescape, registry prewarm)
  + ours' system-skill name-match fix ported ({skill,isSystemSkill} + always-enabled report).
- pod_manager: metadata.ts = theirs (set_file_tabs/set_default_agent tools) + POD_URI_HINT
  appended to all 10 "Optional Pod" describes (the #415 contract); helpers.ts = theirs
  (auth.can read-gate retained) + ours' workspace-segment self-heal (warn+resolve, hint
  on parse error) ported. input_schemas.ts: KEEP OURS (already UDAY_* keys; our
  `[^/]+` pattern beats theirs' `\w+`; POD_URI_HINT export intact).
- files/tools/create.ts: theirs + ours' binary-content-type guard (#261) re-added
  (isReadableAsText from merged utils). files/processing/index.ts: theirs (audio
  transcription gate) + ours' empty-extraction guard (#173) re-added.
- pod_tasks: metadata.ts/types.ts KEEP OURS (priority/dueAt feature; theirs = brand/de-export);
  tools/index.ts: OURS + resolveAgentIdByName rename (**see UNRESOLVED**).
- project_task/start_agent.ts: theirs (simplified default-agent flow) + ours'
  PodTaskPriority/dueAt prompt lines re-added (type imports + caller wiring).
- sandbox/tools/index.ts: theirs − instrumentation import (recordToolDuration).
- poke/types.ts: ours' browserless/uday-fallback/metronome switches UNION theirs'
  pause_model_health_detection + LEGACY_KILL_SWITCH_TYPES machinery (all referenced by
  merged tree: KillPage, llm/health/kill_switch, global_agents).

## 8. Tests

bm25_tool_search_utils.test.ts = theirs (new server corpus; databricks/file_generation/
openai_usage/workday dirs are gone) + web_session entry re-added. bm25_tool_search.test.ts
= theirs (it already carries the web_session ranking cases). sandbox/tools/index.test.ts,
conversation_rendering/index.test.ts, rate_limiter.test.ts = theirs − statsd/instrumentation
mocks. global_agents.test.ts = theirs (matches theirs' implementation). workos/branding/
webhook tests per §3.

## enabled_models.test.ts (the flagged next red) — driven

`NODE_ENV=test FRONT_DATABASE_URI=… npx vitest run --root front
front/lib/model_tiers/enabled_models.test.ts` → **12 passed / 9 failed**. The run FIRST
caught a real syntax error (config.ts getter insertion truncated getConvertAPIKey) —
fixed by rebuilding config.ts from pristine ours + verified insertion. The remaining 9
failures are ALL the known catalog-assumption class (T8P1-models-tests S2 family): the
suite's `resolveStreamModel` fixtures expect unservable upstream-catalog models
(gpt-5.6-luna leading Auto, gpt-6-luna flag path, claude-sonnet-5-5 / claude-opus-5-5,
claude-sonnet-5-5 in cost-capped) while this deployment's servable-only catalog resolves
claude-sonnet-5 / glm-4-7-flash / deepseek-chat — and the three degradation-report tests
cascade from the same pool assumptions. Fix pattern is established (fixture remap to
servable pool heads, no assertion weakening); not executed here — budget.

## UNRESOLVED (successor continues here)

1. **enabled_models.test.ts 9 fixtures** — remap to servable pool heads per
   T8P1-models-tests pattern (inventory in §enabled_models).
2. **Tests not yet merged** (still ours-placeholders): provider_credentials.test.ts,
   connectors.test.ts, email_trigger.test.ts, generation.test.ts (ours has the
   pause/re-open-handle expectations), assistant.test.ts (ours has the #399 BYOK-overlay
   case), pod_manager/helpers.test.ts (ours has self-heal cases — likely still passes,
   self-heal was ported). Method: theirs' suite + re-add ours' cases per source resolution.
3. **pod_tasks/tools/index.ts**: only the resolveAgentIdByName rename applied; theirs'
   getWritablePodContext adoption + handler-level alignment not done (ours' priority/dueAt
   handlers kept; verify against theirs' write-path permissions shape).
4. **Cargo.lock**: converging `cargo update` owed on the next core build.
5. **conversation_branch_resource class**: the tsgo-oracle branch importers were in
   conversation.ts (taken theirs — branch refs gone) and conversation.test.ts /
   branches.test.ts (NOT on my list). Verify those two were resolved elsewhere or strip.
6. **summary.ts LLM pick** still `GPT_5_4_MINI_MODEL_ID` (unservable in this deployment —
   same class as the Oct-13 schedule fix); remap when touching it next.
7. Full tsgo + biome + suites not run (ban) — expect stragglers from the merged hunks,
   especially around: agent_usage (searchConsumptionAnalytics generics), exports
   (consumption-scope consts), skill_management handler types, pod_manager helpers
   (fetchReadablePod vs theirs' inline fetch — verify the ours' helper still exists or
   inline theirs' auth.can gate), login.ts (cells-free path).
