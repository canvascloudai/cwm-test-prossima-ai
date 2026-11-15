# UA-T6 group C — deleted-upstream reconciliation (ticket #449)

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`. Input:
`/tmp/t6-deleted.txt` (51 paths we deleted that upstream had modified) +
`/tmp/tsgo-t5d.log` (error classes). Convention source: our own dd-391 purge
commit `5acc8688b4` ("server-side Datadog purge") — delete statsd/tracer calls
and imports outright, keep surrounding logic, remove test mocks/assertions for
deleted modules, delete files that exist only for a deleted subsystem.

## Error classes eliminated

### `@app/lib/utils/statsd` (13 t5d errors) + bare-name refs
Pattern (purge-conformant): remove the import line and each
`statsDMetrics.*` call; drop locals that only fed deleted calls; keep
logger calls and all functional logic.

| File | What was done |
| --- | --- |
| `front/lib/api/llm/llm.ts` | Deleted statsd-only private helpers `getTelemetryTags`/`getLatencyTelemetryTags`; renamed `emitStreamAttemptTelemetry` → `recordAttemptTelemetry` keeping only the retained `recordLLMAttempt` (model-health) leg; removed the 3 emit call sites; imports trimmed. |
| `front/lib/api/llm/telemetry.ts` | Kept types + `llmAttemptLogFields` (log fields are retained behavior). Deleted the three statsd-only emitters (`emitLLMDurationMs`, `emitLLMTimeToFirstEventMs`, `emitLLMTimeToFirstTokenMs`) and the now-unreferenced tag helpers (`requestedReasoningEffortTag`, `serviceTierTags`); statsd + `assertNever` imports gone. |
| `front/lib/api/frames/publish_timing.ts` | Upstream-new timing file with real importers (`build_and_publish.ts`, `publication_storage.ts`) — kept; removed the statsd distribution + `regionConfig` import; the `logger.info` step timing stays. |
| `front/lib/api/llm/health/counters.ts` | Upstream-new redis model-health subsystem — kept; removed `model_health.write_error.count` increment (catch comment reworded to "Swallowed"). |
| `front/lib/api/llm/health/transitions.ts` | Same subsystem; removed `model_health.transition.count` increment; log line + doc comment kept (reworded "Logs and counts" → "Logs"). |
| `front/lib/utils/cache.ts` | Removed `recordCacheReads`/`recordCacheWrite` helpers + metric consts + their 5 call sites (the purge's reportCacheMetrics precedent); `warnCacheFailure` and all cache semantics untouched. |
| `front/lib/api/actions/servers/triggers_management/tools/index.ts` | Removed 5 `tools.triggers_management.*` increments + import; 3 now-unused `owner`/`agentConfiguration` declarations removed. |
| `front/lib/model_constructors/stream/clients/openai_responses.ts` | Removed `llm_flex_fallback.count` increment + import; the `tags` const stays (logger.warn uses it). |
| `front/lib/resources/agent_step_content_resource.ts` | Removed 3 `agent_step_content.fetch.count` increments + import. |
| `front/lib/resources/group_permission_resource.ts` | Removed `statsDClient = statsDMetrics` alias + 3 `group_permissions_cache.read` increments + import. |
| `front/lib/resources/group_permission_cleanup.ts` | Removed 2 `group_permissions_cache.invalidate` increments + import. |
| `front/lib/api/llm/run_lifecycle.test.ts` | Upstream-new test file. Deleted the three metric-verification describes ("LLM stream telemetry", "LLM served service tier telemetry", "LLM batch telemetry") and the statsd spy + `callsNamed`/`tagsOf`/`spyTelemetry` helpers + 4 now-dead stream-class/trace-context helpers; kept the persistence/billing describes; stripped the one increment spy/assert inside "non-batch LLM run persistence" (its `logger.warn` assertion stays). |
| `front/lib/utils/cache.test.ts` | Deleted the metrics-only test "counts hits, misses and Redis errors per cache" + the statsd mock/hoisted const; all behavioral cache tests kept. |
| `front/lib/api/prestop.test.ts` | Source `prestop.ts` is already clean (main parity); test still mocked the deleted module — removed `statsDClient` hoisted member, `vi.mock("@app/lib/utils/statsd")`, and 4 metric assertions (kept the behavioral ones incl. `duplicatePreStopPromise === firstPreStopPromise`). |
| `front/lib/api/redis-hybrid-manager.test.ts` | Removed the unused statsd `vi.mock` block. |
| `front/temporal/agent_loop/lib/agent_loop_context_provider.test.ts` | Removed the unused statsd `vi.mock` block. |
| `front/temporal/agent_loop/lib/get_output_from_llm.test.ts` | Source is main's clean version (no `reportInputTransformations` — purged as statsd-only; `withPeriodicHeartbeat` private). Deleted the statsd mock + the `reportInputTransformations` describe (metric-only); KEPT upstream's 4 `withPeriodicHeartbeat` behavioral tests and made them possible by exporting `withPeriodicHeartbeat` from `get_output_from_llm.ts` (1-word change; function is retained live code). |
| `front/scripts/debug/send_dummy_statsd_metric.ts` | Deleted — exists only to exercise statsd; not on main. |
| `front/lib/client/CONTRACTS` | Upstream-new doc listed `lib/utils/statsd.ts` in the forbidden server-import list — reference removed (rule 3). |

### `@app/logger/tracer` (5 t5d errors)
Pattern: unwrap `tracer.trace(name, opts, async (span) => BODY)` to `BODY`
(span tag statements deleted with the wrapper), remove the import.

| File | What was done |
| --- | --- |
| `front/lib/api/analytics/consumption/facet_catalog.ts` | Two unwraps: catalog-load helper → `return fn();`, outer catalog list → direct call of the `*WithoutTracing` variant. |
| `front/lib/api/analytics/consumption/facets.ts` | Three unwraps: bucket fetch → forwards to `*WithoutTracing`; `resolvedLabels` → direct `resolveDimensionLabels(...)` call; outer facets entry → direct forward. |
| `front/lib/api/assistant/conversation/destroy.ts` | `destroyConversation` body unwrapped one dedent level; no other change. |
| `front/lib/resources/sandbox_function_invocation_resource.ts` | Unwrapped `tracer.trace("sandbox.function.execute", ...)` around `sandbox.exec(...)`; also removed the two `recordSandboxFunctionRun` calls + import (see next class). |
| `front/lib/resources/sandbox_function_invocation_resource.test.ts` | Removed the hoisted `tracerMocks`, the `vi.mock("@app/logger/tracer")` proxy block, and 5 span-tag assertions; behavioral assertions kept. |

### `@app/lib/api/sandbox/instrumentation` (2 t5d errors)
Upstream's module is statsd/tracer-only (startup-phase spans + run metrics) —
stays deleted per dd-391. `recordSandboxFunctionRun` call sites removed from
`sandbox_function_invocation_resource.ts` (both call sites with their
metric-rationale comments; the exec/normalize logic untouched).

### `@app/lib/api/sandbox/telemetry` (1 t5d error)
Test-of-deleted-module deleted: `front/lib/api/sandbox/telemetry/index.test.ts`
(+ empty `telemetry/` dir removed). Same rule applied to
`front/lib/api/sandbox/instrumentation.test.ts` (dd-391 precedent: tests of
deleted instrumentation modules go with the module).

### Checked and already consistent (zero action)
- `front/lib/api/llm/usage_metrics.ts`: zero import/require refs anywhere. All
  live "usage_metrics" strings are the analytics EXPORT TABLE enum value
  (`usage_metrics_export` — a different, present module) in routes/UI/swagger.
- `front/lib/api/files/processing/image_converter/index.ts`: zero references.
- `front/lib/duration_recorder.ts`: zero references outside docs history.
- `front/temporal/agent_loop/activities/instrumentation.ts`: zero references.
- `conversation_branch_resource` (5 t5d errors): NOT in the 51-path list —
  another group's deletion set. Out of scope here.

## Per-path reference status after the pass
Full-path `git grep -F <path>` over the tree (docs/AGENTS.md/change-reports
excluded as history): **zero exact references for all 51 paths.** Breakdown:

- Code/doc modules (14): all zero — see classes above; `.junie/` merge backup
  `guidelines.md~HEAD` (a stray copy of the deleted file) removed, empty dir
  gone; `design_docs/SECRET_SWAP_DESIGN.md` only in the absorb RESOLUTION-LOG
  (program documentation of the deletion itself).
- `connectors/src/types/shared/text_extraction/transform*.ts`: connectors'
  surviving `text_extraction/index.ts` is self-contained (does not import
  them); `types/index.ts` re-export still resolves; front keeps its own
  separate copies.
- Sandbox image telemetry (`enrich.lua`, `fluent-bit.*`): no refs in Dockerfile
  path, `bun_build.ts`, `pod_package.ts`, workflows, or `build-uday-sandbox.yml`.
- Logos: front code references only front's SURVIVING variants
  (`Uday_Logo.png`, `Uday_LogoSquare.png/.svg`, …) — none point at a deleted
  front asset. Mobile `x/adrsimon` xcassets match on their own asset names,
  not repo paths. `uday_avatar_full.png` references resolve against front's
  surviving copy (the deleted one was marketing's).
- Marketing logo references (`ComparisonTableSection.tsx` →
  `Uday_Logo_White.svg`, `brand-resources.tsx` → `Uday_Brand_Logo.zip` +
  `brand_ressources_logos.svg`): still present but BYTE-IDENTICAL to
  origin/main's accepted state (main deleted the marketing assets and kept the
  code refs) — left unchanged per "our fork's own conventions"; not merge
  damage.

## UNRESOLVED / hand-offs

1. **Concurrent-session collision (highest priority).** While this packet ran,
   a parallel absorb session in this SAME worktree created UNTRACKED
   resurrections of deleted files: `front/logger/tracer.ts`,
   `front/lib/utils/statsd.ts`, `front/lib/api/sandbox/instrumentation.ts`
   (plus their scope's `front/lib/api/file_system/types.ts`,
   `front/lib/api/files/mount_path.ts`, `front/lib/api/sandbox/pod_mounts.ts`)
   and modified `front/lib/api/file_system/sandbox/gcs_sandbox_mount_adapter.ts`
   to import `traceSandboxStartupPhase` from the deleted instrumentation (3
   call sites). These violate the no-resurrection decision (dd-391 + this
   packet); the resurrected `statsd.ts` also fails tsgo (`hot-shots` was purged
   from package.json). NOT touched here — the other session owns those files
   mid-flight. Their packet must either strip the instrumentation calls or the
   program must arbitrate.
2. **Connectors (out of scope, connectors ticket's list).**
   `connectors/src/connectors/google_drive/temporal/file/content_memory_telemetry.ts`
   imports `@connectors/types/shared/statsd` — that module was deleted by
   dd-391 (not by t6, so not in my 51; no t5d error since the log is
   front-only). The file has real exports (payload-size helpers) used by 3
   production files — strip the statsd usage there the same way, don't delete
   the file.
3. **Pre-existing cross-cutting classes seen near my files (NOT introduced
   here; line-shift-verified against t5d):** `Authenticator.can`/
   `keyForUsageAttribution`/`includeSelfGrantedGroupInScope` (auth-layer
   group), `RedisUsageTagsType` missing `"group_permissions_cache"` /
   `"model_health"` tags (redis group), `"triggers_management"` not in the
   InternalMCPServers name union (mcp-registry group), `@elastic/elasticsearch`
   dep installs, `searchConsumptionAnalytics` missing export,
   `listRunUsageAttempts`/`fetchManualMemberGroup` API mismatches. Two biome
   grit-plugin findings on untouched lines (raw-SQL advisory lock in
   group_permission_resource.ts:1555, workspace-isolation bypass in
   sandbox_function_invocation_resource.ts:1635) are upstream oxlint-comment
   vs grit-plugin marker mismatches — lint-convergence owner's call.
4. **`.grit/patterns/` lost in the merge** (28 files on origin/main, absent at
   HEAD) while `biome.json` still references 16 of them — every biome run on
   this branch fails with plugin load errors until they are restored (this
   packet restored them as UNTRACKED working copies from origin/main so
   verification could run; they need a tracked restore or a biome.json
   decision).

## Verification
- Full `tsgo --noEmit -p front` after the pass: **zero** errors for every
  t5d class owned here (`@app/lib/utils/statsd`, `@app/logger/tracer`,
  `sandbox/instrumentation`, `sandbox/telemetry`, `usage_metrics`,
  `image_converter`, `duration_recorder`, `text_extraction`). The only
  "statsd" line left is the other session's untracked resurrection failing on
  the purged `hot-shots` dep. Per-file diff vs t5d confirms every remaining
  error in touched files pre-existed (same signature, shifted line).
- t5d's `get_output_from_llm.test.ts` TS2305/TS2459 pair resolved
  (`reportInputTransformations` gone with its describe;
  `withPeriodicHeartbeat` now exported).
- `biome check` clean on all 23 touched files (after restoring `.grit`
  plugins); formatter applied.
- One transient slip during the pass (removed the `ModelResponseEvent` type
  import while a kept stream class still used it) was caught by the full tsgo
  run and fixed immediately.
