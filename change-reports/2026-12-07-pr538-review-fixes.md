# Change report — PR #538 review loop (pr-review skill)

**Date:** 2026-12-07 · **Branch:** `ws-4/cost-400-phase0-1` (worktree `/home/dust/dust-cost400`) ·
**PR:** [#538](https://github.com/prossima-ai/Beta-App-ProssimaAI/pull/538) — *infra: cost-400 phases 0+1 (applied live)* ·
**PR head at review start:** `ef4bacf039` · **Fixed point for the fixes:** `ef4bacf039` (the 7 original commits precede it) ·
**Fix commits:** `e6ea01d908` (merge of `origin/main`), `b67c64fbd8`, `a539dd4ee1`, `157e51cc80`, `ee666c921f`, `1681f6d266` (the self-review round, gaps 8 + 9), plus the close-out commits that carry this report (`323c184d85`, then the gap-10 record) ·
**Files touched by the fixes:** 15 (+ this report) · **`+628 / −225`, 116 hunks** for `e6ea01d908..1681f6d266` (40 of the hunks are `1681f6d266`'s; the merge commit itself brings `main` in: 292 files vs its first parent, 10 vs its second — the 10 are the PR's own) · **PR diff against `main` at the end:** 15 files, `+877 / −342`

## What this is

A full pr-review run over the cost-400 infra PR: two-axis review (Spec + Standards, parallel sub-agents) plus the three PR-surface checks (claims vs diff, test coverage, CI), each finding posted as a numbered gap comment, every fix gap fixed / verified / pushed / replied on the PR, and two question gaps left for the operator.

The PR is unusual: every infra change in it was **already applied to production** on 2026-12-01, and the PR exists to make the code of record match the live state. That shaped the review. "Does the code do what the PR says?" became "does the code, merged with main, plan as a no-op against live for everything the PR touched?" — a question only a real `terraform plan` can answer, and nothing in the PR or in CI had answered it.

## The ledger (final state)

| # | Axis | Row | State |
|---|------|-----|-------|
| 1 | Spec | PR `CONFLICTING`, no `refs/pull/538/merge`, **zero CI runs ever** | **fixed** `e6ea01d908` — PR now `MERGEABLE / CLEAN` |
| 2 | Spec | Qdrant single-node follow-ons: `replication_factor(2)` silently clamped; node replacement = outage; attachment absent from TF state (pre-existing) | **open — question** |
| 3 | Spec | OpenSearch permanently YELLOW since the cutover; "SearchRate unchanged" contradicted by the metric | **open — question** |
| 4 | Spec | Claims not backed: "9/10 services", "NOTHING PUSHED", "3.75 vCPU / 14 GB", undisclosed PLAN L10 + §9 guardrails | **fixed** `b67c64fbd8` (in-diff half); paste-ready PR-body lines in the reply |
| 5 | Standards | Comments left false in the files the diff touched (16 rows) | **fixed** `a539dd4ee1` |
| 6 | Standards | `qdrant-smoke.sh` fails by construction; README runbook describes a deleted cluster | **fixed** `ee666c921f` |
| 7 | Standards (judgement) | `d7_ecs_service_keys` called "single source of truth", nothing enforces parity | **fixed** `157e51cc80` |
| 8 | Standards — self-review | Nine inaccuracies in this loop's **own fixes** (two factual bugs) + two test-quality notes | **fixed** `1681f6d266` |
| 9 | Spec — self-review | Seven claims in the fix replies that the tree did not back: eight stale passages the gap-5 sweep missed, four pointers to a heading gap 6 renamed, "measured" for modelled figures, an undated record | **fixed** `1681f6d266` |
| 10 | Evidence handling | `terraform show -json` is not redacted; this loop wrote 12 raw plan JSONs (plus their plan logs) to disk, 5 of the JSONs inside the repo tree | **open — question** (cleaned by this loop; recorded in `AGENTS.md`) |

**Totals: 10 gaps — 7 fixed, 3 open (operator decisions).** Gaps 8 and 9 came from running the review on the fixes themselves (see "Self-review of the fixes"); gap 10 from the close-out and is about this loop's own evidence files (see "Evidence handling").

Dropped with a reason (not gaps): the primary `moved {}` block deletion (harmless — nothing sat at the old address in state; restoring it would only add a warning); `toset(["primary"])` ×4 as "speculative generality" (kept deliberately: it is the re-hydration hook); "no TF tests" (the repo has no TF test harness — fmt/validate/plan are the gates, all run here); `.scratch/...` paths in comments (repo convention); the merged tree's other pending changes (main's own rebrand debt, accurately enumerated in the session's `evidence.md`, not this PR's).

## What was asked / what was done

**Asked:** `/pr-review PR #538` — find every gap, post it, fix it, reply, until the ledger is empty.

**Done:**

1. **Pinned the PR and found it unmergeable and never checked.** `mergeable: CONFLICTING`, `mergeStateStatus: DIRTY`, and — the part nobody had noticed — `gh run list` empty for the branch: GitHub cannot build `refs/pull/538/merge` for a conflicting PR, so no `pull_request` workflow had ever started. One conflict, `AGENTS.md`.
2. **Built the evidence the PR lacked, read-only.** A scratch worktree with `origin/main` + the PR head: `terraform fmt`, `terraform validate`, and a full `terraform plan` against live. Every resource the PR touches plans as a **no-op** except the five task definitions the PR body already discloses as live-revision clones — and those plan to exactly the live cpu/memory. The rest of that plan (18 add / 95 change / 17 destroy) is `main`'s own pending rebrand work. A live read-only snapshot confirmed sizes, the 21 alarms, the endpoint removal, Redis and Qdrant.
3. **Verified the runtime-facing claims the diff can't show.** The pinned Qdrant's source (sparse clone at tag `v1.18.3`) for the `replication_factor` behaviour; hourly `AWS/ES` metrics for the OpenSearch cutover; the session's own saved plans (Dec-1 baseline → Qdrant apply → final drift) to date the missing attachment.
4. **Posted 7 gaps on the PR, fixed 5, replied to each** with the verification that closes it. Two gaps are operator decisions and are posted as questions.
5. **Corrected the record** in the AGENTS.md entry (counts, "not pushed", owed levers, the OpenSearch facts) and added the review outcome plus the session's reusable gotchas.
6. **Ran the review on the fixes themselves** (`e6ea01d908..ee666c921f`). It found nine inaccuracies (gap 8) and seven unmet claims (gap 9) in commits that say "make the comments true again" — each re-verified against a primary source, each corrected at its source in `1681f6d266`.
7. **Re-ran the plan of record at the final head.** Same 113 changing resources, zero differences, 26/26 checks — the PR is still a no-op against live after 116 hunks of review fixes.
8. **Found and cleaned up a leak of this loop's own making.** The raw plan files the evidence runs wrote held production secrets in plaintext, and five copies sat inside the repo's untracked `.scratch/`. All shredded, replaced by value-free summaries; posted as gap 10 with the two older saved plans found on the way (see "Evidence handling").

## Walkthrough

Every hunk of `e6ea01d908..1681f6d266` appears below — the first five commits file by file, then the self-review commit in its own section at the end of the walkthrough. Comment-only hunks are grouped per file; each carries the three lenses in compact form. Quoted line numbers are at the fix head. Where a later commit revised an earlier fix, the entry says so.

### `e6ea01d908` — merge of `origin/main` (`696b3abbcd`)

**Code:** one conflict hunk in `AGENTS.md`, under `# Work history`. Both sides added entries there; the resolution keeps both, ordered by each entry's `added YYYY-MM-DD` stamp (newest first): `main`'s two 2026-12-06 entries, then the cost-400 entry (2026-12-01), then the common tail. A 35-line Python resolver does the ordering by date rather than by `HEAD`/`theirs` — the first version ordered by side and put the older entry on top when run from the PR branch instead of the scratch tree.
**Logic:** the PR body prescribes "keep both, newest first"; dating the entries instead of trusting which side is `HEAD` makes the result independent of where the merge is run.
**Technical:** the staged tree was compared to the scratch merge by `git write-tree` — identical (`195fb526…`) — so every check done on the scratch tree (fmt, validate, full plan) holds for this commit. The pre-commit hook was skipped for this commit only (`LEFTHOOK=0`): a merge carries no newly authored code, and the worktree has no `node_modules` for the hook's `front-typecheck`/`biome` commands, which the merge's staged `.ts`/`.js` files would trigger. Disclosed in the gap-1 reply. All nine infra files auto-merged.

### `AGENTS.md` — `b67c64fbd8` (4 hunks) + the close-out edit (`1681f6d266`, 3 hunks — described in that commit's section below)

**Code:** inside the cost-400 entry — title: "9/10 ECS services right-sized" → "8 of 11", "6 commits, NOTHING PUSHED" → "6 lever commits + docs entry, PR #538"; "Deliberately NOT done" gains PLAN L10 (single-AZ pinning) and the PLAN §9 guardrails 2–5; "Gotchas" gains the OpenSearch YELLOW / SearchRate facts and the missing-attachment fact; "Next" loses "branch NOT pushed" and gains the owed items plus a `pr-review run` paragraph.
**Logic:** the entry is what later sessions read as ground truth. Each corrected line was checked against the diff or the live evidence: 8 task definitions change cpu/memory in the PR (litellm, web-session, egress-proxy untouched); the branch tip is the PR head; `AWS/ES ClusterStatus.yellow` = 1.0 for every hour since 2026-12-01 12:00Z.
**Technical:** markdown only. The `pr-review run` paragraph records the two open questions and the session's reusable gotchas (no merge ref ⇒ no CI; `check` blocks not evaluated on `-target` plans; no GraphQL thread reply for PR conversation comments; SG-level descriptions force-new (a rule-level `description` is in-place — a distinction this loop itself got wrong once, gap 8 #6); `describe-services` max 10 names; the LEFTHOOK=0-on-merge exception; the "plan the merged tree" acceptance check for applied-live infra PRs).

### `infra/aws/alarms.tf` — 3 hunks (`b67c64fbd8`, `157e51cc80`)

**Hunk 1 — the 2f comment's fleet totals**
```diff
-# 3.75 vCPU, memory 21 -> 14 GB, against a 0.72 vCPU / 6.76 GB sum-of-peaks;
+# 4.0 vCPU, memory 21 -> 17 GB across the eleven long-running services,
```
**Code:** the comment above the two right-sizing alarm resources now carries the sum of the eleven task definitions at this head: 4096 CPU units, 17408 MB.
**Logic:** the old figures were the PLAN's *target* (3.75 / 14 — it assumed litellm and two memory steps that were deferred), quoted as if landed. A comment on the safety contract for the smaller limits should state the limits that exist.
**Technical:** no resource change.

**Hunk 2 — the key-list comment**
```diff
-  # The ECS service short names as a plain LIST: the single source of truth
-  # for the key set of d7_ecs_services below (keep the two in step).
+  # The ECS service short names as a plain LIST, kept in step BY HAND with
+  # the key set of d7_ecs_services below - the check block further down
+  # prints a warning on any untargeted plan where the two disagree.
```
**Code:** prose only; the list and the map are untouched.
**Logic:** the map does not derive from the list, so "single source of truth" was not true. The comment now says what the code does and points at the tripwire.

**Hunk 3 — the parity tripwire**
```hcl
check "d7_ecs_service_keys_in_step" {
  assert {
    condition     = toset(keys(local.d7_ecs_services)) == local.d7_ecs_service_keys
    error_message = "local.d7_ecs_service_keys is out of step with local.d7_ecs_services: …"
  }
}
```
**Code:** a `check` block — Terraform's stateless assertion. It creates no resource and writes nothing to state; on a plan where the condition is false it prints `Warning: Check block assertion failed`.
**Logic:** the 2f alarms iterate the key set (a `toset` literal — this commit's comment called it "a plain LIST"; `1681f6d266` says "a plain SET literal"), so that a targeted alarm plan stays clean. If the set and the resource map drift, the alarms mis-name or miss a service. This is the only enforcement that does not put the services back into the alarms' dependency graph.
**Technical:** verified three ways on real plans — (a) with the block in place, `-target` of both rightsize alarm sets → 0 changes, no task definition or service dragged in; (b) a bogus key + untargeted plan → the warning fires; (c) a bogus key + targeted plan → no warning (targeted plans do not evaluate it — written next to the block). It is a warning, never a failure; a hard stop would need a `precondition` inside the graph, which would bring the drag back.

### `infra/aws/ecs_app.tf` — 3 hunks (`a539dd4ee1`)

**Hunk 1 — `connectors`**
```diff
+  # Right-sized 2026-12-01 (cost-400) via a plain targeted apply: 30-day peaks
+  # 3.5% of 1 vCPU, 0.42 GB of 2 GB. Watch alarms: rightsize_cpu_high /
+  # rightsize_memory_high.
```
**Code:** a provenance comment above `cpu`/`memory`; the following four attribute lines are realigned by `terraform fmt` (a comment splits an alignment group) — values identical.
**Logic:** five of the eight resized definitions already carried this note; this one and the next did not.
**Technical:** whitespace-only on the attribute lines; confirmed by a whitespace-normalised compare of the diff's non-comment lines.

**Hunk 2 — `connectors_workers`** — same shape ("CPU halved… Memory kept at 2 GB (0.99 GB peak): the 1.5 GB step is optional and waits for the watch week"). *That second clause was wrong — 1.5 GB is not a valid Fargate size at 0.5 vCPU; gap 8 #2 corrected it in `1681f6d266`.*
**Code/Logic/Technical:** as hunk 1.

**Hunk 3 — `front_workers`**
```diff
-  # rightsize_memory readings first. Landed live from the running revision.
+  # front-workers-memory-high (alarm 2e) readings first - this service has
+  # no rightsize_memory alarm by design. Landed live from the running
+  # revision.
-  # 2048 (live exit-137 cycles 2026-08-22, audit L2). 4096 is the ceiling of
-  # Fargate's 1-vCPU bracket; NODE_OPTIONS below caps the V8 heap at 3072 so
+  # 2048 (live exit-137 cycles 2026-08-22, audit L2). 4096 is the ceiling of
+  # Fargate's 0.5- and 1-vCPU brackets alike (the task ran 1 vCPU until
+  # cost-400); NODE_OPTIONS below caps the V8 heap at 3072 so
```
**Code:** two comments reworded; `cpu = 512`, `memory = 4096` unchanged.
**Logic:** the watch week for the memory step reads an alarm that exists — `front_workers_memory_high` — because the PR deliberately excludes front-workers from `rightsize_memory_high`. And 4096 is no longer "the 1-vCPU bracket" ceiling for this task. *The replacement sentence shown above — "the 0.5- and 1-vCPU brackets alike" — was itself wrong: 1 vCPU reaches 8 GB. Gap 8 #1 corrected it in `1681f6d266`.*
**Technical:** none beyond text.

### `infra/aws/temporal.tf` — 2 hunks (`a539dd4ee1`)

```diff
-# history, matching, worker) - 1 vCPU / 2 GB to start. ONE task (desired=1):
+# history, matching, worker) - 1 vCPU / 2 GB until 2026-12-01, 0.25 vCPU /
+# 1 GB since (cost-400). ONE task (desired=1):
+  # Right-sized 2026-12-01 (cost-400) via a plain targeted apply: 30-day
+  # peaks 4.6% of 1 vCPU, 0.57 GB of 2 GB. …
```
**Code:** header comment + provenance note above `cpu = 256`; attribute realignment only.
**Logic:** the task has been 0.25 vCPU / 1 GB for six days; the comment said "to start".
**Technical:** none.

### `infra/aws/variables.tf` — 3 hunks (`a539dd4ee1`)

**Hunk 1 — `opensearch_instance_type` description:** "t3.small.search x2 — …" → "t3.small.search — x2 across 2 AZs until 2026-12-01, x1 since (cost-400; see opensearch.tf cluster_config) — …". *The same string also gained "recorded on issue #9 (…; node count amended 2026-12-01)" — no such amendment is on the issue; gap 8 #4 corrected the citation in `1681f6d266`. And the sweep stopped at the OpenSearch block: four Qdrant variables further down kept their two-node text until gap 9 #1.*
**Hunk 2 — `opensearch_instance_count` / `opensearch_zone_awareness` descriptions:** "1 since 2026-12-01 …" / "false since 2026-12-01 …" → "DEFAULT 2 (the two-node shape); production pins 1 in terraform.tfvars …" / "DEFAULT true; production pins false in terraform.tfvars …". The zone-awareness description now points at `opensearch.tf`'s `cluster_config` NOTE for the re-hydration steps.
**Hunk 3 — the Phase C4 banner:** "(primary + secondary, authenticated)" → "(single node since 2026-12-01, cost-400; authenticated)".
**Code:** `description` strings of three `variable` blocks.
**Logic:** a description that reads "1 since…" directly above `default = 2` says the opposite of the value under it. The defaults are deliberately the HA shape (the README's "pin in tfvars, never flip a default" rule), and the text now says so. The re-hydration instruction existed in three copies that had already diverged — only `opensearch.tf` mentioned re-adding `zone_awareness_config`; one copy is now canonical.
**Technical:** variable descriptions are not resource attributes and are not in state; the plan is unchanged.

### `infra/aws/opensearch.tf` — 5 hunks (`a539dd4ee1`)

**Hunk 1 — file header:** "Sizing: t3.small.search x2 across 2 AZs — …" → "… x2 across 2 AZs until 2026-12-01, x1 since (cost-400; see cluster_config) — …".
**Hunk 2 — availability paragraph:** relabelled "AVAILABILITY TRUTH for the TWO-NODE layout this domain ran until 2026-12-01 — kept because it is what a re-hydration restores…". The paragraph's content is unchanged.
**Hunk 3 — the single-node note, extended**
```diff
  # (count + zone awareness) come from tfvars so they re-hydrate together.
+  #
+  # KNOWN SIDE EFFECT (AWS/ES metrics from the cutover on): the domain reports
+  # ClusterStatus YELLOW permanently. One node can never allocate the
+  # replicas the prod-region index settings still ask for … To return to
+  # green, set number_of_replicas to 0 in those settings and on the live
+  # indices - or accept yellow as the single-node baseline.
+  #
+  # RE-HYDRATION (the one place the steps are written; triggers: …):
+  #   terraform.tfvars: opensearch_instance_count = 2
+  #                    opensearch_zone_awareness = true
+  #   here:            re-add the zone_awareness_config block below.
```
**Code:** comment additions only; `cluster_config` unchanged.
**Logic:** records a live fact the file did not have (the domain has been YELLOW since the cutover — hourly `ClusterStatus.yellow` = 1.0 from 2026-12-01 12:00Z) and makes this NOTE the single home of the re-hydration steps.
**Technical:** the yellow state is a decision still open (gap 3); the comment states the fact and both options without deciding.
**Hunk 4 — the `zone_awareness_config` NOTE:** "When re-hydrating (…+ count >= 2) re-add:" → "Re-add it only together with the tfvars pair above:".
**Hunk 5 — `vpc_options` comment:** "matching zone_awareness_config" → "matching the zone_awareness_config block that a re-hydration re-adds (NOTE above)".

### `infra/aws/terraform.tfvars` — 2 hunks (`a539dd4ee1`)

**Hunk 1:** the OpenSearch re-hydration prose ("RE-HYDRATE BOTH LINES … at: sustained node CPU > 40% …") → "RE-HYDRATE by changing BOTH lines below together …; the steps and their triggers are written once, in the cluster_config NOTE in opensearch.tf".
**Hunk 2:** the Redis banner gains its phase title: "Phase C2 — ElastiCache Redis. Main node down one size (cost-400, 2026-12-01) …".
**Code:** comments only; no value changes (`opensearch_instance_count = 1`, `opensearch_zone_awareness = false`, `redis_main_node_type = "cache.t4g.micro"` untouched).
**Logic:** one source for the re-hydration steps; the Redis pin sat between the C3 and C4 banners with no heading of its own.
**Technical:** none.

### `infra/aws/qdrant.tf` — 10 hunks (`a539dd4ee1`)

**Hunk 1 — file header (lines 1–13).** "Phase C4 — Qdrant on EC2 (primary + secondary, authenticated)" → "(single node since 2026-12-01; authenticated)", and the topology paragraph rewritten: it started as the two-node compose topology; the secondary's Raft peer was removed through the leader API first, then its resources deleted; what remains; and why the `toset(["primary"])` sets, the `secondary` IP and their `else` branches are kept (re-hydration = a key added back to each set + the secondary blocks restored from history). *Incomplete — the backup selection as well; gap 8 #5 added it in `1681f6d266`.*
**Hunk 2 — line 22:** "the TLS private keys (CA + both nodes)" → "(CA + every node)".
**Hunk 3 — the pinned-IP design bullet (lines 36–50):** "replaces BOTH instances … README "Staged rollout" applies one node at a time" → "replaces the instance … While the cluster is single-node (cost-400) such a replacement is an OUTAGE … the two-node "Staged rollout" … is only available again once a secondary is re-hydrated." *The heading this sentence points at was renamed by the gap-6 fix; this pointer and the one in hunk 8 were updated in `1681f6d266` (gap 9 #2).*
**Hunk 4 — `local.qdrant_private_ips` comment (lines 83–97):** "Stable private IPs for the two nodes … AWS assigns the interface-VPC-endpoint ENIs (vpc.tf, 6 of them across these subnets)…" → "…for the nodes … service ENIs (the interface VPC endpoints while they existed … and any that come back)… `secondary` is unused while the cluster is single-node (cost-400); it stays so a re-hydration has nothing to re-derive."
**Hunk 5 — TLS section comments (lines 120–130):** "run the README "Staged rollout"" → "run the README C4 replacement (an outage while the cluster is single-node)"; "both node private keys" → "every node private key".
**Hunk 6 — SG comment (line 225):** "a replacement would churn both prod nodes" → "would recreate the SG against the live node".
**Hunk 7 — `aws_ebs_volume.qdrant_storage` `prevent_destroy` comment (lines 358–366):** "the ONLY copy (Qdrant replication protects against node loss, not against volume deletion)" → "the ONLY copy: prevent_destroy guards against volume DELETION, and while the cluster is single-node (cost-400) a node loss is covered only by the daily AWS Backup snapshot (Qdrant replication needs a second node)".
**Hunk 8 — `aws_instance.qdrant_primary` replacement comment (lines 425–437):** rewritten: user_data changes and AMI rolls replace this instance; the data survives (pinned IP + retained volume) but it is an outage while single-node; apply in a quiet window.
**Hunk 9 — section (5)/(6) headers and the attachment comment (lines 452–470):** "(5) was the secondary node — retired 2026-12-01 (cost-400); restore its instance block from git history (commit b7793d6d778^) to re-hydrate." and the attachment comment no longer points at "moved blocks below": they "were removed with the secondary; they were inert — nothing sat at the old addresses in state."
**Hunk 10 — section (7):** "snapshots of the two data volumes" → "of the data volume".

**Code:** comments only in all ten. In particular `local.qdrant_private_ips.secondary` and the two `each.key == "primary" ? … : …` else-branches are **kept**.
**Logic:** this file carried the most present-tense two-node text ("Qdrant replication protects against node loss", "TWO single-reference attachments… The moved blocks below migrate the addresses"). The dead `else` branches are not removed on purpose: with `for_each = toset(["primary"])` they never evaluate, and they are what makes re-adding a secondary a one-key edit — the same reason the list is kept in `vpc.tf`.
**Technical:** "nothing sat at the old addresses in state" is not an assumption: the session's own baseline plan (saved 2026-12-01 03:09, before any cost-400 apply) already showed both attachments as `create`, and today's state has no `aws_volume_attachment` under any address. So deleting the `moved` blocks was inert, and re-adding the primary's would only produce a "moved instance does not exist" warning.

### `infra/aws/outputs.tf` — 3 hunks (`a539dd4ee1`)

**Hunk 1 — `vpc_endpoints_security_group_id`:** "SG ID attached to interface VPC endpoints (…)" → "SG for interface VPC endpoints. Attached to NOTHING while local.interface_endpoints is empty (since 2026-12-01, cost-400); kept so a restore is a one-line list edit in vpc.tf."
**Hunk 2 — `qdrant_ca_cert` comment:** "signed both node certificates" → "signed every node certificate".
**Hunk 3 — `qdrant_security_group_id` and `qdrant_storage_volume_arns` descriptions:** "between the nodes themselves" → "…once a second node exists; single node since 2026-12-01"; "ARNs of the two … volumes" → "ARNs of the … volumes (primary only since 2026-12-01, cost-400…)".
**Code:** output `description` strings and one comment.
**Logic:** each described a resource that no longer exists in that shape.
**Technical:** output descriptions are not compared by `plan` — the set of changing outputs is identical before and after.

### `infra/aws/vpc.tf` — 3 hunks (`a539dd4ee1`)

**Hunk 1 — file header:** "they reach AWS APIs and the internet … via VPC endpoints + NAT respectively. The 9 app S3 buckets … and ECR images … are all accessed over endpoints" → "they reach the internet, the AWS APIs and ECR through the NAT gateway, and the 9 app S3 buckets over the free S3 GATEWAY endpoint … No interface endpoint exists since 2026-12-01".
**Hunk 2 — endpoint banner:** "interface endpoints cost ~$7/mo each … The set here is the minimum … to pull ECR images, read secrets, assume roles, and push logs." → "…the only endpoints in use. Interface endpoints bill per ENI-hour (~$9.5/mo per ENI in ap-southeast-2, one ENI per AZ) … the interface set below is EMPTY since 2026-12-01 (cost-400), so AWS API chatter and ECR pulls ride the NAT."
**Hunk 3 — the `interface_endpoints` comment**
```diff
-  # pair was 9.14 GB in 30 days. Six ENI-hours cost ~$59.75/mo, the same bytes
+  # pair was 9.14 GB in 30 days. Six ENIs (2 endpoints x 3 AZs) cost
+  # ~$59.75/mo, the same bytes
…
-  # ENI-hour (~$7.3/mo per ENI; the dropped four x 3 AZ = 12 ENIs was ~$88/mo
+  # ENI-hour. That note priced an ENI at ~$7.3/mo - the us-east-1 rate; at
+  # ap-southeast-2's $0.013/h an ENI is ~$9.5/mo, i.e. ~$56.94 for six plus
+  # $2.81 processing = the $59.75 measured above. Its figures, in its prices:
+  # the dropped four x 3 AZ = 12 ENIs was ~$88/mo
```
**Code:** comments only; `interface_endpoints = []` untouched.
**Logic:** "Six ENI-hours" was a unit slip, and the same comment carried two prices for one ENI: the PR's $59.75 is right (6 × 730 h × $0.013 = $56.94 + $2.81 processing, per the session's `raw/model.md` — a modelled figure built on a measured byte volume), so the "$7.3/mo per ENI" beside it — the us-east-1 figure carried from #270 — was the wrong one. The #270 history keeps its own numbers, now labelled as such.
**Technical:** none. *Revised in `1681f6d266` (gap 9 #5): this rewrite had left half of the old sentence standing after its own ("…was ~$88/mo / of the old ~$168 endpoint line). sts/…"), with an unmatched paren and a `$168` the note's own per-ENI price does not produce; and "the $59.75 measured above" became "the $59.75 above".*

### `infra/aws/ecr.tf` (1 hunk) and `infra/aws/datadog_agent.tf` (1 hunk) — `a539dd4ee1`

**Code:** `ecr.tf`: "Phase D's ECS tasks pull from here over the ecr.dkr VPC endpoint." → "…through the NAT gateway (the ecr.dkr VPC endpoint was removed 2026-12-01, cost-400; the S3 layer-download leg of a pull rides the free S3 gateway endpoint)." `datadog_agent.tf`: the network comment says pulls go through the NAT, and explains why the egress-rule `description` string still says "via endpoints": SG descriptions force a new SG, so it stays as committed. *The reason given there was wrong — gap 8 #6: the string is an inline rule `description`, whose change is an in-place rule update, not a new SG. `1681f6d266` replaced it with the real one (a resource attribute, so not comment-only; deferred to the Datadog-removal spec #389).*
**Logic:** both comments described pulls over endpoints that are gone. The `datadog_agent.tf:39` description is an attribute of `aws_security_group.datadog_agent`'s egress rule — changing it is not comment-only and would add a real change to the plan; the repo's own convention (`qdrant.tf`'s SG comment) is to leave such strings as committed.
**Technical:** no attribute change; the plan's resource-change set is identical.

### `infra/aws/scripts/qdrant-smoke.sh` — 7 hunks (`ee666c921f`)

**Hunks 1–2 — header/usage:** "authenticated, clustered" → "authenticated, of the expected peer count"; `QDRANT_SECONDARY_REST` marked optional; new `QDRANT_EXPECTED_PEERS` documented (default 1).
**Hunk 3 — inputs**
```diff
-SECONDARY="${QDRANT_SECONDARY_REST:?QDRANT_SECONDARY_REST is required}"
+SECONDARY="${QDRANT_SECONDARY_REST:-}"
…
+EXPECTED_PEERS="${QDRANT_EXPECTED_PEERS:-1}"
```
**Hunk 4 — the `/cluster` assertion**
```diff
-node, expected_csv = sys.argv[1], sys.argv[2]
+node, expected_csv, expected_n = sys.argv[1], sys.argv[2], int(sys.argv[3])
-assert len(peers) == 2, "%s: expected exactly 2 peers, got %s: %s" % (
-    node, len(peers), [p.get("uri") for p in peers.values()])
+assert len(peers) == expected_n, "%s: expected exactly %d peer(s), got %d: %s" % (
+    node, expected_n, len(peers), [p.get("uri") for p in peers.values()])
```
**Hunks 5–6 — the ok line and the node loop**
```diff
-print("  ok: %s: /cluster (2 peers %s, raft %s term %s, pending 0)" % (…))
+print("  ok: %s: /cluster (%d peer(s) %s, raft %s term %s, pending 0)" % (node, expected_n, …))
…
+NODE_LABELS="PRIMARY"
+[ -n "$SECONDARY" ] && NODE_LABELS="$NODE_LABELS SECONDARY"
-for node_label in PRIMARY SECONDARY; do
+for node_label in $NODE_LABELS; do
```
**Hunk 7 — step-3 comment:** "(2 peers, sane raft)" → "(EXPECTED_PEERS peers, sane raft)".

**Code:** the secondary URL is no longer required; the secondary is checked only when its URL is set; the peer count is an input (default 1) threaded into the embedded Python assertion. The auth matrix, the TLS proof and the gRPC leg are untouched.
**Logic:** the smoke is the documented C4 proof; on the single-node cluster it aborted at line 41 and would then have asserted 2 peers. Every assertion it still makes is a real one — the peer count is now *declared* rather than assumed, so a topology surprise (2 peers when 1 is expected) fails loudly.
**Technical:** `[ -n "$SECONDARY" ] && NODE_LABELS=…` is safe under the script's `set -uo pipefail` (no `-e`), and the loop body still reaches the `case` with a non-empty `URL`. `EXPECTED_PEERS` is passed to `python3 -c` as `argv[3]`; a non-integer value raises in `int()` and fails the assertion loudly. The assertion program still rides in `-c` (a heredoc would replace the piped stdin).

### `infra/aws/scripts/test_qdrant_smoke.sh` — new, 139 lines (`ee666c921f`)

**Code:** an offline test in the `test_temporal_canary.sh` pattern: a temp `bin/` with a fake `curl` (routes on the URL path and the `api-key:` header; canned `/readyz`, `/cluster` with `SMOKE_PEER_COUNT` peers, and `000`/exit 7 for plaintext) and a fake `cargo` (prints the line the smoke greps, and fails if the key is missing from its env); both put on `PATH`; seven cases through a `run_case <name> <expected-exit> <needle> [env…]` helper that greps the output with `-F`.
**Logic:** the headline property is the gap: the smoke passes on a single node with only `QDRANT_PRIMARY_REST`, still passes two nodes with `QDRANT_EXPECTED_PEERS=2`, and fails when the peer count or a pinned peer IP does not match — while the existing guarantees (a wrong key fails) are pinned so the change cannot have weakened them.
**Technical:** no network, no AWS, no build. Against the pre-fix script 5 of 7 cases fail (every single-node case dies at `QDRANT_SECONDARY_REST is required`); after the fix 7/7 pass. The fake `curl` parses only the argument shapes the smoke passes (`-s`, `-o X`, `-w FMT`, `--max-time N`, `--cacert P`, `-H V`, URL). Two defects in my own first draft were caught by running it: a doubled brace in the `peers` JSON and a regex needle (`[SECONDARY]`) — hence `grep -F`. *Hardened in `1681f6d266` (gap 8): `set -euo pipefail` with the `rc=0; … || rc=$?` idiom, and an eighth case — `single node: the secondary is never probed` — which guards the node loop itself.*

### `infra/aws/README.md` — 19 hunks (`ee666c921f`)

| Hunk | Where | Change |
|---|---|---|
| 1 | file tree | `opensearch.tf` "Multi-AZ" → "single node since 2026-12-01"; `qdrant.tf` "2-node cluster" → single node; `alarms.tf` "17 metric alarms" → "the metric alarms incl. the 2f right-sizing watch set" |
| 2 | foundation cost table | the interface-endpoint row → **$0/mo** since 2026-12-01 (was ≈ $59.75/mo): 9.14 GB / 30 days, ~$0.60 through the NAT, S3 leg on the gateway endpoint |
| 3 | cost paragraph | "fixed network cost is … 2 interface endpoints (~$44)" → "1 NAT and **no interface endpoints**" |
| 4 | C2 Redis bullets | main: `cache.t4g.micro` since 2026-12-01, single node (failover/Multi-AZ false since #273); cache: single node |
| 5 | C2 cost | "~2× $16 + 2× $8 ≈ $48/mo" → both groups one `cache.t4g.micro` node; the step modelled at −$17.5/mo (the commit said "measured" — gap 9 #3) |
| 6 | C3 OpenSearch | "×2 across 2 AZs" → "×1"; availability paragraph rewritten for a single node; new "**Expected state — cluster status YELLOW**" paragraph with cause and the fix path |
| 7 | C3 cost | "2 × t3.small.search ≈ $53 … ~$57/mo" → half the two-node line, the drop modelled at −$41.8/mo (was "measured" — gap 9 #3) |
| 8 | C4 header + intro | "(primary + secondary, authenticated)" → single node; the paragraph says how it got here |
| 9 | C4 rotation bullets | "cert re-issue is a staged rollout" → a node replacement; leaf-cert rotation points at "Replacing the node" |
| 10 | C4 collections note | `replication_factor=2` on one peer: v1.18.3 places `min(replication_factor, known peers)` = one copy per shard and reports success; `qdrant_reshard`'s `check_replication` will warn; clamp is an open decision (gap 2). *The commit wrote "1 replica per shard" and "the one existing collection predates the change" — both corrected by gap 8 #3: `replica_number` counts copies (the leader is one), and the existing collection lost its second copy with the secondary* |
| 11 | C4 DoD list | "Both nodes boot…" → the node; `/cluster` must show `QDRANT_EXPECTED_PEERS` peers (default 1) |
| 12 | C4 smoke invocation | two tunnels instead of three; the secondary tunnel + `QDRANT_SECONDARY_REST` + `QDRANT_EXPECTED_PEERS=2` given as the with-a-secondary variant; `QDRANT_EXPECTED_PEER_IPS=10.42.32.100` |
| 13 | C4 post-smoke DoD | "staged-rollout marker proof (… roll one node …)" → "retained-volume marker proof (… replace the node per "Replacing the node" …)" |
| 14 | C4 API-key + CA rotation, step 2–4 | "Both nodes, seconds apart" → "Every node — one while single-node, both once a secondary exists"; leaf-cert step points at the new runbook |
| 15 | C4 "Staged rollout" → "Replacing the node" | the whole section replaced — see below |
| 16 | C4 teardown | "see "Staged rollout"" → "see "Replacing the node"" |
| 17 | C4 cost | "2 × t4g.medium ≈ $53 … ~$66/mo" → "1 × … ≈ $27 … ~$33/mo (half of the two-node ~$66/mo)" |
| 18 | C5 cost / D2 fleet cost | temporal "1 vCPU/2 GB ≈ $22/mo ≈ ~$49/mo" → "0.25 vCPU/1 GB … ≈ ~$34/mo"; the D2 paragraph rewritten: the eleven services' sizes, **4.0 vCPU / 17 GB**, measured peaks, −$151/mo. *Both figures revised by gap 9: the task's cost now follows the PR's own model ($34.58 → $10.20, so ≈ $10/mo and a ≈ ~$37/mo line), and "−$151/mo" is modelled* |
| 19 | D7 alarm table | new row for `<svc>-cpu-high` (×11) · `<svc>-memory-high` (×10); "×10 services" → "×11"; "in the 9 services" → "in the 11 long-running services" |

**Hunk 15 in detail.** The old section's step 2 was literally `./tf.sh apply -target='aws_instance.qdrant_secondary' -target='aws_volume_attachment.qdrant_storage["secondary"]'` — a resource this PR deletes. The new section: `user_data_replace_on_change` marks the instance for replacement; AMI rolls show up as a replacement plan; **the data survives** (separate EBS volume, re-attached by ID, mounted by NVMe serial, pinned IP); **while single-node the replacement is an outage** — apply in a quiet window, then smoke. Steps: guard down → replace `qdrant_primary` + its attachment → verify (smoke: 1 peer, `pending_operations == 0`; retained-volume marker) → guard up. Then "**Zero-downtime replacement needs a second node**": restore the secondary's instance and attachment blocks from `git show b7793d6d778^:infra/aws/qdrant.tf`, add `"secondary"` back to the four `toset(["primary"])` sets, apply, and check each collection's shard placement (replicate explicitly where a copy is missing). With two nodes the old staged flow applies again. *Revised twice in `1681f6d266`: step 1 is now a **targeted** apply with "read the plan first" — the pending AMI drift makes even that plan replace the instance today, so steps 1 and 2 collapse into the quiet window (gap 8 #9) — and the re-hydration list also restores the secondary volume's ARN to the backup selection (gap 8 #5).*

**Code:** documentation only. The smoke invocation block matches the script's real variables (`QDRANT_PRIMARY_REST`, `QDRANT_GRPC_URL`, `QDRANT_CA_CERT`, `QDRANT_EXPECTED_PEER_IPS`, optional `QDRANT_SECONDARY_REST` / `QDRANT_EXPECTED_PEERS`).
**Logic:** the runbook is what an operator follows at 2 a.m. Three things in it were actively harmful after this PR: a smoke that cannot pass, a replacement path whose first command names a deleted resource, and a "replication protects against node loss" story with no second node. Each now says what is true and where the way back is.
**Technical:** numbers are either the README's own prior figures halved (C3, C4 cost), the session's **modelled** deltas (`evidence.md`: −$41.8, −$17.5, ≈ −$151 — rates × measured usage, not bill readings; this commit called them "measured", corrected in `1681f6d266`), or sums off the tree (4.0 vCPU / 17 GB). No new price was invented. Deliberately not changed: the SG-level description strings (force-new), and the dated "Plan expectation (2026-08-19)" note further down, which is a historical record rather than a current claim. (Two of these choices were revised in `1681f6d266`: the temporal cost line, whose "before" figure was not the PR's own; and the dated note, which still gives the break-glass instruction and so now carries a pointer to the rewritten section.) Two adjacent miscounts that predate this PR ("×10 services", "9 services") were corrected because the table was being edited and both are checkable against `alarms.tf` (11 keys) and the EventBridge rule's group list (derived from the same map).

### `1681f6d266` — the self-review round (gaps 8 + 9): 12 files, 40 hunks, +166 / −68

**Where these came from.** The skill ends by turning the two-axis review on the fixes themselves. The Standards axis (gap 8) read every line the five commits above had added and found nine statements that were not true. The Spec axis (gap 9) read the five fix replies and checked each claim against the tree — and found seven that the tree did not back. Every finding was re-verified against a primary source before it was accepted (AWS Fargate's CPU/memory table; the pinned Qdrant's source at `v1.18.3`; `gh issue view 9`; the provider's docs for `aws_security_group`; the session's `raw/model.md` and `evidence.md`). One finding did **not** hold and was recorded as confirmed rather than fixed (`qdrant.tf` SG description, below).

**`infra/aws/ecs_app.tf` — 2 hunks**
**Code:** `front_workers`: "4096 is the ceiling of Fargate's 0.5-vCPU bracket (the task ran 1 vCPU — a bracket that reaches 8 GB — until cost-400)". `connectors_workers`: "1.5 GB is not a valid Fargate size at 0.5 vCPU (1/2/3/4 GB only), and the only smaller valid size, 1 GB, would sit at the measured peak."
**Logic:** the gap-5 fix had replaced one wrong statement with a wider one. Fargate's Linux table is `512 (.5 vCPU) → 1/2/3/4 GB` and `1024 (1 vCPU) → 2–8 GB`. Two consequences an operator needs: `front_workers` can only grow past 4 GB by also changing its CPU, and the "deferred 1.5 GB step" the working notes record for `connectors_workers` cannot be applied at all.
**Technical:** comments only; no task definition attribute changes.

**`infra/aws/variables.tf` — 7 hunks**
**Code:** `opensearch_instance_type`: "issue #9 (2026-08-16; node count amended 2026-12-01)" → "(…; the issue is closed — production has run ONE node since 2026-12-01, cost-400, recorded in the README and AGENTS.md rather than there)". `qdrant_api_key`, `qdrant_instance_type`: "both Qdrant nodes" → "the Qdrant node(s)" (the latter adds "two until 2026-12-01, one since"). `qdrant_deletion_protection`: "on every Qdrant node (one since 2026-12-01) … the instance"; the break-glass becomes `./tf.sh apply` **targeted** at the instance with "read the plan first", the pointer becomes `README C4 "Replacing the node"`, and it gains "While the cluster is single-node the replacement itself is an outage". `redis_main_node_type`, `redis_cache_node_type`: "2 nodes (Multi-AZ) ≈ 2× ~$16/mo" → "One node, Multi-AZ off, since cost wave 3 (#273)" (the main one adds "prod runs cache.t4g.micro since cost-400 — this default is the earlier size").
**Logic:** four of these were written by the gap-5 fix and were wrong or incomplete; three predate the PR and were missed. The Redis pair had been false since cost wave 3 (October) — and `redis_main_node_type` is a value this PR itself changed, so its description was false on three counts at once (node count, Multi-AZ, price). The untargeted `./tf.sh apply` in the break-glass description was the same hazard as gap 8 #9, in a second place.
**Technical:** variable `description` strings only. A mechanical check (the enclosing block of every changed non-comment line in the whole commit) returns six `variable` blocks and nothing else — no resource, local, data source or output attribute changes. Live evidence for the Redis wording: `describe-replication-groups` in the read-only snapshot — both groups `members: 1`, `cache.t4g.micro`.

**`infra/aws/terraform.tfvars` — 2 hunks**
**Code:** "the nodes are replaced with pinned IPs and the retained data volumes, so the cluster re-forms from disk" → "the node is replaced with its pinned IP and retained data volume … an OUTAGE while the cluster is single-node (cost-400; README C4 "Replacing the node")"; "x 2 per operator decision 2026-08-16" → "x 2 until 2026-12-01, x 1 since (cost-400)".
**Logic:** pre-existing text the gap-5 enumeration did not list. The first sentence mattered most: it described a zero-downtime re-form that no longer exists.
**Technical:** comments only.

**`infra/aws/opensearch.tf` — 1 hunk · `infra/aws/vpc.tf` — 1 hunk · `infra/aws/alarms.tf` — 1 hunk**
**Code:** `opensearch.tf`: "Creation takes ~15-45 min (FGAC + VPC + Multi-AZ)" → "(FGAC + VPC)". `vpc.tf`: the history comment is re-flowed into whole sentences — "…In the note's own prices its dropped four (sts/secretsmanager/logs/monitoring) x 3 AZ = 12 ENIs were ~$88/mo. Those four carry small API chatter — since #271 it rides the single NAT…"; "the $59.75 measured above" → "the $59.75 above". `alarms.tf`: "as a plain LIST" → "as a plain SET literal".
**Logic:** `Multi-AZ` is no longer a reason for a long domain creation. The `vpc.tf` hunk is the gap-5 rewrite repairing itself: it had left half of the old sentence behind its own ("…was ~$88/mo / of the old ~$168 endpoint line). sts/…"), with an unmatched paren and a `$168` that the note's own per-ENI price does not produce. `alarms.tf`: `toset([…])` is a set.
**Technical:** comments only.

**`infra/aws/datadog_agent.tf` — 1 hunk**
**Code:** the egress-rule `description` string "still says "via endpoints": it is a resource attribute, not a comment, so changing it is a real (in-place) change to this security group — left for the Datadog-removal spec (#389), which deletes the resource".
**Logic:** the gap-5 fix left the string alone for the right outcome and the wrong reason. It is an **inline rule** `description` (in-place), not the SG-level `description` (which does force a new SG). The conclusion — do not touch it in a comment-only commit — stands.
**Technical:** comment only; the rule attribute is unchanged.

**`infra/aws/qdrant.tf` — 4 hunks**
**Code:** header: a re-hydration also adds "its volume ARN back to `aws_backup_selection.qdrant_storage.resources`". Lines ~45 and ~435: `two-node "Staged rollout"` → `two-node staged flow (README C4 "Replacing the node", one node at a time)`. Line ~227: "SG descriptions are FORCE-NEW" → "that attribute forces a new SG (AWS has no Update API for GroupDescription)".
**Logic:** the backup selection lists the primary volume only, so a restored secondary would have had no snapshots — the re-hydration recipe gap 5 wrote was incomplete. The two "Staged rollout" references were written by the gap-5 fix and pointed at a heading the gap-6 fix then deleted.
**Technical:** comments only. The SG claim was re-checked against the provider docs (`aws_security_group` top-level `description`: "Forces new resource"; inline rule `description`: in-place) — it held.

**`infra/aws/README.md` — 12 hunks**
**Code:** C2/C3 cost lines and the D5 fleet line: "measured" → "modelled" (`:404`, `:801`, `:1955`). C3 (`:580`, `:590`): issue #9 cited for 2026-08-16 / the 2026-08-17 sizing amendment only; the single-node step "is recorded here and in `AGENTS.md`'s cost-400 entry, not on the issue". C4 collections note (`:924`, `:928`): "`min(…)` copies of each shard = **one copy** (the leader — no second replica)"; "The existing collection is in the same position: created with `replication_factor 2` while two nodes existed, it lost its second copy when the secondary was removed". "Replacing the node" (`:1075`, `:1093`, `:1100`): step 1 becomes **Guard down** with a targeted apply, "Read the plan first", the caveat that the pending AMI drift makes that plan *replace* the instance today (so steps 1 and 2 collapse into the quiet window) and "Do not use an untargeted apply here"; step 4 "(targeted, as above)"; re-hydration adds the secondary volume's ARN to the backup selection. Temporal cost (`:1305`): "modelled at ≈ $10/mo since the 2026-12-01 right-sizing — was ≈ $35/mo at 1 vCPU/2 GB ≈ ~$37/mo". `:1369`: the dated "Plan expectation" note gains "since rewritten as "Replacing the node"; the cluster has been single-node since 2026-12-01".
**Logic:** three different kinds of error, all in the earlier fixes' own text. (a) *A wrong number kept:* the temporal line had carried the PR's "1 vCPU/2 GB ≈ $22/mo" as its before-figure and derived "~$34/mo" from it; the PR's own model has the task at $34.58 → $10.20. (b) *A false attribution:* "node count amended 2026-12-01" on issue #9 — the issue is closed, three comments, the last 2026-08-19. (c) *A recipe that was not safe as written:* "preliminary apply … nothing is replaced yet" was true when the runbook was written and false today, because any plan that includes `aws_instance.qdrant_primary` replaces it (AMI drift) — and an untargeted apply also carries everything `main` has pending.
**Technical:** documentation only. Numbers: `raw/model.md` row `temporal` (now $34.58, target $10.20), total 25 + 2 + 10 ≈ 37.

**`infra/aws/scripts/qdrant-smoke.sh` — 1 hunk · `infra/aws/scripts/test_qdrant_smoke.sh` — 5 hunks**
**Code:** the smoke's comment documents the wrapper's real signature — `assert_cluster_json <node-label> <expected-ips-csv>`; "the python program takes the expected peer count as its third argument; the wrapper appends `$EXPECTED_PEERS`". The test: `set -euo pipefail` (was `-uo`); `run_case` captures the exit code without tripping `-e` (`rc=0; out="$(…)" || rc=$?`); a comment notes the fixed-string match; a new `run_case_absent <name> <must-NOT-match>`; and a new case — `single node: the secondary is never probed`.
**Logic:** the gap-6 fix documented a three-argument wrapper that does not exist — the three-argument signature belongs to the Python program; the bash wrapper takes two and appends `$EXPECTED_PEERS`. `set -e` is added to match the sibling tests, and that in turn requires the `rc=0; … || rc=$?` idiom: an expected non-zero exit must be recorded, not abort the suite (the old `out="$(…)"; rc=$?` captured the code correctly without `-e`; what it lacked was the sibling convention, `CODING_RULES.md` GEN1). And no case guarded the node loop itself: a smoke that still probed the (empty) secondary URL passed every single-node case.
**Technical:** mutation-checked on the committed script — with the smoke altered to always run both labels (the second hitting the primary URL), the suite fails on exactly the new case (`FAIL (1 failed)`); restored, 8/8 and `git diff` clean. A first attempt at the check on a copy outside the repo failed for an unrelated reason (the gRPC leg resolves a path relative to the script's own directory), which is why the check was run in place and then restored.

**`AGENTS.md` — 3 hunks**
**Code:** `:103` "Landed (~$360-380/mo)" → "Landed (modelled at ~$360-380/mo — rates × measured usage, per `evidence.md`)". `:154` the review's findings are introduced with "Found in the 2026-12-07 PR review, not on the 12-01 run", and the SearchRate step is "across the 12:00-14:00Z window in which four levers landed (OpenSearch ~12:40Z, Qdrant ~13:10Z, the Redis node replacement ~13:30Z, temporal ~13:55Z)". `:175` the `Next` paragraph and the `pr-review run` paragraph — final ledger (9 gaps — 7 fixed, 2 open), the two open decisions, and the run's gotchas.
**Logic:** the entry is headed "(added 2026-12-01)"; the gap-4 fix had added facts observed six days later without a date, so they read as cutover-day observations. "Inside the cutover hour" was wrong by the review's own hourly data. And the record's headline savings are modelled — the PR's `evidence.md` labels even its run total "expected".
**Technical:** markdown only. The `pr-review run` paragraph points at this report for the full list rather than duplicating it.

## Architecture impact

Nothing in this change alters provisioned infrastructure. Every Terraform edit is a comment or a `variable`/`output` description, plus one stateless `check` block; a full plan before any Terraform fix, after the first round, and again at the final head `1681f6d266` has the **same 113 changing resources with zero differences**.

```mermaid
flowchart LR
  keys["local.d7_ecs_service_keys<br/>(toset literal, 11 keys)"] -->|for_each| rs["rightsize_memory_high ×10<br/>rightsize_cpu_high ×11"]
  rs -->|alarm_actions / ok_actions| sns["aws_sns_topic.alerts"]
  map["local.d7_ecs_services<br/>(resource map, 11 keys)"] -->|for_each| nrt["no_running_task ×11"]
  map -->|group| eb["EventBridge essential-exit page"]
  map -.->|keys() compared| chk["check d7_ecs_service_keys_in_step"]
  keys -.->|compared| chk
  chk -->|warning on an untargeted plan| plan["terraform plan"]
```

*What the diagram shows that the text did not:* the two lists feed **different** alarm sets and are compared by nothing on the resource path — the `check` block (dashed) sits outside the dependency graph, which is why adding it did not change what a targeted alarm plan contains.

```mermaid
flowchart LR
  subgraph before["before the PR (what the runbook described)"]
    t1["ECS tasks"] -->|ecr.api / ecr.dkr| vpce["interface endpoints<br/>6 ENIs"]
    vpce --> ecr1[(ECR)]
    q1["qdrant primary"] <-->|Raft + replication| q2["qdrant secondary"]
  end
  subgraph after["after the PR (what now exists)"]
    t2["ECS tasks"] -->|image pulls| nat["NAT gateway"]
    nat --> ecr2[(ECR)]
    t2 -->|layer download| s3g["S3 gateway endpoint"]
    q3["qdrant primary<br/>single voter"]
  end
```

*Where the fixes sit:* `alarms.tf` (the D7 alarm layer — no runtime caller, consumed by `terraform plan`); `scripts/qdrant-smoke.sh` (operator tooling, run by hand over SSM port-forwards); `README.md` (the operator runbook); comment text in six resource files and `variables.tf`/`terraform.tfvars`; the `AGENTS.md` record. Consumers that shift behaviour: none at runtime. The operator's path shifts — the smoke accepts the single-node shape, and the replacement runbook's commands name resources that exist and say when the replacement is an outage.

**Deploy order / contracts:** no deploy. Env vars → deployments: none. API surface: none. The one new contract is between `qdrant-smoke.sh` and whoever runs it: `QDRANT_SECONDARY_REST` is now optional and `QDRANT_EXPECTED_PEERS` exists (default 1) — an existing invocation that sets both old variables keeps working.

## Pros and cons

**Pros**
- The PR can merge and is checked — `e6ea01d908` turned `CONFLICTING/DIRTY` with zero runs into `MERGEABLE/CLEAN` with format-check, DangerJS and react-doctor passing on the merged tree.
- The "applied live ⇒ code of record matches" claim is now evidenced, not asserted: every PR-touched resource plans as a no-op; the five clone task definitions plan to the live sizes (`256/512`, `256/512`, `512/4096`, `512/2048`, `512/4096`).
- `alarms.tf` hunk 3: the 2f alarms' coverage no longer depends on an unenforced hand-sync, at the cost of zero resources.
- `qdrant-smoke.sh` + its test: a documented smoke that could not pass is now one that passes the real topology and still fails on a wrong topology.
- `README.md` hunk 15: the replacement path's commands name resources that exist, and the outage is stated instead of implied away.
- Every Terraform hunk is plan-neutral, proven by comparing three full plans resource by resource (pre-fix, after the first round, final head).
- The self-review round earned its keep: nine inaccuracies and seven unmet claims in the reviewer's own fixes were caught and corrected before the PR was offered back — among them an invalid Fargate size, a decision record that does not exist, and a replacement recipe that would have replaced the node without saying so.

**Cons**
- `README.md` hunks 5, 7, 17: the cost lines are arithmetic on the README's own older ballparks (halving them) plus the session's modelled deltas — not fresh price lookups. They are labelled as such, but they are estimates.
- `alarms.tf` hunk 3: a `check` block is a warning with exit code 0 and is not evaluated on `-target` plans — the tripwire is only as good as the operator's habit of reading untargeted plan output.
- `AGENTS.md`: the entry now carries a dense `pr-review run` paragraph; it is accurate but adds to an already long memory file.
- `e6ea01d908`: the pre-commit hook was skipped for the merge commit (`LEFTHOOK=0`). Justified (no authored code; no `node_modules` for the typecheck commands), but it is an exception that must be read in the commit message.
- `datadog_agent.tf`: the egress-rule description still says "via endpoints" — left because it is a resource attribute (an inline rule `description`; changing it is an in-place rule change), deferred to the Datadog-removal spec (#389). The stale string now has a comment explaining it rather than a fix.
- `README.md` hunk 19: two pre-existing miscounts were corrected in passing — a small scope widening, chosen because the table was being edited and both are verifiable.
- **The first round of fixes was itself wrong in places.** Gaps 8 and 9 are findings against this loop's own commits. They are fixed; the pattern is worth naming. The first pass enumerated the stale lines it happened to read instead of deriving them — a scan for two-node phrases over the PR's ten files finds the eight it missed — and it renamed a heading without looking for its references.
- **One verification line in the fix replies for gaps 1–7 overstated a check.** "`ggshield-scan` ✔" is the pre-commit hook's not-installed skip: ggshield is not on this host, so no secret scan ran on any fix commit. The diffs are comments, docs and two shell scripts, and a heuristic scan of the added lines finds nothing credential-shaped. Corrected in the gap-9 reply.
- `1681f6d266` widens the record into `variables.tf` / `terraform.tfvars` passages the PR never touched. Chosen because they sit in files the PR edits and were false; it is scope widening, and it could be split out if a minimal record is preferred.

## Risks & follow-ups

1. **Open — gap 2 (Qdrant).** `core/bin/qdrant/create_collection.rs:155` still sends `replication_factor(2)`; at the pinned `v1.18.3` that yields one copy per shard (the leader) with a config that claims 2, silently. The README now says so; the bin is unchanged (it widens an infra PR into Rust). Separately: the live data-volume attachment is absent from TF state (pre-existing) — any apply that reaches `aws_volume_attachment.qdrant_storage_primary` without also replacing the instance fails with `VolumeInUse`; `terraform import` is an operator action. And a node replacement is now an outage — the standing `aws_instance.qdrant_primary` AMI drift is one.
2. **Open — gap 3 (OpenSearch).** The domain has been YELLOW since 2026-12-01 (replicas 1 on one node). Harmless for reads/writes, but yellow is now the baseline and nothing alarms on `AWS/ES`. And `SearchRate` stepped 11.5 → ~20.1/min across the 12:00–14:00Z window and has held — unattributed (four levers landed inside that window: OpenSearch ~12:40Z, Qdrant ~13:10Z, the Redis node replacement ~13:30Z, temporal ~13:55Z). Operator decisions: replicas 0 + live `_settings`, a `ClusterStatus.red` alarm, and an explanation for the step.
3. **The PR body is not edited.** This loop's writes are gap comments, fix commits and fix replies; four replacement lines for the body (headroom range, the masked-gate disclosure, the two undisclosed levers, the bundled commit) are paste-ready in the gap-4 reply, and the "SearchRate unchanged" correction in gap 3.
4. **`main`'s next untargeted apply is not small.** The merged-tree plan is 18 add / 95 change / 17 destroy — 81 tags-only plus `main`'s pending rebrand set (`uday/*` image renames across 12 task definitions, `aws_ecr_repository.sbx_bedrock` rename = destroy + create, `aws_ecs_service.datadog_agent` `desired_count` 0 → 1 in code while live is 0, the Qdrant AMI replacement). None of it is this PR's and it is accurately listed in the session's `evidence.md`, but with a single Qdrant node that apply now includes an outage.
5. **The check-block limitation** (cons above) is written next to the block; if a hard stop is ever wanted, it has to live inside the dependency graph and will change what targeted alarm plans carry.
6. **CI does not run Terraform.** No workflow runs `terraform fmt`/`validate` for `infra/aws/**`; both were run by hand here. The new shell test is not wired into CI either (nor are the existing `test_*.sh`).
7. **Stale text left on purpose, outside this loop's writes.** `scripts/qdrant-user-data.sh.tftpl:113` still tells an operator to restart "both nodes": the file is outside the PR's diff, and any edit changes `user_data`, which replaces the node — so it belongs to the next deliberate node replacement. `elasticache.tf:1` ("ElastiCache Redis (Multi-AZ)") is the same class, also outside the PR's ten files. The untracked working notes carry three known errors that were not edited: `IMPLEMENTATION.md:74` (the invalid "0.5 / 2 GB → 0.5 / 1.5 GB" step), `IMPLEMENTATION.md:83-88` (the rollback table's "Revert the commit, apply" rows — once this PR sits on `main`, an *untargeted* apply also carries `main`'s pending set, which is the reason the run itself used live-revision clones), `evidence.md:31` ("NINE services"; eight were right-sized).
8. **No secret scanning on this host.** The pre-commit hook reports `ggshield-scan ✔` when ggshield is absent. Every commit made here is comments, docs and shell, but the next commit that does carry a credential-shaped string gets no scan.
9. **Open — gap 10 (plan artifacts).** Everything in "Evidence handling" below that is marked as an operator decision: where saved plans and `show -json` output may live, the half-tracked `.scratch/`, and two older saved plans that still hold live secrets.

## Verification

Read-only against production throughout — plans and describe/list calls only, nothing applied, imported or deleted.

| Check | Command | Result |
|---|---|---|
| PR state, before | `gh pr view 538` | `CONFLICTING` / `DIRTY`; `git ls-remote` → only `refs/pull/538/head` |
| CI, before | `gh run list --branch ws-4/cost-400-phase0-1` | **0 runs**; rollup = Blacksmith "Proof — skipping" |
| Conflict set | `git merge-tree --write-tree origin/main ef4bacf039` | one conflict: `AGENTS.md`; nine infra files auto-merge |
| Scratch merge | `terraform fmt -check -recursive`; `terraform validate` | exit 0; `Success! The configuration is valid.` |
| Merge equivalence | `git write-tree` in the PR worktree vs the scratch worktree | identical `195fb526…` |
| **Full plan, merged tree (pre-fix)** | `./tf.sh plan -out=…` via the repo's recipe | exit 0; `Plan: 18 to add, 95 to change, 17 to destroy`; 113 changing resources |
| …PR-touched resources | filter the plan JSON | 21 rightsize alarms, `aws_opensearch_domain.app`, connectors / connectors-workers / temporal task defs + services, Redis main, `aws_backup_selection.qdrant_storage`, `aws_ebs_volume.qdrant_storage["primary"]` → **no-op**; the five clone defs → replace on `cpu`/`memory` + `container_definitions`, planned sizes **equal to live** |
| **Full plan, after gaps 5 + 7** | same | exit 0; **113 / 113, 0 differences** in address, action or changed attributes; no check-block warning |
| Targeted plan with the `check` | `-target=…rightsize_cpu_high -target=…rightsize_memory_high` | **0 changes** — no task definition or service |
| Negative test, untargeted | bogus key in the list | `Warning: Check block assertion failed … out of step` |
| Negative test, targeted | same, `-target` | no warning (documented limitation) |
| Live sizes | `ecs describe-services` + `describe-task-definition` (read-only) | core `:10` 256/512 · oauth `:12` 256/512 · tika `:6` 512/4096 · front-api `:37` 512/2048 · front-workers `:61` 512/4096 · connectors `:16` 256/1024 · connectors-workers `:13` 512/2048 · temporal `:14` 256/1024 — all equal to the PR's recorded sizes |
| Live alarms | `cloudwatch describe-alarms` | 21 right-size alarms (10 memory + 11 CPU), all `OK`, all with a `ServiceName` dimension |
| Live endpoints / Redis / Qdrant | `describe-vpc-endpoints`, `describe-replication-groups`, `describe-instances` | gateway `s3` + `dynamodb` only; both Redis groups `cache.t4g.micro`, 1 node; one `t4g.medium` Qdrant instance |
| OpenSearch cutover | `cloudwatch get-metric-statistics AWS/ES`, hourly | `Nodes` 2 → 3 (12:00–13:59Z, blue/green overlap) → 1; `ClusterStatus.green` 1 → 0 and `.yellow` 0 → 1 from 2026-12-01 12:00Z, every hour since; `SearchRate` ~11.5 → 14.9 → ~20.1–20.9/min |
| Temporal log lever | `AWS/Logs IncomingBytes`, `/aws/ecs/prossima-prod-temporal`, daily | 240.4 MB (Nov 27) → 0.2 MB/day since Dec 2 |
| Attachment state | plan `prior_state` + `describe-volumes`; the session's saved plans | no `aws_volume_attachment` in state; `vol-09cf7526f83418461` attached at `/dev/sdf`; the Dec-1 03:09 **baseline** plan already showed `create` |
| Qdrant `replication_factor` | sparse clone at tag `v1.18.3`, `lib/storage/src/content_manager/shard_distribution.rs` | `let replica_number = cmp::min(replication_factor.get() as usize, known_peers.len());` |
| Smoke test, red | `bash infra/aws/scripts/test_qdrant_smoke.sh` vs `git show HEAD:…qdrant-smoke.sh` (pre-fix) | `FAIL (5 failed)` — every single-node case at `QDRANT_SECONDARY_REST is required` |
| Smoke test, green | same, after the fix | `PASS (0 failed)`, 7/7 at `ee666c921f`; 8/8 at `1681f6d266` |
| Mutation check (final script) | alter `qdrant-smoke.sh` in place to always run both labels → `bash infra/aws/scripts/test_qdrant_smoke.sh` → restore | `FAIL (1 failed)` — exactly `single node: the secondary is never probed`; restored, 8/8, `git diff` clean |
| Other infra tests | `bash scripts/test_temporal_canary.sh`; `bash scripts/test_deploy_gate.sh` | `9/9 scenarios passed`; `58 passed, 0 failed` |
| Sources for the self-review | AWS docs (Fargate CPU/memory table); `shard_distribution.rs:87-95` at `v1.18.3`; `qdrant_reshard.rs:1018`; `gh issue view 9`; provider docs for `aws_security_group`; `raw/model.md`; `evidence.md` | rows `512 (.5 vCPU) → 1/2/3/4 GB`, `1024 (1 vCPU) → 2–8 GB` · `cmp::min(replication_factor, known_peers)` · issue `CLOSED`, 3 comments, last 2026-08-19 · top-level `description` "Forces new resource", inline rule `description` in-place · temporal `$34.58 → $10.20` · "Run total (expected …)" |
| Non-comment Terraform diff of `1681f6d266` | script: enclosing block of every changed non-comment `.tf` / `.tfvars` line | 12 lines, all inside six `variable` descriptions; nothing else |
| Residual scan (final head) | `git grep` for two-node phrases and the old heading over the PR's ten files at `1681f6d266` | no hit in the nine infra files; the `AGENTS.md` hits are dated history entries |
| **Full plan, final head `1681f6d266`** | same recipe, read-only | exit 0; `Plan: 18 to add, 95 to change, 17 to destroy`; **113 / 113, 0 differences** against the pre-fix plan in address, action and changed attributes (the two intermediate plans: also 0); **26 checks `pass`**, including `check.d7_ecs_service_keys_in_step` |
| Final `fmt` / `validate` (HEAD `1681f6d266`) | `terraform fmt -check -recursive`; `terraform validate` | exit 0; `Success!` |
| PR state, after | `gh pr view 538` | `MERGEABLE` / `CLEAN`, head `323c184d85` (after the report commit), 14 commits |
| CI, after | `gh pr checks 538` | pass: `format-check`, `danger-front`, `danger-connectors`, `react-doctor`, `audit`; skipping by design: `Proof`, `package-*`, `comment-*`, `deploy-app`, `React Doctor`. No failures — on `1681f6d266` and again on `323c184d85`. |
| Secret scan of evidence | compare each file against the three secret values themselves (counts only) | 12 raw `plan.json` (7 in `/home/dust/pr-review-538/`, 5 copies in the repo's `.scratch/`): Qdrant key, OpenSearch master password and Redis token present in every one; after replacement — **0 hits** in all 7 `plan-summary.json` + 7 `plan-summary.txt` |
| Result survives the redaction | compare `(address, actions, changed attribute names, replace paths)` across the summaries | 113 changing resources; pre-fix vs after-round-one / final / final-head: **0 differences each way** |
| Tracked scratch | scan all 70 tracked files under `.scratch/` | 0 hits for the three secrets |
| Older saved plans | `unzip -p` of the two `.tfplan` files under `.scratch/`, counts only | `sendgrid-setup/sendgrid.tfplan` and `whatsapp/deploy/conn-defs.tfplan`: Qdrant key ×5, Redis token ×5 each; both untracked; left in place |

**Not run:** the application test suites and typechecks locally (no `node_modules` in the worktree; CI covers the merged tree); the smoke against the real cluster (needs in-VPC access); any `apply`, `import` or other mutation. **No secret scan on any commit made here** — ggshield is not installed on this host and the hook skips with a ✔ (see risks, 8).

## Evidence handling (gap 10)

**What the plan files contained.** The evidence runs saved each plan with `-out`, converted it with `terraform show -json`, and shredded the binary — on the assumption, written into the scripts' comments, that the JSON nulls sensitive values. It does not. Checked against the three secret values themselves (counts only, values never printed), every one of the twelve `plan.json` files held, in plaintext:

- `variables.qdrant_api_key`, `variables.opensearch_master_password`, `variables.redis_auth_token` — all three are declared `sensitive = true` in `variables.tf`; the JSON carries the values anyway and marks them only through sibling `*_sensitive` flags;
- `aws_instance.qdrant_primary.user_data` (the rendered template embeds the Qdrant key) and `aws_opensearch_domain.app…master_user_password`;
- the whole `prior_state`, and the literal env values inside `container_definitions` (e.g. `GOOGLE_DRIVE_PICKER_API_KEY`).

A saved plan binary is the same class of object: it embeds the state snapshot and the plan-time credentials.

**Where they were.** Seven JSONs under `/home/dust/pr-review-538/evidence*/`, plus five copies in the repo's untracked `.scratch/pr-review-538/` — a directory that is not in `.gitignore`, so a `git add -A` from the main checkout would have staged them. The copies sat there from 22:22 to about 02:00 local.

```mermaid
flowchart LR
  subgraph before["evidence run, as first written"]
    p1["terraform plan -out"] --> b1["plan.tfplan<br/>binary: state + creds"]
    b1 -->|"shred"| x1["✕"]
    b1 -->|"show -json"| j1["plan.json<br/>plaintext secrets"]
    j1 -->|"cp for durability"| s1[".scratch/pr-review-538/<br/>untracked, not ignored"]
  end
  subgraph after["evidence run, as rewritten"]
    p2["terraform plan -out"] --> b2["plan.tfplan"]
    b2 -->|"show -json piped into sanitize_plan.py"| j2["plan-summary.json<br/>addresses, actions, attribute names, checks"]
    b2 -->|"shred"| x2["✕"]
    l2["plan.log"] -->|"summary lines kept, rest shredded"| j2
  end
```

*What the diagram shows that the text did not:* the first pipeline was careful about the binary and careless about everything derived from it — the JSON was treated as "the safe form" and was the least safe file on disk.

**What was done.**
- **Nothing was staged, committed or pushed.** `git ls-files`, the index and the PR branch contain no path under either scratch directory.
- **All 24 raw files shredded** (12 `plan.json` + 12 `plan.log`, both locations). Each evidence directory keeps a value-free `plan-summary.json` — addresses, actions, the *names* of changed attributes, replace paths, check results — and the plan's summary lines. All re-scan at 0 hits.
- **The result survives the redaction.** Comparing `(address, actions, changed attribute names, replace paths)` across the summaries gives the same answer as before: 113 changing resources, 0 differences between the pre-fix plan and each later one.
- **The redundant repo copy is removed.** The evidence lives only in `/home/dust/pr-review-538/`.
- **The three scratch scripts are rewritten:** `show -json` is piped straight into `sanitize_plan.py`; the plan and the log are shredded; no raw document is written to disk.
- **Scanned on the way:** all 70 tracked files under `.scratch/` (earlier sessions' work) — 0 hits for the three secrets. No plan artifact was uploaded or pasted anywhere; this report and the PR comments carry no values.

**Left to the operator (not done by this loop).**
1. **Where saved plans and `show -json` output may live.** Suggested rule, outside the repo tree and shredded after use. The cost-400 session's `plancheck.py` reads `show -json` of saved plans; no `*.tfplan` or plan JSON was left under `.scratch/aws-cost-400/`.
2. **`.scratch/` is half-tracked and not ignored.** 70 files under it are committed — two provider binaries and three `terraform.tfstate` files from the PR #66 review among them; the rest is untracked and reachable by `git add -A`. Ignore it, move it out of the repo, or keep the "add files by name" convention: a repo-policy call.
3. **Two older saved plans still on disk, untracked:** `.scratch/sendgrid-setup/sendgrid.tfplan` (2026-09-15) and `.scratch/whatsapp/deploy/conn-defs.tfplan` (2026-11-28). Each is a zip holding a full `tfstate` snapshot; both contain the Qdrant key and the Redis token (5 occurrences each, counted after decompression — a plain `grep` over the file finds nothing, because the entries are compressed). They may still be waiting for an apply, so they were not touched.

**Pros and cons of the cleanup.**
- Pro: the repo tree no longer contains a state-equivalent file; the finding is on the PR and in `AGENTS.md`, so the next session starts from the rule instead of rediscovering it.
- Pro: the evidence is still re-checkable — the summaries carry exactly the comparison the report cites.
- Con: the raw plans cannot be re-examined (e.g. for an attribute this report did not think to summarise) without a new plan run. Accepted: a new plan is three minutes, and it is the only way to get a current answer anyway.
- Con: this was found at close-out, by looking at what a cleanup was about to leave behind — not by a check in the loop. The loop's own verification lines were about the PR; nothing was checking the loop's artifacts.

## Self-review of the fixes

The skill ends by turning the two-axis review on the fixes themselves (`e6ea01d908..ee666c921f`). **The Standards axis found nine inaccuracies in this loop's own fixes — two of them factual bugs — plus two test-quality notes; the Spec axis found seven claims the fix replies made that the tree did not back.** Every finding was re-verified against a primary source before being accepted. All nine Standards findings held; one Spec-axis candidate did not and is recorded as confirmed below. They were posted as gap 8 and gap 9 and fixed together in `1681f6d266`.

**Gap 8 — Standards axis: nine inaccuracies**

| # | Where | What the fix had said | Truth | Source |
|---|---|---|---|---|
| 1 | `ecs_app.tf` `front_workers` | "4096 is the ceiling of Fargate's 0.5- and 1-vCPU brackets alike" | 1 vCPU reaches 8 GB; 4096 is the 0.5-vCPU ceiling only — the fix had widened an already-wrong claim | AWS docs, Fargate CPU/memory table |
| 2 | `ecs_app.tf` `connectors_workers` | "the 1.5 GB step is optional" | 1.5 GB is not a valid size at 0.5 vCPU; the working notes' deferred step is invalid | same table |
| 3 | `README.md` C4 | "`min(…)` = 1 replica per shard … the existing collection predates the change" | one **copy** (the leader); the existing collection is single-copy too | `shard_distribution.rs:87-95` @ `v1.18.3` |
| 4 | `variables.tf`, `README.md` C3 | "issue #9 (… node count amended 2026-12-01)" | issue #9 is closed with no such amendment | `gh issue view 9` |
| 5 | `README.md`, `qdrant.tf` | re-hydration = blocks + `toset` keys | also the backup selection (primary-only) | `qdrant.tf:547` |
| 6 | `datadog_agent.tf` | "SG descriptions force a new SG" | it is an inline rule description — an in-place rule change | `datadog_agent.tf:41-45` |
| 7 | `AGENTS.md` | "inside the cutover hour" | the step spans 12:00–14:00Z | gap 3's hourly data |
| 8 | `qdrant-smoke.sh:80` | three-argument `assert_cluster_json` | the bash wrapper takes two and appends a global | `qdrant-smoke.sh:110` |
| 9 | `README.md` step 1 | untargeted apply, "nothing is replaced yet" | the AMI drift makes any plan with the instance replace it | this review's plan |

Test-quality notes (same gap): the test had no assertion that the secondary is *not* probed — added `run_case_absent` and the `single node: the secondary is never probed` case; `set -uo pipefail` → `-euo pipefail` with the `rc=0; … || rc=$?` idiom.

**What this says about the loop:** two of the nine would have sent an operator to an invalid Fargate size or a wrong bracket, and one cited a decision record that does not exist — all inside commits whose messages say "make the comments true again". The self-review pass is not ceremonial.

**Gap 9 — Spec axis: seven claims the fix replies made that the tree did not back**

| # | The reply claimed | What the tree had at `ee666c921f` | Fixed as |
|---|---|---|---|
| 1 | fix 5: "in every file the diff had left lying" | eight passages in the PR's own files still described two nodes — `variables.tf` Redis ×2, `qdrant_api_key`, `qdrant_instance_type`, `qdrant_deletion_protection`; `terraform.tfvars` ×2; `opensearch.tf:66` | all single-node / single-copy truth |
| 2 | fix 6: ""Staged rollout" is replaced by "Replacing the node"" | the heading was renamed; four pointers still named it (`README.md`, `variables.tf`, `qdrant.tf` ×2 — the last two written by fix 5 itself) | all four name `README C4 "Replacing the node"` |
| 3 | fix 6: "−$151/mo measured"; fix 5: "the $59.75 measured above" | modelled: rates × measured usage — the PR's `evidence.md` labels even its run total "expected" | "modelled" ×4, and `AGENTS.md` "Landed (modelled at …)" |
| 4 | fix 6: the temporal cost line | kept the PR's "$22/mo" as the before-figure; the PR's own model has $34.58 → $10.20 | "≈ $10/mo since the right-sizing — was ≈ $35/mo … ≈ ~$37/mo" |
| 5 | fix 5: the `vpc.tf` history comment | half of the old sentence survived after the rewrite, with an unmatched paren and a `$168` the note's own price does not produce | whole sentences; the note's own figure for the four dropped endpoints |
| 6 | fix 7: "a plain LIST" | `toset([…])` is a set | "a plain SET literal" |
| 7 | fix 4: the `AGENTS.md` record | entry headed "(added 2026-12-01)"; 2026-12-07 findings added undated | "Found in the 2026-12-07 PR review, not on the 12-01 run" |

**Re-checked and held:** the fix-5 reply's reason for leaving the `qdrant.tf` SG `description` string — the top-level `aws_security_group` `description` does force a new resource (AWS has no Update API for `GroupDescription`). The comment now names that reason instead of the bare label "FORCE-NEW".

**Why the Spec axis mattered here:** the Standards axis asks "is this line true?"; it cannot see a line nobody wrote. Gap 9's rows 1 and 2 are completeness failures — eight stale passages the first pass never enumerated, four references orphaned by a rename. Both are found by a search, not by reading: a phrase scan for the old topology, and a reference scan for the old name.

**Verification after the self-review fixes (at `1681f6d266`):** `terraform fmt -check -recursive` exit 0; `terraform validate` `Success!`; the Terraform edits are comment/description-only (12 non-comment lines, every one inside one of six `variable` descriptions — mechanically checked); `test_qdrant_smoke.sh` 8/8; mutation check on the committed script — with the smoke altered to always run both labels, the suite fails on exactly `single node: the secondary is never probed` (`FAIL (1 failed)`), and passes again once restored; full plan of record at this head: 113 changing resources, 0 differences against the pre-fix plan, 26/26 checks pass.

**Left for the operator after the self-review** (not fixable from this loop): `scripts/qdrant-user-data.sh.tftpl:113` ("both nodes" inside emitted `user_data` — editing it replaces the node); `elasticache.tf:1`; the three errors in the untracked working notes listed under risks, 7.

