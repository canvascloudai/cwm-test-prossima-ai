# UA-T9 (#452): database migration plan and rehearsal

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`.
Evidence base: a LOGICAL DUMP of the prod front DB (`dust_front`, 2.3 MB custom-format)
taken via the SSM-bastion pattern (bastion `i-0577960959558ea64`, launched +
TERMINATED same run; creds from `prossima-prod-secret-front` via tunnel env only,
never argv/logs), restored into a disposable local `ua_rehearsal` DB
(localhost:5433, postgres 18). Prod was never written. Logs + dump live in
`/home/dust/dust/.scratch/t9-rehearsal/` (untracked).

## 0. How migrations run in this tree (the conventions that shape the plan)

- Automated surface = `front/migrations/pre-deploy/*.sql` + `post-deploy/*.sql`,
  applied by Umzug (`scripts/db/migration-runner.ts`) via `psql -f` per file,
  **one statement per transaction** (autocommit — partial application is possible),
  ledger = `schema_migrations(name, phase)`, ordering = lexicographic per phase,
  no down migrations, `mark-*` = "record as applied without running".
- The 339 flat `front/migrations/*.ts` files are NOT runner migrations — they are
  historical ops scripts (`npx tsx migrations/<file>.ts --execute`, batched,
  workspace-scoped, dry-run without `--execute`). Three of them are load-bearing
  for the agents-table split (see §3).
- Prod ledger state (from the dump): 81 entries (60 pre + 21 post) = exactly the
  fork-main file set, byte-identical names/phases, nothing missing, nothing extra.
- Pending after absorb merge: 129 upstream-new phased files → 127 after the dfs
  exclusion below (97 pre-deploy + 30 post-deploy).

## 1. Ordered execution plan + dfs exclusion (decision Q2)

Exclusion mechanism chosen: **delete the two files in the worktree** (`git rm`):
- `front/migrations/pre-deploy/20261009151605_create_dfs_tenants.sql`
- `front/migrations/pre-deploy/20261013213801_add_dfs_object_ids.sql`

Rationale: the runner has NO skip-list; its only skip primitive (`mark-pre-deploy`)
writes a false "applied" row into every environment's ledger and would still create
dfs tables on any DB that runs plain `migration:apply`. Deletion is the honest
state — dfs code is excised (T6B), no model references dfs tables, and no other
migration references `dfs_tenants`/`dfs_user_folders`/`dfsObjectId` (grep-clean).
Fresh dev/test DBs are unaffected either way (schema comes from `model.sync`, not
migrations). Verified in rehearsal: `dfs_tenants` absent after the full run.

### The deploy-window execution order (what the rehearsal proved works)

```
1. npm run migration:apply:pre-deploy        (97 files, all OK)
2. roll new code (front-api/front-workers)
3. npx tsx migrations/20260828_backfill_agent_identities.ts --execute     (FIXED, §4)
4. npx tsx migrations/20260915_backfill_agent_current_version.ts --execute (FIXED, §4)
5. npx tsx migrations/20260915_backfill_agent_head_fields.ts --execute
6. editor-grants chain (see §5 — REQUIRED before step 7 to preserve permissions)
7. npm run migration:apply:post-deploy       (30 files, all OK)
```

Do NOT run plain `npm run migration:apply` (pre+post back-to-back): post-deploy
`20260828110852_enforce_agent_identity.sql` hard-fails until step 3 has run
(demonstrated: `check constraint "agent_configurations_agent_id_not_null_check" ...
is violated by some row`). `deploy_gate.sh`'s front-migrate leg runs both phases —
the UA cutover must split it as above.

### Full ordered list (Umzug order = filename sort)
PRE-DEPLOY (97, Umzug lexicographic order):
  1. 20260713164535_add_user_edited_inputs_to_agent_mcp_actions.sql
  2. 20260727092332_add_is_restricted_to_skills_to_mcp_server_views.sql
  3. 20260727135138_add_reason_to_membership_upgrade_requests.sql
  4. 20260728151011_add_reasoning_tokens_to_run_usages.sql
  5. 20260728162231_set_autovacuum_analyze_scale_factor_on_large_tables.sql
  6. 20260728223702_add_agent_message_consumption_items.sql
  7. 20260729142338_add_authentication_to_sandbox_functions.sql
  8. 20260729142921_add_origin_to_sandbox_function_invocations.sql
  9. 20260729153513_add_pool_cap_override_expires_at_to_memberships.sql
 10. 20260730131801_add_sandbox_reaper_kill_requested_sleeping_index.sql
 11. 20260730140943_add_user_identity_to_sandbox_functions.sql
 12. 20260731105444_add_dust_run_id_to_agent_step_contents.sql
 13. 20260731152015_add_require_upgrade_request_reason_to_credit_usage_configuration.sql
 14. 20260731154825_add_usage_type_to_run_usages.sql
 15. 20260731163831_skill-default-availability.sql
 16. 20260731172006_skill_version_default_availability.sql
 17. 20260803100000_add_workspace_id_index_to_sandbox_env_vars.sql
 18. 20260804094318_add_is_admin_controlled_to_project_metadata.sql
 19. 20260804140545_add_frame_tabs_to_project_metadata.sql
 20. 20260804163500_add_tabs_order_to_project_metadata.sql
 21. 20260805092806_add_file_id_index_to_skill_file_attachments.sql
 22. 20260805100000_add_rich_fields_activation_recommendations.sql
 23. 20260805154500_add_execution_mode_to_sandbox_functions.sql
 24. 20260806120000_add_activation_work_areas.sql
 25. 20260807130634_add_compact_ui_view_to_activation_pods.sql
 26. 20260807150000_add_bundle_sha256_to_sandbox_functions.sql
 27. 20260810141711_add_reconciled_credit_to_agent_message_consumption_items.sql
 28. 20260811104625_create_workspace_plan_limit_overrides.sql
 29. 20260811160000_add_limits_to_workspace_plan_limit_overrides.sql
 30. 20260812095255_add_llm_run_usage_lifecycle.sql
 31. 20260812102242_create_file_system_nodes.sql
 32. 20260812144057_add_file_system_mutation_journal.sql
 33. 20260812161724_add_file_system_blob_cleanup_queue.sql
 34. 20260813145341_add_generated_files_lookup_index.sql
 35. 20260817141519_add_default_stake_to_sandbox_functions.sql
 36. 20260817205010_add_activation_pod_kind.sql
 37. 20260818120000_make_activation_work_area_pod_id_not_null.sql
 38. 20260818165651_add_dependencies_statistics_on_group_permissions.sql
 39. 20260818171006_add_ws_group_index_to_group_permissions.sql
 40. 20260818192234_add_conversations_trigger_id_index.sql
 41. 20260818200000_add_conversation_participants_conversation_id_index.sql
 42. 20260819120000_make_activation_work_area_user_id_nullable.sql
 43. 20260819134521_add_file_system_node_id_to_files.sql
 44. 20260819150000_rename_trigger_execution_modes_to_pools.sql
 45. 20260821144553_drop_group_vaults_fk.sql
 46. 20260821160000_add_space_grants_index_to_group_permissions.sql
 47. 20260821164021_add_credit_spend_checkpoint_status_column_to_agent_messages.sql
 48. 20260824122407_add_covering_step_content_index_on_tool_executions.sql
 49. 20260826074252_make_conversation_mcp_server_view_user_id_nullable.sql
 50. 20260826122416_prepare_frames_v2_schema.sql
 51. 20260826194254_add_run_key_to_consumption_items.sql
 52. 20260827113019_add_consumption_events.sql
 53. 20260827120000_add_agent_message_consumption_modes.sql
 54. 20260827164821_add_service_tier_to_run_usages.sql
 55. 20260827171452_add_sso_scim_overrides_to_workspace_plan_limit_overrides.sql
 56. 20260828103155_add_agent_identity.sql
 57. 20260828113937_add_manually_requested_space_ids_to_skills.sql
 58. 20260831125421_create_model_degradations.sql
 59. 20260902073052_add_frames_v2_index_to_files.sql
 60. 20260905120000_backfill_membership_credit_state.sql
 61. 20260909141830_add_attributed_skill_ids_to_agent_message_consumption_items.sql
 62. 20260909161843_add_granted_role_to_groups.sql
 63. 20260910120000_add_granted_seat_type_to_groups.sql
 64. 20260911120529_keys_role_default_builder_to_user.sql
 65. 20260911155553_file_viewer_daily.sql
 66. 20260914181712_file_domain_grants.sql
 67. 20260915120000_seed_file_viewer_daily.sql
 68. 20260915182505_add_expiration_to_model_degradations.sql
 69. 20260915204651_add_current_version_to_agents.sql
 70. 20260915211031_add_head_fields_to_agents.sql
 71. 20260915212000_agents_head_fields_not_null.sql
 72. 20260916095316_add_use_workspace_credentials_to_run_usages.sql
 73. 20260917103310_add_source_to_agent_suggestions.sql
 74. 20260921124500_add_credit_spend_checkpoint_threshold_awu_credits_to_credit_usage_configuration.sql
 75. 20260921172349_add_credit_spend_checkpoint_threshold_to_agent_configurations.sql
 76. 20260922095534_create_group_pinned_items.sql
 77. 20260923174123_soft_delete_tags.sql
 78. 20260923180000_add_batch_suggestions.sql
 79. 20260923210934_create_frame_publications.sql
 80. 20260925143714_add_title_to_agent_suggestions.sql
 81. 20260928174500_add_updated_by_user_id_to_batch_suggestions.sql
 82. 20260928223612_add_locale_to_workspaces.sql
 83. 20260929125410_add_pool_cap_override_previous_awu_credits.sql
 84. 20260929152838_add_group_limit_to_groups.sql
 85. 20261001120000_add_limit_group_to_agent_messages.sql
 86. 20261001170000_soft_delete_discord_bot_data_sources.sql
 87. 20261005095341_exclude_pending_skills_from_name_unique_index.sql
 88. 20261006181605_add_condition_to_global_feature_flags.sql
 89. 20261007120000_add_shared_usage_limit_to_groups.sql
 90. 20261007120100_add_shared_usage_limit_group_to_agent_messages.sql
 91. 20261009101457_add_pronouns_to_users.sql
 92. 20261009120000_add_memory_file_path_to_conversations.sql
 93. 20261009134118_add_cause_to_membership_upgrade_requests.sql
 94. 20261009173656_create_agent_suggested_prompts.sql
 95. 20261014120000_add_reasoning_effort_to_run_usages.sql
 96. 20261014133838_add_required_tools_to_frame_publications.sql
 97. 20261016120000_drop_unused_front_columns.sql

POST-DEPLOY (30):
  1. 20260712120000_drop_legacy_sandbox_env_vars_unique.sql
  2. 20260730103134_add_composite_index_to_fix_slow_performance_for_conversation_participants.sql
  3. 20260730140944_drop_authentication_from_sandbox_functions.sql
  4. 20260803071008_remove_conversation_branchs_and_model_tiers_tables..sql
  5. 20260803093039_create_new_index_for_messages_and_drop_irrelevant_indexes.sql
  6. 20260804180000_drop_provisioning_source_from_project_metadata.sql
  7. 20260806154450_drop_activation_triggers.sql
  8. 20260807112434_require_run_usage_for_consumption_items.sql
  9. 20260813105754_drop_compact_ui_view_from_activation_pods.sql
 10. 20260818200100_drop_legacy_conversation_participants_conversation_id_fk.sql
 11. 20260819120001_drop_user_id_from_activation_work_areas.sql
 12. 20260819150100_sweep_trigger_execution_modes_to_pools.sql
 13. 20260819160000_make_trigger_execution_mode_not_null.sql
 14. 20260821120000_drop_group_skills_table.sql
 15. 20260826203000_drop_consumption_item_run_index.sql
 16. 20260828110852_enforce_agent_identity.sql
 17. 20260905120001_drop_dead_spend_cap_credit_state_columns.sql
 18. 20260906125536_drop_management_mode_from_vaults.sql
 19. 20260908151717_Remove_isAdminControlled_field.sql
 20. 20260911103000_drop_space_id_from_sandbox_tables.sql
 21. 20260911140000_sandbox_functions_publication_id_not_null.sql
 22. 20260915120000_backfill_file_viewer_daily.sql
 23. 20260916160000_bound_skill_descriptions.sql
 24. 20260916163819_bound_skill_configuration_name_length.sql
 25. 20260917120000_drop_trialing_and_trial_period_days.sql
 26. 20260921134234_drop_group_agents.sql
 27. 20260930124938_drop_labs_transcripts.sql
 28. 20261007120200_drop_group_limit_columns.sql
 29. 20261009120000_drop_database_file_system.sql
 30. 20261013142604_drop_title_from_agent_suggestions.sql

## 2. Conflict check — upstream-new vs our fork's own migrations

Our fork's own phased migrations (all applied in prod, all present in the absorb
tree with identical names — ledger cross-check 81/81, `fork-not-in-absorb: []`):

| Migration (ours) | Objects | Upstream-new collision? |
| --- | --- | --- |
| pre-deploy/20260918121044_add_free_access_fields_to_coupons.sql | coupons free-access columns | NONE — no upstream-new file touches `coupons` |
| pre-deploy/20260918142014_add_stripe_customer_id_to_workspaces.sql | workspaces."stripeCustomerId" | NONE — only upstream workspaces DDL is `add_locale` (different column) |
| pre-deploy/20261016225246_add_due_at_and_priority_to_project_todos.sql | project_todos."dueAt"/"priority" | NONE — no upstream-new file touches `project_todos` |
| post-deploy/20261023000000_rename_rebrand_legacy_identifiers.sql | renames dust* columns/tables/constraints → uday* | NONE — zero dust-named identifiers anywhere in the 129 upstream-new files (only our rebrand file itself references `dust*`); none of its renamed-away names are referenced by upstream DDL |

Other conflict classes checked:
- **Umzug ledger keys**: `(name, phase)` pairs unique by construction (fork-only file
  set ⊂ absorb file set, byte-identical). No `schema_migrations` writers in any
  migration. The Umzug "lock" is not a table here (storage is the ledger itself);
  concurrent runs are an ops concern, not a file-conflict one.
- **Sequences**: all new tables use fresh `bigserial`/dedicated sequences
  (`agents_id_seq`, etc.); our DB-swap `setval` corrections ride the dump; no
  shared sequence names.
- **Constraint/index names**: enforced empirically by the rehearsal — every
  CREATE INDEX/CONSTRAINT across the 127 files succeeded against the prod schema.
- **Objects the rebrand renamed away**: upstream files reference only names that
  still exist post-rebrand (the 15 early post-deploy files applied cleanly before
  the expected agents-split stop).

## 3. Agents-table split vs our manually-edited rows

Upstream's split is incremental, not a one-shot move:
- `20260828103155` (pre): create `agents(sId, workspaceId)` + nullable
  `agent_configurations.agentId` FK.
- `20260828110852` (post): enforce `agentId` NOT NULL (CHECK→validate→SET NOT NULL)
  + unique `(agentId, version)`.
- `20260915204651` (pre): `agents.currentVersion` NOT NULL DEFAULT 0.
- `20260915211031`/`20260915212000` (pre): head fields (`name`, `status`, `scope`,
  `reinforcement` NOT NULL; `lastReinforcementAnalysisAt`, `templateId` nullable)
  + partial unique `(workspaceId, name) WHERE status='active'`.
- The data movement lives in three FLAT SCRIPTS (not runner migrations):
  `20260828_backfill_agent_identities.ts` → `20260915_backfill_agent_current_version.ts`
  → `20260915_backfill_agent_head_fields.ts` (this order: head-fields reads the
  currentVersion pointer).

Assumptions audited against our manual rows (doc-collector DB-swap v1, ireps-scout
DB-swaps, Ops-Copilot swap — sIds `epBKD2Hu47` v1..v14 starting at version **1**,
`qPJfeawj59` v0..v8, `lpaCYkDUlh` v0..v3, plus stale swap drafts):

| Backfill assumption | Our data | Verdict |
| --- | --- | --- |
| Group versions by `sId` | all rows carry the swap-written sId | OK |
| `currentVersion := MAX(version)` | 0 sIds where active ≠ max-version (SQL: 0 rows) | OK — head fields copy from the true current row |
| head fields NOT NULL source | agent_configurations name/status/scope/reinforcement NOT NULL, 0 NULLs | OK |
| `agent_unique_active_name` (workspaceId,name WHERE active) | 0 duplicate active names per workspace | OK — stale draft rows are `draft`, exempt |
| identity insert shape | **BREAKS**: stock script inserts only (sId, workspaceId) | FIXED in worktree (§4) |
| orphan identities | 0 (identities only created for sIds having configs) | OK |

Out-of-sequence version starts (doc-collector begins at v1 — no v0 row) break
NOTHING: nothing assumes a v0 row exists; `currentVersion` points at MAX (14) and
the version-0 default is only a column default, not a lookup. Direct status flips
(archived v1..v13 + active v14) match the assumptions exactly.

Rehearsal result for the manual rows specifically (post-run):
```
epBKD2Hu47 | currentVersion=14 | doc-collector | active | visible | 14 versions, active=14
qPJfeawj59 | currentVersion=8  | ireps-scout   | active | visible |  9 versions, active=8
lpaCYkDUlh | currentVersion=3  | Ops-Copilot   | active | hidden  |  4 versions, active=3
(+ each stale draft row got its own identity, currentVersion=0, status=draft)
```

## 4. Rehearsal log (verbatim numbers) + failures and fixes

Setup: dump restored into `ua_rehearsal` (pg_restore exit 0, no errors).
Pre-state counts: workspaces 8, users 9, conversations 357,
agent_configurations 134 (75 sIds), agent_messages 466, triggers 6 (all
executionMode NULL), keys 8, group_agents 84, templates 0, sandbox_functions 0,
`agents` table absent, ledger 60+21.

Run 1 — pre-deploy: **97/97 applied, exit 0.** Agents created empty; both NOT-NULL
enforcers passed trivially (empty table); all 134 agent_configurations.agentId NULL.

Run 2 — post-deploy (naive): **FAILED at file 16** `20260828110852_enforce_agent_identity.sql`:
`ERROR: check constraint "agent_configurations_agent_id_not_null_check" of relation
"agent_configurations" is violated by some row` (15 earlier files applied and stayed
applied). Expected — this is why §1's order interleaves the scripts.

Run 3 — stock identity backfill: **FAILED**:
`null value in column "name" of relation "agents" violates not-null constraint`
(its own header comment admits it predates the head-fields columns). Redis warnings
(`REDIS_CACHE_URI is required`) are non-fatal fallbacks.

**Fix 1 (worktree)** `20260828_backfill_agent_identities.ts`: the identity INSERT is
now `INSERT ... SELECT DISTINCT ON ("sId") ... ORDER BY "sId", version DESC` carrying
`name/status/scope/reinforcement/lastReinforcementAnalysisAt/templateId` from the
agent's own highest-version config row — provably the fixed point of the 3-script
pipeline (current_version points at MAX(version), head_fields copies from the
currentVersion row ⇒ both later scripts confirm rather than repair). Re-run: exit 0 —
identities created 10+13+52=75, versions attached 14+23+97=134, orphans 0; 0 rows
with NULL agentId; 0 duplicate sIds.

Run 4 — stock current-version backfill: **FAILED at load**:
`Cannot find module '@app/lib/models/agent/group_agent'` — T6B excised the model the
historical script imports (its own header: "uses removed agent editor group APIs").

**Fix 2 (worktree)** `20260915_backfill_agent_current_version.ts`: drop the excised
import; reproduce `GroupAgentModel.destroy(...)` as the equivalent raw
`DELETE FROM group_agents WHERE "workspaceId"=... AND "groupId" IN (...)` (the table
still exists until post-deploy `20260921134234` drops it). Re-run: exit 0 — 15 agents
re-pointed (9+3+3), orphans 0, final self-check "still has" errors 0.

Run 5 — head-fields backfill ran once TOO EARLY (before run 4, against default-0
pointers): exit 0 but mis-synced 11 agents from version-0 rows — caught by the
consistency SQL, re-run after current_version repaired them (1+3+7 updated).
Ordering dependency proven, encoded in §1.

Run 6 — post-deploy retry: **FAILED again at the same file**:
`constraint "agent_configurations_agent_id_not_null_check" ... already exists` —
run 2's statement 0 had committed (autocommit per statement) before its VALIDATE
failed; the file was not retry-safe.

**Fix 3 (worktree)** `post-deploy/20260828110852_enforce_agent_identity.sql`: prepend
`ALTER TABLE ... DROP CONSTRAINT IF EXISTS "agent_configurations_agent_id_not_null_check";`
— reachable only after a partial failure (a completed run is ledger-recorded and
never re-runs), and re-add+validate is exactly the retry semantics in every state.
(20260915212000_agents_head_fields_not_null.sql shares the pattern but can never
partially fail in this plan — it runs on an empty table.)

Run 7 — post-deploy: **15/15 remaining applied, exit 0.**

Final: `migration:check` → pre-deploy "All migrations applied." + post-deploy "All
migrations applied." Ledger 157 pre + 51 post = 208 = 210 absorb files − 2 dfs.
Post-state counts: workspaces 8, users 9, conversations 357, agent_configurations 134,
agents 75, agent_messages 466, triggers 6 (all `user_pool`), keys 8, templates 0.
Dropped-and-gone: group_agents, conversation_branches, labs_transcripts_configurations,
file_system_nodes, activation_nudges, group_skills (+ allowed_advanced_models trio).
dfs_tenants absent (exclusion verified). Consistency: 0 agents with head fields ≠
currentVersion row; 0 agents with currentVersion ≠ MAX(version); 0 agentId NULLs.

## 5. Required interleave beyond the agents split (flag for the cutover runbook)

The editor-grants chain (flat .ts) must run between pre- and post-deploy or the
post-deploy drops destroy live permission semantics: prod has 86 groups (43
`agent_editors`, 16 `regular_auto`, 9 `space_editors`, 8 `system`, 8 `global`,
1 `skill_editors`, 1 `regular_manual`), 84 group_agents rows, 32 group_permissions
(16 agent + 16 frame). Chain (date order): 20260817 skill_editor_user_grants →
20260819 space_editors_to_regular_auto → 20260825 open_space_admin_manager_members /
reset_open_space_members → 20260828 skill_manually_requested_spaces (+ the two
`restore_*_memberships` incident-repair scripts — audit before use) → 20260903
agent_editor_grants → 20260908 global_space_member_group → 20260909 group_granted_role
→ 20260910 repair_agent_editor_memberships → 20260915 fix_regular_auto_group_reader_grants
→ 20260917 remove_open_space_reader_auto_group_members → 20260918 skill_global_space →
20260921 delete_agent_editor_groups. Caveat: these are historical scripts and may hit
the same excised-import class as Fix 2 — dry-run each (no `--execute`) in the T10
window and repair as needed. The remaining ~40 flat scripts are upstream ops
one-offs (model renames, MCP sunsets, analytics backfills) — optional for the
cutover, to be triaged by feature in T10.

## 6. Pre-prod sanity SQL (run read-only against prod BEFORE the cutover)

```sql
-- 1. Ledger correspondence: must equal the fork file set (81 rows, no extras/missing)
SELECT phase, count(*) FROM schema_migrations GROUP BY phase;          -- 60 / 21
SELECT count(*) FROM schema_migrations WHERE name LIKE '%dfs%';        -- 0
-- 2. agent_unique_active_name safety (must be 0)
SELECT count(*) FROM (
  SELECT w.id, a.name FROM agent_configurations a JOIN workspaces w ON w.id=a."workspaceId"
  WHERE a.status='active' GROUP BY w.id, a.name HAVING count(*)>1) d;
-- 3. head-field sources NOT NULL (must be 0)
SELECT count(*) FROM agent_configurations
WHERE name IS NULL OR status IS NULL OR scope IS NULL OR reinforcement IS NULL;
-- 4. templateId FK safety (must be 0)
SELECT count(*) FROM agent_configurations c
WHERE c."templateId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM templates t WHERE t.id=c."templateId");
-- 5. active row must be the max version (currentVersion points at MAX) — must be 0
SELECT count(*) FROM (
  SELECT "sId", max(version) AS mv, max(version) FILTER (WHERE status='active') AS av
  FROM agent_configurations GROUP BY "sId") x
WHERE av IS NOT NULL AND av <> mv;
-- 6. multiple active versions per sId (would violate the unique index) — must be 0
SELECT count(*) FROM (
  SELECT "sId" FROM agent_configurations WHERE status='active'
  GROUP BY "sId" HAVING count(*)>1) y;
-- 7. trigger sweep inputs (informational: NULL/fair_use/programmatic all map to pools)
SELECT COALESCE("executionMode",'<NULL>'), count(*) FROM triggers GROUP BY 1;
```

## 7. Worktree changes (this ticket, uncommitted by instruction)

- DELETED: the two dfs migrations (§1, decision Q2).
- FIXED: `20260828_backfill_agent_identities.ts` (head fields at insert),
  `20260915_backfill_agent_current_version.ts` (excised GroupAgentModel import),
  `post-deploy/20260828110852_enforce_agent_identity.sql` (retry-safe constraint prelude).
