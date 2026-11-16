# UA-T10 (#453): verification sweep + equivalence report — change report

Date: 2026-11-16 · Branch: `ws-4/upstream-absorb` (worktree `/home/dust/dust-upstream-absorb`) ·
Range: **uncommitted on top of `dba88123c3`** · Files: 36 tracked modified + 1 new packet
(`docs/upstream-absorb/packets/T10-verification-equivalence.md`) · **+274 / −110**.
Task (operator): run the final verification sweep (tsgo classification, four green suites,
oxlint probe, editor-grants chain dry-run) and produce the file-by-file equivalence proof
`merged == rebrand_script(upstream@851fba0b)` with a residual GAP count ≈ 0.

## What was asked / what was done

Asked: (A) verify the absorb tree — classify every tsgo error into missing-dep / genuine /
test-fixture, re-run the four green suites, probe oxlint, rehearse the ~13-script
editor-grants chain owed by T9 on a rehearsal DB verifying the 86-groups/84-group_agents
outcome shape; (B) diff the merged tree against the ua-transform archive export and classify
every residual file ENGINEERING / PACKET-RESOLVED / MANUAL / GAP. Fix only trivially-provable
issues; write the proof packet.

Done: tsgo driven 575 → 480 with every error classified (103 dep-class, 116 test-fixture,
261 genuine); 4 suites green 27/102/21/100; oxlint probe ran (1.68.0, 375 errors, census
taken); chain rehearsed end-to-end on a rebuilt intermediate DB after landing 3 script
repairs and one prod-impacting redis fix; equivalence diff over 1,711 file-level deltas with
**GAP = 0**. Packet written with the full tables.

## Walkthrough

### 1. The load-bearing fix — `front/lib/api/redis.ts` (+1 line)

```diff
 import config from "@app/lib/api/config";
+import { resolveRedisTlsSocketOptions } from "@app/lib/api/redis_tls";
 import logger from "@app/logger/logger";
```

**Code:** restores the missing import of `resolveRedisTlsSocketOptions` from the existing
`front/lib/api/redis_tls.ts`; the call site at line ~112 was already present.
**Logic:** the fork's redis client resolves TLS socket options from env (the redis_tls
module); the T8-rest merge of redis.ts kept the call but dropped the import. Found live: 7
of 15 chain scripts died with `ReferenceError: resolveRedisTlsSocketOptions is not defined`
the moment they initialized the cache client.
**Technical:** redis.ts compiles into front-api AND front-workers — any production boot with
`REDIS_CACHE_URI` set would hit the same ReferenceError on first cache use. This is the
merge's most serious surviving runtime bug; the rehearsal converted it from a tsgo footnote
(TS2304, 1 error) into a proven fix.

### 2. OpenSearch type renames — 24 analytics/observability files (T7's documented mapping)

```diff
-  total_credit_micro?: estypes.AggregationsSumAggregate;
+  total_credit_micro?: estypes.AggregationsValueAggregate;
-  top_agent?: estypes.AggregationsMultiBucketAggregateBase<TopAgentBucket>;
+  top_agent?: estypes.AggregationsMultiBucketAggregate<TopAgentBucket>;
```
(also `AggregationsCardinalityAggregate`/`AggregationsMaxAggregate` → `AggregationsValueAggregate`;
`AggregationsSingleBucketAggregateBase` → `AggregationsSingleBucketAggregate`;
`AggregationsStringTermsAggregate` → `AggregationsTermsAggregate<string>`;
`AggregationsStringTermsBucketKeys` → `AggregationsKeyedBucketKeys<string>`;
`AggregationsCompositeAggregate` → `AggregationsCompositeBucketAggregate`;
`estypes.SortResults` → `estypes.SearchSortResults`; `: estypes.Sort` → `: SearchSort`)

**Code:** pure type-annotation renames in files that import `opensearchtypes as estypes`
(the fork's client); no runtime bytes change.
**Logic:** upstream analytics code was written against `@elastic/elasticsearch` 8.15 type
names; T8P1 swapped the import path but not the member names. T7 had already established
the exact mapping for credit_usage.ts; this extends it to the remaining files. All target
types verified present in installed `@opensearch-project/opensearch@2.13.0` api/types
(`AggregationsValueAggregate { value; value_as_string? }` matches every usage — `agg.value`,
`agg.value_as_string`).
**Technical:** clears 84 tsgo errors with zero cascades (verified by re-runs). One rename
family was REVERTED after empirical arbitration: `estypes.Sort`/`SortCombinations[]` →
`SearchSort` in `lib/{skill,agent}_search/ranking.ts` cascaded 2→4 (`SearchFieldSort` literal
mismatch) — those 2 errors stay classified genuine (b4, structural alias needed).
Net: −97 tsgo errors across the runs (67 + 3 + 7 + 20 renames/rounds).

### 3. Duplicate/dead-line deletions — 5 files

- `front/lib/api/assistant/observability/overview.ts`: removed `import type { estypes } from "@elastic/elasticsearch"` — the file's line 1 already binds `opensearchtypes as estypes`; the second binding was the swap-miss (2×TS2300 + TS2307).
- `front/lib/api/tables.ts` (−5) and `front/lib/api/poke/plugins/data_sources/remove_old_documents.ts` (−4): deleted orphaned `span?.setTag(...)` statements — the tracer import was already removed by the observability purge; T6C's documented pattern is exactly "span tag statements deleted with the wrapper".
- `front/scripts/sandbox_image_build.ts` (−5): deleted the duplicate `import { formatSandboxImageId, getSandboxImageFromRegistry, type SandboxImageId } from "@app/lib/api/sandbox/image"` — both sides' import blocks were kept; the retained block is the superset (has `devSandboxImageId`).
- `front/lib/project_task/start_agent.ts` (+2): added `dueAt, priority,` to `buildTaskKickoffPrompt`'s destructuring — the function's own type block declares both and the body reads them; a pure ours/theirs hybrid miss.

### 4. Sparkle logo export GAP — `sparkle/src/logo/platforms/index.ts` (+31) and `registry.ts` (+92)

**Code:** index.ts restored to upstream's 128-export list + the fork's `ZohoLogo` (129);
registry.ts restored to theirs + `import ZohoLogo`/`ZohoLogo,` registry entry.
**Logic:** the merge kept the fork's shorter export lists while carrying all 32 new logo
.tsx components — an inconsistent state (components unreachable, 28 tsgo errors downstream
in resources_icons/ConversationActions/providers-types through the stale dist).
**Technical:** src is now consistent; the visible errors persist until `npm run -w sparkle
build` regenerates dist (reviewer step, TC §2) — classified (a4), not fixed here since
builds were outside the sanctioned command set.

### 5. Editor-grants chain repairs — two migration scripts

**`front/migrations/20260921_delete_agent_editor_groups.ts` (27 lines):**
```diff
-import { GroupAgentModel } from "@app/lib/models/agent/group_agent";
...
-  const agentLinks = await GroupAgentModel.count({...});
+  const agentLinksResult = await frontSequelize.query(
+    `SELECT COUNT(*)::int AS count FROM group_agents WHERE ...`, ...);
...
-    await GroupAgentModel.destroy({ where: {...}, transaction });
+    await frontSequelize.query(
+    `DELETE FROM group_agents WHERE "workspaceId" = :workspaceId AND "groupId" IN (:groupModelIds)`,
+    { replacements: {...}, type: QueryTypes.DELETE, transaction });
```
**Code/Logic/Technical:** the exact UA-T9 Fix-2 idiom applied to the chain's terminal
script — GroupAgentModel was excised (T6B) but the table lives until post-deploy
20260921134234; raw SQL inside the same transaction preserves the script's semantics
(count references → delete batch → re-count verify).

**`front/migrations/20260903_backfill_agent_editor_grants.ts` (+60):**
```diff
-  const agent = AgentResource.fromAgentConfigurationModel(auth, configuration);
+  const [agent] = await AgentResource.dangerouslyFromConfigurationModels(auth, [configuration]);
```
plus `fetchLegacyEditors` rewritten: raw-SQL `groups ⋈ group_agents` by
`agentConfigurationId` + `kind='agent_editors'` (0 groups → [] tolerating absence as the old
isDeletionFlow path did; >1 → throw as before) → `GroupMembershipModel` active-window findAll
→ `UserModel` sIds → `UserResource.fetchByIds`. Imports added: `frontSequelize`,
`GroupMembershipModel`, `UserModel`, `QueryTypes`.
**Code/Logic/Technical:** both called APIs were removed by the agents-table split — and
upstream's own copy of this script is broken identically (they retired it; ours must RUN it
at cutover to preserve permissions, hence the repair). Behavior note: the fork's special-case
throw for draft/global agents with exactly-one editor group now returns members instead —
moot on this data (drafts have no editor groups); recorded in the packet.

### 6. New file — `docs/upstream-absorb/packets/T10-verification-equivalence.md`

The proof packet itself: classification tables (A1), suite results (A2), oxlint census
(A3), chain rehearsal numbers + repairs (A4), equivalence census (B), verification ledger.

## Architecture impact

```mermaid
flowchart LR
  subgraph rehearsal
    dump[(prod dump 2.3MB)] -->|pg_restore| t10[(ua_t10 @ :5433)]
    t10 -->|97 SQL| pre[pre-deploy phase]
    pre -->|3 scripts| agents[agents table 75]
    agents --> chain[15 editor-grants scripts]
    chain --> grants[group_permissions 82]
  end
  chain -.repairs forced.-> redis[front/lib/api/redis.ts]
  chain -.repairs forced.-> mig0903[20260903 script]
  chain -.repairs forced.-> mig0921[20260921 script]
  redis --> prodapi[front-api / front-workers builds]
```

- The redis.ts fix rides the next front roll — without it any REDIS_CACHE_URI consumer
  crashes; with it, TLS resolution behavior is identical to pre-absorb fork main.
- The two migration-script repairs unblock the UA cutover runbook step 6 (T9 §1) — the
  chain is now proven executable end-to-end on prod-shaped data.
- The type renames make the analytics layer typecheck-able against the installed opensearch
  2.13 — no behavior change; they narrow the remaining genuine work to the flat-call/envelope
  class (b2/b3) owned by the opensearch-migration area.
- Sparkle src restoration re-attaches 31 platform logos to the public surface (resources
  picker icons); dist rebuild at install time publishes them.

## Pros and cons

**Pros**
- redis.ts: one line converts a prod-boot crash class into a non-issue; proven by 7 failing → 15/15 passing scripts.
- Chain rehearsal on real prod data: the 86/84 → 93/0 outcome shape is now measured, not predicted; grantedRole-all-NULL verified as correct (0 provisioned groups), zero orphans, agents/conversations untouched.
- tsgo 575→480 with a complete, reproducible classification — the 480 splits 103/116/261 with every subclass owning a documented remediation path.
- Equivalence: GAP=0 with zero conflict markers tree-wide — the absorb's file-level provenance is fully accounted.

**Cons**
- `fetchLegacyEditors` rewrite drops the fork's draft/global-agent special-case throw (edge difference recorded; benign on this data).
- The ranking.ts Sort rename was reverted — 2 errors remain that need a structural type alias, not a rename.
- oxlint probe ran on 1.68.0 (not the 1.86.0 pin); its 375 errors (219 noRawSql) are a real debt line for the reviewer's lint gate.
- NODE_ENV=test breaks ops scripts (CLS transaction assertion) — the rehearsal ran them under development; the runbook should note the mode explicitly.

## Risks & follow-ups

- **Deploy risk (closed):** redis.ts import loss was live in every front build since the absorb merge — verify the next roll's healthz + a cache-touching action.
- The 261 genuine tsgo errors remain open work (packet tables b1–b9); largest coherent block is the opensearch flat-call/envelope family (44 errors, 7 files).
- Reviewer obligations at install: package.json delta (TC list incl. @elastic/elasticsearch, tiptap-collab/table, peggy, pseudolocale, re2-wasm), `npm run -w sparkle build` (clears 28), sdks build, then tsgo should read ≈377.
- `IndustrY_PAGE_MAP` (marketing) is a pre-existing fork rebrand cosmetic — flagged, not touched.
- ua_t10 DB left on :5433 for inspector re-query; redis 6399 shut down; nothing outside the worktree persisted (logs in /home/dust/t10-*.log).

## Verification (run this session, verbatim)

- tsgo run1: 575 errors · run2 (after fix batch 1): 485 · run3 (batch 2): 478 (+2 reverted ranking = 480 classified: 103 a / 116 c / 261 b).
- Suites: models 27/27 · conversation 102/102 · enabled_models 21/21 · agent_resource 100/100 · post-fix smoke models 27/27.
- oxlint: 1.68.0, 7,261 files, 0 warnings / 375 errors (t10-oxlint.log).
- Chain: pg_restore exit 0 (86 groups/84 group_agents/ledger 81) → pre-deploy 97/97 "Migrations applied." → backfills agents=75, nullAgentId=0, headmismatch=0 → 15 scripts dry-run then --execute ALL exit 0 → post: groups 93 (0 agent_editors/space_editors), group_agents 0, group_permissions 82 (agent 58/frame 16/space 8), orphan checks 0/0, conversations 357, agent_messages 466.
- Equivalence: diff -rq 1,711 file deltas; 0 conflict markers; GAP=0 (census tables in the T10 packet §B).
