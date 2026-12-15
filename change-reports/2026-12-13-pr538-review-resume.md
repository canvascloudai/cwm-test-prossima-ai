# Change report — PR #538 review resume (gaps 11 + 12)

**Task:** resume the pr-review ledger on PR #538 (cost-400 phases 0+1) after two post-close-out commits landed on the branch (2026-12-13); verify the new work end-to-end, find and fix the gaps it introduced.

**Date:** 2026-12-13 · **Branch:** `ws-4/cost-400-phase0-1` (fix worktree `/home/dust/uday-538`, local branch `ws-4/cost-400-phase0-1-fix`, pushed to the PR branch) · **Fixed point:** `dd17342768` (PR head at session start) · **Commits this session:** `d184a8bddb` (gap 11), `c5da1f6b07` (gap 12), this report · **Files touched:** `AGENTS.md`, `infra/aws/alarms.tf`, `infra/aws/README.md`, `change-reports/2026-12-13-pr538-review-resume.md` (+ out-of-repo scratch: `/home/dust/.scratch/pr-538/{gap-11,gap-12,fix-11,fix-12}.md`, `live_check.sh`, `tfrun538.sh`).

## What was asked / what was done

The user asked: verify the PR fixes the issue it focuses on, that it does not break another platform component, and that it merges smoothly. The ledger had 10 gaps from the 2026-12-07 run (7 fixed, 3 open operator questions). Resume findings:

- **Prior fixes intact.** All seven fixed gaps re-verified present at the new head (parity tripwire `check "d7_ecs_service_keys_in_step"` at `alarms.tf:125`; smoke script optional-secondary/expected-peers; `test_qdrant_smoke.sh`; "Replacing the node" runbook; the corrected variables.tf/README passages).
- **The two new commits check out at their core.** `78db24d9a7` (merge of origin/main) brought **zero** infra changes (clean merge — the "smooth" answer); `dd17342768` (front-workers memory 4096→3072 + heap cap 3072→2304) **verified live**: :63 registered from :62 with exactly one env delta (`NODE_OPTIONS`) plus the memory field, 50/50 envs, 40/40 secrets, image unchanged; service steady 16:34 IST; the unrelated `uday-vision-roll` :64 (18:03 IST) **preserved both values** — live state and the branch's code of record agree. `UDAY_SANDBOX_JWT_SECRET` is wired in code on main (the 12-06 strip hazard is retired).
- **Two new gaps found and fixed in this session** (walkthrough below): the record around the landed step still said "deferred" (gap 11), and the step left five passages describing the 4096/3072/17 GB shape — including the description of the very alarm that guards the smaller task (gap 12).

## Walkthrough

### `AGENTS.md` — hunk 1 (new dated work-history entry, gap 11)

```diff
+# Work history
+
+## COST-400 DEFERRED TRANCHE LANDED — front-workers memory 4096 -> 3072 with the NODE_OPTIONS
+## heap cap cut WITH it (3072 -> 2304), watch week clean, live as revision :63 and preserved
+## through :64 — PR #538's dd17342768 (added 2026-12-13)
+...
```

**Code:** a new `##` entry inserted at the top of the work-history section (the repo's newest-first convention), between the header and the 2026-12-09 fireworks entry. No other entries moved.
**Logic:** the branch's newest commit lands a step the 12-01 entry still recorded as deliberately deferred; without this entry, the next session reads "deferred, step owed" and re-derives the decision. The entry also corrects the commit message's watch-week band: claimed "50-53%", CloudWatch midnight-aligned daily maxes Dec 1–12 read **47.8–52.8%** (7 of 12 days below 50) — recorded honestly in the entry.
**Technical:** markdown only; no code path. The entry carries the live verification evidence (:62→:63 deep-diff, :64 preservation, post-step 59–64% baseline) so the numbers survive this session.

### `AGENTS.md` — hunk 2 (dated annotations in the 12-01 entry, gap 11)

```diff
-litellm not resized (Python proxy slow-start at 0.25 vCPU > $8.86) · tika/front-workers memory steps
-deferred (OCR heap warning in TF / NODE_OPTIONS cap + watch week) · the 3
+litellm not resized (Python proxy slow-start at 0.25 vCPU > $8.86) · tika/front-workers memory steps
+deferred (OCR heap warning in TF / NODE_OPTIONS cap + watch week;
+front-workers' step LANDED 2026-12-13 — see the 12-13 entry; tika still
+gated on the OCR load test) · the 3
```

and the "Next" line:

```diff
-**Next**: watch week on the 21 rightsize alarms (any breach = one service, one size step) -> deferred
- memory steps; Phase 2 (temporal-DB merge ~$40,
+**Next**: watch week on the 21 rightsize alarms (any breach = one service, one size step) -> deferred
+ memory steps (front-workers' landed 2026-12-13 — see the 12-13 entry; tika still gated); Phase 2
+ (temporal-DB merge ~$40,
```

**Code:** two prose edits inside the dated 2026-12-01 cost-400 entry.
**Logic:** the entry describes its own date, so its "deferred" statements stay as history; the annotations add the dated pointer instead of rewriting history — the same convention the gap-9 round applied ("dated history entries stay — they describe their own dates").
**Technical:** none beyond the record.

### `infra/aws/alarms.tf` — hunk 1 (alarm-2e block comment, gap 12)

```diff
-# of the 4096 MB task before each exit-137; normal avg-max is ~55%. 85% for
-# 15 minutes catches the climb while there is still ~600 MB of headroom to
+# of the then-4096 MB task before each exit-137. The task is 3072 MB since
+# 2026-12-13 (cost-400 deferred tranche): normal daily max reads ~60%
+# (1.83-1.97 GB; live post-step readings 59-64%). 85% for 15 minutes catches
+# the climb while there is still ~460 MB of headroom to diagnose in. NOTE:
```

**Code:** comment lines only, above `resource "aws_cloudwatch_metric_alarm" "front_workers_memory_high"`.
**Logic:** the old text was 4096-relative ("~600 MB" = 15% of 4096, the alarm-line-to-kill-line distance); at 3072 MB that distance is ~460 MB and the new normal daily max (~60% of the task, live-verified 59–64% post-step) would have read as an anomaly against the stale "~55%" baseline.
**Technical:** none — no attribute touched.

### `infra/aws/alarms.tf` — hunk 2 (the alarm's `alarm_description`, gap 12)

```diff
-  alarm_description = "front-workers memory utilization >= 85% of its 4096 MB task limit ...
-                      The NODE_OPTIONS heap cap is 3072 - pressure above 85% ..."
+  alarm_description = "front-workers memory utilization >= 85% of its 3072 MB task limit ...
+                      (normal daily max ~60%; ... of the then-4096 MB task). The NODE_OPTIONS
+                      heap cap is 2304 (75% of the task, cut with the 2026-12-13 memory step) ..."
```

**Code:** the one non-comment value change of this session: the alarm's human-facing description string. Threshold (85), metric, periods, dimensions, treat_missing_data all untouched.
**Logic:** this description is what the on-call reads when the pre-OOM early warning fires; after the step-down it described a task size that no longer exists (4096/3072 vs the live 3072/2304). The percentage threshold auto-scales with the task size — only the prose lied.
**Technical:** `alarm_description` is a resource attribute: the next plan/apply shows this alarm as **1 in-place update** (UpdateAlarm — no alarm-state loss, no recreate; CloudWatch treats description as metadata). This is the same accepted class as the gap-5 round's six variable/output description strings. Verified by the targeted plan below.

### `infra/aws/alarms.tf` — hunk 3 (2f fleet comment, gap 12)

```diff
-# 4.0 vCPU, memory 21 -> 17 GB across the eleven long-running services,
+# 4.0 vCPU, memory 21 -> 16 GB across the eleven long-running services -
+# front-workers stepped 4096 -> 3072 MB on 2026-12-13,
```

**Code:** comment lines in the 2f right-sizing-watch banner.
**Logic:** 17 GB was the sum with front-workers at 4096 MB; at 3072 the eleven task definitions sum to 16384 MB = 16 GB (CPU unchanged at 4096 units = 4.0 vCPU). The 2f alarms are the documented safety contract for the smaller limits — their arithmetic comment must sum.
**Technical:** none.

### `infra/aws/README.md` — hunk 1 (fleet paragraph, gap 12)

```diff
-The long-running Fargate fleet is right-sized as of 2026-12-01 (cost-400):
+The long-running Fargate fleet is right-sized as of 2026-12-01 (cost-400;
+front-workers stepped down one further GB on 2026-12-13 after a clean watch week):
 ...
-front-api 0.5/2, front-workers 0.5/4-GB since #101, tika 0.5/4, temporal
+front-api 0.5/2, front-workers 0.5/3-GB (4-GB until the 2026-12-13
+step-down; 1/4-GB since #101), tika 0.5/4, temporal
 ...
-**4.0 vCPU / 17 GB across the eleven services at one task each**, against
+**4.0 vCPU / 16 GB across the eleven services at one task each**, against
```

**Code:** markdown prose in the C5/D7 cost section.
**Logic:** the operator's size table of record; the per-service line and the fleet sum must carry the step-down without losing the `#101` history.
**Technical:** none.

### `infra/aws/README.md` — hunk 2 (D7 alarm-table row, gap 12)

```diff
-| `front-workers-memory-high` | ≥85% of the 4096 MB task for 15 min — the pre-OOM warning (the incident peaked at 99.49%). The NODE_OPTIONS heap cap is 3072 of the 4096 MB, ...
+| `front-workers-memory-high` | ≥85% of the 3072 MB task for 15 min — the pre-OOM warning (the 2026-09-01 incident peaked at 99.49% of the then-4096 MB task; normal daily max ~60% since the 2026-12-13 step-down). The NODE_OPTIONS heap cap is 2304 of the 3072 MB, ...
```

**Code:** one table row in the alarm runbook.
**Logic:** mirrors the alarm description — the runbook row is the second place an on-call reads the task's shape; both must agree.
**Technical:** none.

## Architecture impact

No module, interface, or data-flow change — this session's edits are the record (AGENTS.md), comments, and one alarm description string. The live platform already runs the shape the prose now describes (verified before editing). The one plan-visible change is the alarm's in-place description update:

```mermaid
flowchart LR
  subgraph live["Live AWS (verified first)"]
    td63[":63 — mem 3072, cap 2304<br/>(the step, 16:31 IST)"]
    td64[":64 — vision roll preserved<br/>3072/2304 (18:03 IST)"]
    svc[ECS service<br/>steady on :64]
    td63 --> svc
    td64 --> svc
  end
  subgraph code["Code of record (this branch)"]
    tf["ecs_app.tf<br/>memory = 3072, NODE_OPTIONS 2304"]
    alarm["alarms.tf 2e<br/>threshold 85 (auto-scales)<br/>description: 3072/2304 — fixed"]
    readme["README D7 + fleet<br/>16 GB / 0.5-3GB — fixed"]
  end
  tf -.->|"next apply converges<br/>(def re-registers, same values)"| svc
  alarm -->|UpdateAlarm in-place| live
  readme -.->|operator runbook| alarm
```

## Pros and cons

**Pros**
- The record and the runbook now describe the shape that is actually live — verified live *before* editing (gap-5/9 class failures are how prose drifts; this round verified first, then wrote).
- The watch-week band correction (47.8–52.8% vs the commit's "50-53%") is recorded once, at the entry, with the source metric and window.
- The alarm description fix lands while there is post-step baseline data (3.5 h at 59–64%) — the "~60% normal" claim in the new text is measured, not extrapolated.

**Cons / trade-offs**
- `alarm_description` is a real attribute change: the next TF plan/apply carries a 1-resource in-place update on this alarm. Accepted deliberately (the same class the gap-5 round accepted for six variable/output descriptions); an operator who plans before merging will see it and it is explained here.
- The commit message's "50-53%" band cannot be corrected in place (pushed commit; force-push is out of scope for this loop) — the correction lives in the AGENTS.md entry, which is the document later sessions actually read.
- The new AGENTS.md entry duplicates a few numbers (baseline band, cap arithmetic) that also live in the commit message and the tf comments — three carriers for the same fact is the repo's existing style (entry + code comment + PR body), each aimed at a different reader.

## Risks & follow-ups

- **Post-step observation is short.** ~3.5 h of post-step telemetry at review time showed 59–64% of the 3072 MB task — well under alarm 2e (85% = 2611 MB, ~640 MB of headroom). The alarm is the guard; nothing in this change alters it.
- **Open operator questions from the 12-07 run remain open** (unchanged by this session): gap 2 (Qdrant `create_collection.rs` still sends `replication_factor(2)`; the volume-attachment state gap; single-node replacement = outage) and gap 3 (OpenSearch permanently YELLOW; the `number_of_replicas` decision; the SearchRate step's cause). Gap 10's evidence-handling decisions (saved-plan locations, `.scratch/` policy, the two old binary tfplans on disk) also remain the operator's.
- **PR body** still carries the stale "front-workers memory kept 4 GB" lines — outside this loop's writes; paste-ready replacements are in the gap-11 fix reply.

## Verification

- **Live read-only checks** (assumed `ProssimaWorkspacesAdminRole`, region ap-southeast-2; raw JSONs kept outside the repo per the gap-10 rule and shredded):
  - `ecs describe-task-definition` :62/:63 — :63 = mem 3072/cpu 512, deep-diff of the two container definitions shows exactly one env change (`NODE_OPTIONS 3072→2304`), envs 50→50, secrets 40→40, image unchanged.
  - `ecs describe-services` — `prossima-prod-front-workers` ACTIVE 1/1, steady state on **:64**; :64 registered 18:03 IST by the `uday-vision-roll` session with **mem 3072 + cap 2304 preserved**.
  - `cloudwatch describe-alarms` — `prossima-prod-front-workers-memory-high` OK, threshold 85 (percentage — auto-scales with the task).
  - `cloudwatch get-metric-statistics` — Dec 1–12 midnight-aligned daily maxima 47.8–52.8% (the watch week), Dec 13 post-step hourly maxima 59.5–64.3%.
- **Static at head:** parity tripwire, smoke script/optional-secondary, test_qdrant_smoke.sh, runbook heading, corrected variables.tf passages — all prior fixes present at `dd17342768`; `git grep UDAY_SANDBOX_JWT_SECRET` — wired on both main and the branch.
- **This session's edits:** `terraform fmt -check -recursive` → exit 0 · mechanical delta check vs `dd17342768`: every changed line is a `#` comment except the one `alarm_description` string · targeted plan `-target=aws_cloudwatch_metric_alarm.front_workers_memory_high` → exit 0, `Plan: 1 to add, 2 to change, 1 to destroy` — the alarm **updated in-place with exactly one attribute** (`alarm_description`), and the remaining three entries are the front-workers def-replacement + service-update chain (`aws_ecs_task_definition.front_workers` must be replaced — the documented main-pending convergence the PR body's merge note describes; the alarm's dimension on the service drags it) · pre-commit hook on both fix commits: `ggshield-scan ✔`, `check-main-branch ✔`.
- **PR state at close-out:** `MERGEABLE / CLEAN`, all checks green (`React Doctor`, `audit`, `danger-connectors`, `danger-front`, `format-check`, `react-doctor`).
- Not run: the full-repo test suites (no front/core code touched), an untargeted full plan (the targeted plan on the one value-changed resource plus comment-only edits elsewhere was the proportionate proof; the 113-resource pending-set question is `main`'s, unchanged by this branch).
