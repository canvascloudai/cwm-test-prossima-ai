# Change report — UA-T9 (#452): database migration plan and rehearsal

- **Task**: order + rehearse the upstream-absorb front DB migrations against a prod
  logical dump; exclude the dfs migrations (decision Q2); fix only provably-broken
  migration pieces; never write prod.
- **Date**: 2026-11-16 · **Branch**: `ws-4/upstream-absorb` (worktree
  `/home/dust/dust-upstream-absorb`) · **Range**: uncommitted, fixed point `448e1b77c5`.
- **Files**: 5 tracked (2 deleted, 3 modified, +54/−186) + 1 new untracked doc.
- **Full technical packet**: `docs/upstream-absorb/packets/T9-migration-rehearsal.md`
  (ordered 127-file list, conflict analysis, verbatim rehearsal log, sanity SQL).

## What was asked / what was done

Asked: enumerate and order the merged tree's migrations honoring the pre/post-deploy
runner convention, exclude the two dfs migrations per Q2, conflict-check against the
fork's own migrations, analyze the agents-table split against our manually-edited
agent rows, and rehearse everything against a restored prod dump locally — stopping
at failures and fixing files only when provably correct.

Done: prod front DB dumped read-only via the SSM bastion (terminated after), restored
into a local `ua_rehearsal`; the full runner sequence executed with three deliberate
failure demonstrations and three surgical fixes; final state `migration:check` green
on both phases (157 pre + 51 post ledger rows = 208 = 210 files − 2 dfs); all five
backfill-assumption audits passed on real prod data; the deploy-window execution
order (phases + interleaved flat scripts) is now proven, not theorized.

## Walkthrough

### 1. `front/migrations/pre-deploy/20261009151605_create_dfs_tenants.sql` — DELETED (−67)

**Code**: created `dfs_tenants` (sequence, table, pkey via CONCURRENTLY, unique
workspace index, FK to workspaces) — the tenant registry for upstream's distributed
filesystem.
**Logic**: decision Q2 — dfs code is excised (T6B removed the Rust tree, providers,
models); the runner has no skip-list, so file deletion is the only mechanism that
excludes the DDL from every environment without falsifying the `schema_migrations`
ledger (the alternative, `mark-pre-deploy`, writes an "applied" row for SQL that
never ran).
**Technical**: grep-proven zero remaining references to `dfs_tenants` in any
migration; rehearsal-verified absent after the full run; fresh dev/test DBs are
unaffected because their schema comes from `model.sync`, not migrations.

### 2. `front/migrations/pre-deploy/20261013213801_add_dfs_object_ids.sql` — DELETED (−109)

**Code**: added nullable `dfsObjectId` columns to `vaults`/`conversations`/`files`
and created `dfs_user_folders` (+sequence, indexes, FKs).
**Logic/Technical**: same Q2 rationale; nullable columns on existing tables would
otherwise be created-then-never-used schema drift against models that no longer
declare them.

### 3. `front/migrations/20260828_backfill_agent_identities.ts` — hunk 1: new SQL constant (+34)

```diff
+const INSERT_IDENTITIES_SQL = `
+  INSERT INTO agents (...)
+  SELECT now(), now(), source."sId", source."workspaceId", ... source."templateId"
+  FROM ( SELECT DISTINCT ON ("sId") ... FROM agent_configurations
+         WHERE "workspaceId" = :workspaceId AND "sId" IN (:agentIds)
+         ORDER BY "sId", version DESC ) AS source
+  ON CONFLICT DO NOTHING`;
```

**Code**: one raw statement creating identity rows with full head fields
(name/status/scope/reinforcement/lastReinforcementAnalysisAt/templateId) taken from
each sId's highest-version configuration row.
**Logic**: the stock script inserted only `(sId, workspaceId)` — valid in upstream's
staged timeline (head fields nullable) but fatal in our single absorb deploy where
the full pre-deploy phase (incl. `20260915212000` NOT NULL) runs before any script.
Sourcing from the MAX(version) row is provably the pipeline's fixed point:
current_version points at MAX(version), head_fields copies from the currentVersion
row ⇒ the later scripts confirm rather than repair the values written here
(rehearsal: head-fields re-run updated only the rows a premature earlier run had
mis-synced, then 0 differences remained).
**Technical**: `DISTINCT ON ... ORDER BY version DESC` scans per-batch per-workspace
(rows selected already carry workspaceId — no cross-workspace bleed);
`ON CONFLICT DO NOTHING` reproduces the old `ignoreDuplicates` semantics against
the global `agents_s_id` unique index; ON ERROR_STOP keeps the single-statement
failure atomic. Audited preconditions on prod data: 0 NULL head-field sources,
0 templateId orphans (all NULL), 0 duplicate active names per workspace.

### 4. same file — hunk 2: bulkCreate → raw INSERT (+7/−5)

```diff
-        await AgentModel.bulkCreate(
-          missingAgentIds.map((sId) => ({ sId, workspaceId: workspace.id })),
-          { ignoreDuplicates: true, transaction }
-        );
+        await frontSequelize.query(INSERT_IDENTITIES_SQL, {
+          replacements: { workspaceId: workspace.id, agentIds: missingAgentIds },
+          type: QueryTypes.INSERT, transaction,
+        });
```

**Code**: the insert now executes the head-fields-carrying SQL inside the same
transaction as the agentId attach update; `AgentModel` import stays (still used by
the existingIdentities lookup).
**Logic**: keeps create + attach atomic per batch exactly as before — only the
insert shape changed.
**Technical**: rehearsal before/after: exit 1 `null value in column "name"` →
exit 0, 75 identities (10+13+52), 134 attached (14+23+97), 0 orphans.

### 5. `front/migrations/20260915_backfill_agent_current_version.ts` — hunk 1: import removed (−1)

```diff
-import { GroupAgentModel } from "@app/lib/models/agent/group_agent";
```

**Code**: drops the import of a model T6B excised.
**Logic**: the script failed at module load (`Cannot find module ...group_agent`)
— historical script, frozen against a tree that no longer contains its dependency.
**Technical**: `@ts-nocheck` hid this from typecheck; only execution exposes it —
the same class awaits the ~40 other flat scripts (packet §5 flags the dry-run
obligation).

### 6. same file — hunk 2: destroy → raw DELETE (+12/−3)

```diff
-  await GroupAgentModel.destroy({
-    where: { groupId: groupModelIds, workspaceId: workspace.id },
-    transaction,
-  });
+  // UA-T9 fix: GroupAgentModel was excised with the dfs/group_agents sunset; the
+  // table still exists until post-deploy 20260921134234_drop_group_agents.sql,
+  // so the destroy is reproduced as the equivalent raw DELETE.
+  await frontSequelize.query(
+    `DELETE FROM group_agents WHERE "workspaceId" = :workspaceId AND "groupId" IN (:groupModelIds)`,
+    { replacements: { workspaceId: workspace.id, groupModelIds },
+      type: QueryTypes.DELETE, transaction });
```

**Code**: byte-equivalent DELETE replacing the Sequelize destroy, same transaction,
same predicate shape.
**Logic**: this path runs only for orphan identities (agents rows with no configs);
our fixed identity backfill creates orphans never (0 in rehearsal), so the path is
dead code on our data — but it must be *runnable* for the script to load at all.
**Technical**: safe ordering window — the script runs before post-deploy drops
`group_agents`; rehearsal exit 0, 15 pointers updated (9+3+3), 0 "still has" errors.

### 7. `front/migrations/post-deploy/20260828110852_enforce_agent_identity.sql` — retry-safe prelude (+8/−1)

```diff
+ALTER TABLE "public"."agent_configurations" DROP CONSTRAINT IF EXISTS "agent_configurations_agent_id_not_null_check";
 ALTER TABLE "public"."agent_configurations" ADD CONSTRAINT "agent_configurations_agent_id_not_null_check" CHECK("agentId" IS NOT NULL) NOT VALID;
```

**Code**: before adding the temporary NOT VALID check constraint, drop any leftover
of the same name.
**Logic**: psql runs each statement in its own transaction; the rehearsal's first
post-deploy attempt failed at VALIDATE *after* statement 0 committed, so the retry
aborted with "already exists" — the file was not re-runnable after a partial
failure, which is exactly the state a corrective mid-deploy leaves behind.
**Technical**: reachable only post-partial-failure (a completed run is
ledger-recorded and never re-runs); in every reachable state drop+re-add+validate
reproduces the intended semantics; the sibling NOT-NULL enforcer
(`20260915212000_agents_head_fields_not_null.sql`) shares the pattern but cannot
partially fail in this plan (it validates an empty table), left untouched.
Rehearsal: retry went from `already exists` → 15/15 applied.

### 8. `docs/upstream-absorb/packets/T9-migration-rehearsal.md` — NEW (untracked)

The ticket's deliverable: runner conventions, the 7-step deploy-window order, the
full ordered 97+30 list, the fork-conflict table (zero collisions), the
manual-agent audit table, the verbatim rehearsal log, the §5 editor-grants interleave
flag, and the §6 pre-prod sanity SQL (7 checks, all currently 0/expected on prod data).

## Architecture impact

Migration layer only — no runtime code touched. The absorb DB path is now a
specification:

```mermaid
flowchart TD
  subgraph "UA cutover window"
    A[1. pre-deploy: 97 SQL] --> B[2. roll front-api/workers]
    B --> C[3. identity backfill FIXED]
    C --> D[4. current-version backfill FIXED]
    D --> E[5. head-fields backfill]
    E --> F[6. editor-grants chain - T10 dry-run]
    F --> G[7. post-deploy: 30 SQL]
  end
  G --> H{migration:check}
  H -->|both phases green| OK[(agents 75 rows, agentId NOT NULL)]
```

Consumers that shift behavior: `deploy_gate.sh`'s front-migrate leg (runs both
phases back-to-back — will fail until the scripts interleave is honored); every
agent read path in the absorbed code (now resolves via `agents.currentVersion` +
head fields, which the backfills populate); group-based agent permissions (must be
migrated by the §5 chain before post-deploy drops `group_agents`).

## Pros and cons

**Pros**: deploy order is rehearsal-proven end-to-end on real prod data; the three
fixes unbrick exactly the failure modes the rehearsal exposed, each with a
written proof of correctness; dfs exclusion is total and grep-verified; manual
agent rows (doc-collector v14, ireps-scout v8, Ops-Copilot v3) verified correct
post-split, including the no-version-0 shape.
**Cons**: fix 3 changes an upstream file, so future upstream absorbs will see it as
our divergence (documented in-file, trivially re-appliable); the identity backfill's
head-field sourcing bakes in "current = MAX(version)" — true for 100% of our rows
(sanity SQL §6.5 guards it) but not a universal invariant (upstream's own
current-version script makes the same assumption); the editor-grants chain is
specified but NOT rehearsed (T10 scope) — permissions data (86 groups, 84
group_agents rows) is at stake if step 6 is skipped.

## Risks & follow-ups

- Runbook must split front-migrate into pre/post around the scripts — plain
  `migration:apply` bricks at file 16 of post-deploy (demonstrated).
- The ~40 un-rehearsed flat scripts may hit the Fix-5 excised-import class; dry-run
  each before the cutover (packet §5).
- `20260915212000` head-fields NOT NULL passes only because agents is empty when it
  runs; any out-of-order re-apply (e.g. a stray mark+re-run) would need the same
  retry-safe prelude treatment.
- Sanity SQL §6 is the pre-flight gate for the cutover — run it read-only first.

## Verification

- Dump/restore: `PG_DUMP OK (2.3 MB, 130s)`, bastion `i-0577960959558ea64`
  TERMINATED; pg_restore exit 0, zero errors.
- Pre-deploy run: exit 0, `"count":97`; post-deploy naive run: exit 1 at
  `20260828110852` (constraint violated) — 15 files applied before the stop.
- Identity backfill: exit 1 (NULL name) → after fix exit 0 (75/134/0); current-version:
  load failure → after fix exit 0 (15 pointers, 0 orphans); head-fields re-run after
  ordering correction: exit 0, consistency SQL 0 diffs both directions.
- Post-deploy final: exit 0 `"count":15`; `migration:check`: both phases
  "All migrations applied."; ledger 157+51; `dfs_tenants` absent; dropped tables gone.
- Not run: tsgo/vitest (no runtime code touched; edited .ts files are `@ts-nocheck`
  historical scripts — validated by execution instead), full flat-script chain.
