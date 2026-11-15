# UA-T8 (#451) PART 1 — CORE: internal-server registry + agents/permissions + OpenSearch swap

Branch `ws-4/upstream-absorb`. Upstream = `a23e5bef54` (rebranded dust-tt/dust
@ 851fba0b73). Base = `64ceec08`. Verification was READ-ONLY per ticket (git
show / grep / structural checks; no tsgo/vitest/builds run). `/tmp/tsgo-t7.log`
(1,895 errors) used as the error oracle.

**Operator decision Q4 (binding) honored:** upstream's permission model
(builder role removed, `Authenticator.can` capability checks, group roles)
adopted for the whole wave. Our PR #247 builder-tier relaxations are
superseded (list below); the parts of #247 upstream independently fixed
(read-or-admin listing, restricted-space 404) were already in theirs.

## 1. Internal MCP server registry — final id table

Method: extracted name→id maps from base / ours-main / theirs; every id our
prod may have ever emitted a sId for either keeps its owner or is
legacy-reserved. **One collision found and resolved:**

| Decision | Name | id | Notes |
|---|---|---|---|
| **COLLISION** | `web_session` (OURS) | **1043** (kept) | Upstream assigned 1043 to `user_memory`. sIds are sqids over this id — renumbering web_session would orphan every web_session view/connection sId in prod. Ours wins; entry + `case` in servers/index + snapshots preserved. |
| **COLLISION** | `user_memory` (theirs, new) | **1053** (fresh) | Reassigned beyond both maps (theirs max = 1052) with an in-file comment. Registry order/snapshots updated. |
| RENAME | `triggers_management` (theirs) | 1020 | Upstream renamed our `schedules_management` (same id — name is cosmetic per registry note). Our leftover `schedules_management/` dir (statsd-only delta vs base — zero unique content) DELETED; `activation.ts` skill reference renamed to `triggers_management`. |
| NEW (theirs) | `agent_delegation` | 1045 | no collision with ours |
| NEW (theirs) | `shopify` | 1046 | |
| NEW (theirs) | `workspace_management` | 1048 | (1047 `workspace_people` folded in, legacy-listed by upstream) |
| NEW (theirs) | `cursor_cloud_agents` | 1049 | |
| NEW (theirs) | `building_agents_and_skills` | 1050 | |
| NEW (theirs) | `documents` | 1051 | |
| NEW (theirs) | `self_configuration` | 1052 | |
| REMOVED (theirs, legacy) | file_generation / openai_usage / databricks / primitive_types_debugger / jit_testing | 3 / 32 / 45 / 1004 / 1016 | upstream legacy list adopted verbatim; dirs already gone from the merged tree. |
| REMOVED (theirs, **not** legacy-listed) | `sandbox_functions` / `workday` | 1037 / 1038 | **Fork addition to LEGACY list** — upstream dropped them without reserving; our prod (Pod functions / E-series) may still reference their sIds, so the ids are now reserved with comments. |

83 servers total; ids unique (checked); availability snapshot sorted-by-id and
name-consistent with the registry (checked).

### Registry family files

| File | Decision |
|---|---|
| `front/lib/actions/mcp_internal_actions/constants.ts` | TAKE THEIRS + `web_session` entry (id 1043, our availability auto / `web_session_tools` gate, our #203/#206 comment), `user_memory` id→1053 + collision comment, LEGACY += 1037/1038. Clears all 17 constants.ts oracle errors (8× TS2307 dead-module imports + 9 flag-arg errors — theirs' gating matches the merged feature_flags). |
| `front/lib/actions/mcp_internal_actions/servers/index.ts` | TAKE THEIRS (lazy per-server dynamic imports — upstream startup optimization) + `case "web_session"`. Clears its 8 oracle errors. |
| `front/lib/actions/mcp_internal_actions/input_schemas.ts` | **KEEP OURS** (= theirs + our PR #415 pod-uri hardening: `[^/]+` segments, exported `POD_URI_HINT`, regex message). Theirs' competing inline-description fix not taken; #415 self-heal design is live in prod. |
| `front/lib/actions/mcp_internal_actions/wrappers.ts` | TAKE THEIRS (RegistrableToolDefinition / normalizeToolHandlerOutput / structuredContent model) − statsd (import + 3 `statsDMetrics` calls; empty `enableAlerting` gates kept, `_tags` rename — the fork's #391 convention). Clears wrappers.test.ts oracle errors (old ToolHandlerResult shape). |
| `__snapshots__/mcp_servers_metadata.test.ts.snap` | TAKE THEIRS + `web_session` blocks re-added (both sections, alphabetical placement). Snap is name-keyed — user_memory id change invisible here. |
| `internal_mcp_server_availability.snapshot.json` | TAKE THEIRS + `web_session {1043}` and `user_memory {1053}` in `auto`, sort-by-id order honored (writer sorts by id — verified in internal_mcp_server_availability_snapshots.ts). |
| `mcp_servers_metadata.test.ts` | KEEP OURS (already = theirs + our google_drive-provider regression test from the 2026-10-22 sheets fix). Its 4 implicit-any oracle errors are inference cascades from the old constants.ts. |
| `front/lib/api/assistant/jit/triggers_management.ts` | TAKE THEIRS — the disk file was a mixed residue exporting `getSchedulesManagementServer` while the already-merged `jit_actions.ts` imports `getTriggersManagementServer` (broken link, now fixed). |
| `front/lib/api/actions/servers/schedules_management/` | DELETED (leftover; only-ours delta vs base was the statsd purge — nothing unique). |

## 2. Agents-table + permissions wave (Q4)

All files resolved to upstream's model (take theirs), then the fork's two
systematic transforms applied where theirs still had them: **tracer → plain
async-IIFE** (#391; `front/logger/tracer.ts` does not exist in our tree) and
**statsd → removed** (`front/lib/utils/statsd.ts` does not exist). Ours-unique
deltas were verified file-by-file (base↔ours-main diff) to be nothing else.

| File | Ours-unique vs base | Decision |
|---|---|---|
| `front/lib/resources/space_resource.ts` | rebrand + tracer only | THEIRS (2747-line group-managed-space model: `managementMode` manual/group, GroupSpaceMember/Editor/Viewer grants via permission_utils, open-space reader grants) − 5 tracer blocks. The oracle's `{ isRestricted: true; groupIds… }` / `managementMode` / `Authenticator missing name,kind` error classes in space/spaces tests should clear (tests were already byte-equal to theirs). |
| `front/lib/api/assistant/configuration/agent.ts` | rebrand + tracer only | THEIRS shim (54 lines): `updateAgentConfigurationsScope` now delegates to `AgentResource.bulkUpdate` + `agent_permissions.filterEditableAgents`. The old 20 exports (getAgentConfigurations etc.) are DELETED upstream — importer cascade enumerated in UNRESOLVED-1. |
| `front/lib/resources/agent_mcp_action_resource.ts` | statsd/tracer only | THEIRS − 4 statsd statements − the `enrich_with_output_items` tracer span (hand-unwrapped IIFE). Clears `exit_events.ts` oracle error (`blockForSandboxChild` now present) + agent_mcp_action_resource.test errors. |
| `front/lib/resources/mcp_server_view_resource.ts` | PR #247 `isAdmin`→`isBuilder` floor + rebrand/tracer | THEIRS − tracer. **#247 builder floor superseded by Q4** — makeNew/delete assert `auth.isAdmin()` again, listing uses `auth.can("read"/"admin", …)` (upstream independently adopted the read-or-admin fix). |
| `front/lib/resources/internal_mcp_server_in_memory_resource.ts` | PR #247 `‖ auth.isBuilder()` activation relaxation | THEIRS. Builder tier superseded (activation is system-space `canAdministrate`). |
| `front/lib/resources/remote_mcp_servers_resource.ts` | PR #247 `canAdministrate ‖ isBuilder()` | THEIRS (support email ashish@prossimatech.com already present in theirs). |
| `front/lib/resources/user_resource.ts` | 1 statsd increment + rebrand | THEIRS − statsd. |
| `front/lib/resources/run_resource.ts` | 6 statsd usage metrics | THEIRS − statsd (emitRunUsageMetrics kept as empty-shell method, `_tags` per fork convention). |
| `front/lib/api/audit/workos_audit.ts` | rebrand/tracer | THEIRS + **fork re-add**: `"space.tool_added"` appended to AUDIT_ACTIONS (ours-only action; theirs' list lacks it). |
| `front-api/routes/w/[wId]/spaces/[spaceId]/mcp_views/index.ts` | PR #247 builder gate + global-space guard + audit emission | THEIRS (ensureIsAdmin POST + upstream's own global handling) + **audit emission re-ported** (emitAuditLogEvent space.tool_added block, imports, comment). Builder attach tier superseded per Q4. |
| `front/components/members/Roles.ts` | old builder-role descriptions | THEIRS (ROLE_LABELS/ROLE_NAMES_IN_SENTENCE/ROLE_FILTER_OPTIONS lingui model — clears UserSettingsPopover ROLE_LABELS oracle error; our builder-tier copy superseded). |
| `front/components/spaces/SpaceActionsList.tsx` | old Spinner/not-activated shape | THEIRS (DataTable + useAvailableMCPServers model). |
| `front/components/pages/spaces/SpaceActionsPage.tsx` | passed `isBuilder` prop | THEIRS (prop gone with the role). |
| `front/lib/resources/agent_resource.ts` | (none — already byte-equal to theirs) | no-op, verified. |
| `front/lib/resources/workspace_resource.ts`, `front/lib/iam/workspaces.ts` | (T7-billing area) | already resolved by T7 (verified: deltas are exactly our razorpay/free-plan blocks) — untouched. |
| `front/lib/resources/skill/code_defined/global/activation.ts` | (NOT resolved here) | one-token fix only: `schedules_management` → `triggers_management` in mcpServers (required by the registry rename; the rest of the file stays ours for a later packet). |

**Supersession list (Q4):** PR #247's builder-attach tier (route
`ensureIsBuilder` + resource `isBuilder()` floors in the three MCP resources +
SpaceActionsPage/SpaceList builder display + Roles builder descriptions) —
superseded by upstream's admin + capability model; the 404-fix half of #247
(read-or-administrate) is present in upstream's code. The g3 audit trail
(space.tool_added) — PRESERVED (ported onto theirs' route + AUDIT_ACTIONS).
`getSchedulesManagementServer` onboarding flow — superseded by upstream's
renamed `getTriggersManagementServer` (jit_actions.ts already theirs).

## 3. OpenSearch client swap

Our fork replaced `@elastic/elasticsearch` with
`@opensearch-project/opensearch` (T2). Upstream's merged files imported the
dead elastic package — 49 oracle TS2307s.

- **47 files** import-swapped: `import type { estypes } from "@elastic/elasticsearch"`
  → `import type { opensearchtypes as estypes } from "@opensearch-project/opensearch"`
  (the fork's established alias), incl. 3 front-api test files and
  `store.test.ts`'s value import `Client` (opensearch Client: same
  `{ node }` ctor + `bulk` method for the spy). 2 test files' `vi.mock("@elastic/elasticsearch")`
  → opensearch module path; `backfill_parent_message_id_es.ts` inline
  `import("@elastic/…").Client` type → opensearch.
- **Call-shape conformance (the esSearch idiom)** for the two search modules in
  my set: `api/skills/search.ts` + `api/agents/search.ts` now destructure
  `{ index, ...body }` and call `client.search<EsSearchResponse<Doc, Aggs>>({ index, body })`
  unwrapping `response.body` — mirroring `esSearch` in `front/lib/api/elasticsearch.ts`
  (the OpenSearch client nests the query under `body:` and returns an ApiResponse
  envelope). `aggs`/`from`/`size`/`track_total_hits`/`sort` moved under `body`.
- **Test mocks** (skills/agents/skill_search search.test.ts): the mocked
  `withEs` now (a) unwraps `params.body` before recording — every existing
  flat-request assertion keeps working verbatim — and (b) re-envelopes the
  mock's flat return under `{ body }` because the source reads `response.body`.
  `estypes.SearchRequest` annotations → structural `FlatSearchRequestBody`
  alias (opensearch's SearchRequest is the body-nested spec type).
- `scripts/backfill_parent_message_id_es.ts`: response counters now read
  `response.body.total/updated/noops`.
- `searchConsumptionAnalytics` (T7 seam) untouched and coherent (lives in our
  elasticsearch.ts; consumers swap imports only).

## What this pass should clear in the tsgo oracle

- All 17 `mcp_internal_actions/constants.ts` errors + the 8 `servers/index.ts`
  + wrappers.test/exit_events/mcp_servers_metadata.test cascades (~35).
- The configuration/agent.ts block (28), space_resource.ts block (35), and the
  space/spaces/agent-resource test cascades (~200: the 150-line
  space_resource.test + 29 spaces.test + 28 agent_resource.test + 16
  agent_mcp_action_resource.test errors were against already-theirs tests).
- mcp_server_view_resource (11+9), agent_resource (8), UserSettingsPopover
  ROLE_LABELS, gmail editable-tool `isInternalMCPToolName`.
- All 49 `@elastic/elasticsearch` TS2307s + `api/agents|skills/search` call-shape
  errors (TS2769/ApiResponse-hits class in those two files).

## UNRESOLVED (for later T8 parts / owner packets)

1. **configuration/agent.ts importer cascade** — callers of the deleted old
   API (`getAgentConfiguration(s)`, `getAgentConfigurationsWithVersion`,
   `archiveAgentConfiguration`, `resolveAgentConfigurationIdByName`,
   `filterAgentsByRequestedSpaces`): temporal/scrub_workspace/activities.ts,
   api/projects/default_agent.ts, actions/servers/pod_tasks/tools,
   api/assistant/conversation.ts(+test), configuration/views.ts,
   analytics/agents_export.ts, project_task/start_agent.ts,
   front-api w/[wId]/index.ts, spaces project_metadata.ts.
   (grep-verified post-pass: `getAgentConfigurationsWithVersion` has ZERO
   remaining importers — theirs' agent_mcp_action_resource dropped it.)
   These belong to their own T8-rest areas (temporal-ops / project-tasks /
   MANUAL-EXCEPTIONS / opensearch-migration).
2. **OpenSearch flat-call class in files NOT in this packet** (pre-existing
   oracle TS2769/ApiResponse errors; already-opensearch imports but flat
   `client.update/deleteByQuery/bulk/search` calls):
   agent_search/index.ts(+tests, index_global), skill_search/index*.ts,
   analytics/agent_message_consumption/store.ts(+test), user_search/*,
   analytics/feedback.ts, observability datasource_retrieval*. Owner: the
   opensearch-migration area packet.
3. **front/migrations** (4 files importing @elastic) — untouched per ticket
   rules; compare/backfill scripts that legitimately run dual-stack.
4. `check-bundled-deps.allowlist.json` still lists `@elastic/elasticsearch`
   (stale — nothing imports it now); removal is CI-policy, left to a hygiene
   pass.
5. `pod_functions.ts:233` + `PodSettingsTab.tsx:108` reference the
   `sandbox_functions` FEATURE FLAG which upstream removed from
   feature_flags.ts (pre-existing breakage, not introduced here); sandbox/pod
   packet owns it.
6. `types/user.ts` still defines the `builder` role + isBuilder helpers (T7
   kept them for then-unresolved files); my wave removed the last RESOURCE-file
   references — the definitions can drop when the remaining UI callers'
   packets land.
7. Snapshots (`mcp_servers_metadata.test.ts.snap`) are hand-verified
   structurally; a vitest run should regenerate/confirm byte-exactness (not
   run per ticket rules).
