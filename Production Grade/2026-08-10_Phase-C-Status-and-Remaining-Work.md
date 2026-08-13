# Phase C — Status, Remaining Work & Phase-D Readiness Reference

> **Purpose:** a single, complete reference for proceeding with Phase C (Managed
> Stateful Infra, WS-2) so that the app is **fully working after Phase D ends**.
> Read this before touching any Phase C ticket. It supersedes nothing — it
> summarizes state and pins the ordering the other docs (plan + tickets + workflow)
> assume.
>
> **Snapshot date:** 2026-08-10. **Tracking:** GitHub issues #7–#12
> (Phase C milestone), epic #1. **Source docs:** `2026-08-06_V2b-…grilled.md`
> (plan), `2026-08-06_V2-aws-tickets.md` (tickets), `2026-08-06_V2-github-workflow.md`
> (how to work an issue).

---

## 1. Where things stand right now (2026-08-10)

### ✅ DONE — landed on `feat/bedrock-litellm-and-deepseek-providers`

| What | Issue | PR | Notes |
|---|---|---|---|
| **Phase A** storage abstraction (`StorageBackend` + GCS + S3) | — | #35 | `STORAGE_BACKEND=s3` works in code; live S3 smoke is operator-owned. |
| **B1** Terraform foundation (VPC 3-AZ, KMS, CloudTrail, account baseline) | #2 | #37 | `infra/aws/` in monorepo (ADR-001). Outputs: `vpc_id`, `private_subnet_ids`, `foundation_kms_key_arn`, VPC endpoints (S3/ECR/STS/secretsmanager/logs). |
| **B3** ECR repos (7) + lifecycle + GitHub OIDC build role | #4 | #38 | `infra/aws/ecr.tf`. |
| **B4** `build-aws.yml` GHA (build → ECR) | #5 | #39 | Depot engine, front dual-target. |
| **B5** `core.Dockerfile` builds `init_db`; `psql` in connectors image | #6 | #36 | Migration runner images now have what they need. |
| **B2** Bedrock availability gate **harness + runbook** | #3 | #40 | ⚠ Harness landed; **the verdict is NOT in** — #3 is still OPEN (see §2). |
| **C5 code half** — `TEMPORAL_ADDRESS` env override | #11 | #42 *(open)* | Dual-cloud-safe; the only Phase C code change. |
| **C1 RDS** — fresh-create (Path A) Terraform authored | #7 | #45 *(open)* + docs in #48 | Path A (fresh empty RDS + migrations); Path B snapshot-restore was blocked (cross-account, un-shareable key, no data to carry). |
| TLS-for-Postgres code (`DB_SSL` / `CORE_DB_TLS`) | — | (2026-08-01) | Already verified live; no new DB code in Phase C. |

### 🔶 OPEN PRs (awaiting your review/merge)

| PR | Branch | Merges what | Close behavior |
|---|---|---|---|
| #41 | `docs/phase-b-work-history` | Phase B AGENTS.md work-history entry | docs only |
| **#42** | `ws-2/c5-temporal-address-override` | C5 code half (`TEMPORAL_ADDRESS`) | `Refs #11` — issue stays open (IaC half remains) |
| **#45** | `ws-2/c1-greenfield-rds` | C1 RDS Terraform (Path A fresh-create) | `Refs #7` — issue stays open (apply gated on B2) |
| **#48** | `ws-2/c1-rds-strategy` | Phase C ticket-sync + C1 Path-A doc correction | docs only |

### ❌ NOT STARTED — all Phase C infrastructure

**All six C-tickets' Terraform is unbuilt.** Nothing in `infra/aws/` beyond the
Phase B foundation exists yet. The work breakdown is in §3.

---

## 2. ⛔ Two compulsory prerequisites — block ALL `terraform apply`

These must be resolved **before any Phase C `terraform apply`**. Authoring the
`.tf` (no spend) is safe now; **applying is not**, until both are cleared.

### P-1. B2 premise gate — issue #3, OPEN (can reopen the REGION decision)

`#3` verifies that every required Bedrock model (Claude / Mistral / DeepSeek
families) is available in **ap-southeast-2**, even cross-region. The harness
landed (#40) but **no verdict has been pasted into the issue**.

- **If PASS:** close #3, unblock Phase C applies. Proceed.
- **If FAIL:** the **region decision reopens** — every ap-southeast-2-locked
  resource (all of Phase C) would be in the wrong region. Do NOT apply any C
  Terraform until the region is re-confirmed.

> The existing live test RDS is in ap-southeast-2, and the LiteLLM integration
> is wired for that region — both strong signals the region is likely fine. But
> the gate exists precisely because "likely fine" isn't "verified." **Run it.**

**Action (operator):** `cd scripts/bedrock && ./check-bedrock-availability.sh`
with real AWS creds → paste raw output + `VERDICT: PASS|FAIL` into #3 → close or
escalate. **Same-day deliverable per the plan.**

### P-2. Terraform state backend bootstrap — operator-owned, UNVERIFIED

`infra/aws/README.md` documents the one-time out-of-band creation (these
resources can't manage themselves):
- **S3 bucket** `prossima-aws-tfstate` (versioning, AES256) — `ap-southeast-2`
- **DynamoDB lock table** `prossima-aws-tfstate-lock` (`LockID` HASH, PAY_PER_REQUEST)

Also: **root MFA** must be enabled on the root account (AWS Config detects it;
hard gate before prod — `aws iam get-account-summary --query SummaryMap.AccountMFAEnabled` must return `1`).

**Action (operator):** run the `aws s3api create-bucket …` / `put-bucket-versioning …`
/ `put-bucket-encryption …` / `aws dynamodb create-table …` commands in the README.
Verify `terraform init` succeeds against the remote backend before Phase C
begins.

> **Why this matters:** every Phase C ticket is `[IaC]` and verifies with
> `terraform plan/apply` — neither runs without the state backend. The Phase B
> foundation itself can't have been *applied* yet without it, so the foundation
> outputs C1–C6 reference (`vpc_id`, etc.) may not exist in AWS yet either.
> **Confirm the foundation is applied before authoring C Terraform that consumes
> its outputs**, or author against the output *names* and apply B+C together.

---

## 3. Phase C remaining work — ticket by ticket

> **All six are `[IaC]` + `[OPS]` except C5 (also `[CODE]`, code half done).**
> C1/C2/C3/C4/C6 depend only on B1 (✅ merged). **C5 IaC depends on C1 + C3.**

### C1 · Create production RDS in the foundation VPC · #7 · [IaC+OPS]
**Status: Terraform authored — PR #45 (Path A fresh-create); apply gated on B2 (#3).**

- **What (fresh-create, Path A — revised 2026-08-13):** `aws_db_subnet_group`
  (B1 private subnets) + `aws_db_parameter_group` (postgres16, `rds.force_ssl=1`,
  `name_prefix`) + `aws_security_group` (5432 from `var.vpc_cidr` → ECS task SG in
  D2) + `aws_db_instance.primary` (PostgreSQL **16.x** declared, Multi-AZ,
  storage-encrypted w/ foundation CMK, `manage_master_user_password=true`,
  `publicly_accessible=false`, `lifecycle.prevent_destroy=true`; no snapshot —
  engine/version/storage are declared, not inherited) + `aws_db_instance.replica`
  (different AZ, `replicate_source_db=primary.arn`).
- **Why fresh-create (not snapshot-restore, not import):** the snapshot-restore
  (Path B, 2026-08-12) was blocked — the throwaway `reminder-agent-prod` is in a
  **different account**, encrypted with AWS's **un-shareable default key**, and
  carried **no data worth preserving**. Fresh-create sidesteps the cross-account
  snapshot dance and starts a clean `schema_migrations` ledger. RDS can't move
  VPCs in-place (so not an import either). Deletion is fail-closed by default
  (`prevent_destroy` + deletion-protection); break-glass in `infra/aws/README.md`.
- **Operator steps (after apply):** reach the private RDS via an SSM Session
  Manager bastion → fetch the RDS-managed master password from Secrets Manager →
  run `infra/aws/scripts/init-app-databases.sql` (creates the 5 DBs + the
  `reminder_agent` role) → run migrations (`migration:apply` + `init_db`, fresh
  ledger) → swap `.env` DSNs to the new endpoint (**don't** set
  `DB_SSL=disable`/`CORE_DB_TLS=disable` for RDS) → retire `reminder-agent-prod`
  after soak.
- **Est: ~1 day** (Terraform — done in PR #45) + operator init/migrate/swap.
- **DoD:** `terraform plan` clean post-apply; 5 DBs present; replica reachable;
  `SHOW ssl=on`; `migration:status` 0 pending (fresh ledger, migrated not carried).

### C2 · ElastiCache Redis (Multi-AZ) · #8 · [IaC]
**Status: NOT started.**

- **What:** `aws_elasticache_replication_group` in B1 private subnets, Multi-AZ,
  automatic failover, reuse foundation KMS. The app uses **two** Redis URIs
  (`REDIS_URI`, `REDIS_CACHE_URI`) — likely two replication groups.
- **After apply:** set `REDIS_URI` / `REDIS_CACHE_URI` to the new endpoints.
- **Est: ~0.5 day.**
- **DoD:** `redis-cli` from a private-subnet task connects to both; app pings.

### C3 · OpenSearch Service domain · #9 · [IaC]
**Status: NOT started. ⚠ flag is RESOLVED (de-risked by code investigation).**

- **What:** `aws_opensearch_domain`, **engine OpenSearch 2.x (e.g. 2.13+)**.
  Investigation confirmed: the app uses ES client `^8.15.0` but the **entire API
  surface is 7.x-compatible** (no kNN/dense_vector, no runtime fields, no 8.x-only
  DSL). The only non-default dependency — the **`analysis-icu`** plugin (used by
  `user_search`) — is **bundled** on OpenSearch Service 2.x. No code change
  needed.
- **After apply:** create the 3 live indices via `scripts/create_elasticsearch_index.ts`
  (`agent_message_analytics`, `user_search`, `agent_document_outputs`); set
  `ELASTICSEARCH_URL`/`USERNAME`/`PASSWORD` to the domain's master-user creds.
- **Est: ~0.5–1 day.**
- **DoD:** version parity; app indexing works against the new domain.

### C4 · Qdrant on EC2 (primary + secondary) · #10 · [IaC+OPS]
**Status: NOT started.**

- **What:** 2 × `aws_instance` in B1 private subnets replicating the
  `docker-compose.yml:12-44` topology: image `qdrant/qdrant:v1.18.3`, ports
  **6333 (REST) / 6334 (gRPC) / 6335 (gossip)**, secondary joins via
  `--bootstrap`, EBS for `/qdrant/storage`, `aws_backup_plan` for snapshots, SG
  scoped to the ECS task SG. Point `QDRANT_CLUSTER_0_URL` at the primary's 6334.
- **Key fact:** the app talks to **one** endpoint (`QDRANT_CLUSTER_0_URL`, gRPC
  6334, in `core/` Rust). The "secondary" is a **Qdrant-native cluster peer**
  (replication_factor=2 already configured in `create_collection.rs`), NOT an
  app-level read-replica. No app-side fanout to wire.
- **Operator step:** migrate collections from docker Qdrant (snapshot/restore or
  re-embed). Vectors are 1536-dim Cosine, int8-quantized, on-disk.
- **Est: ~1 day.**
- **DoD:** both nodes reachable; collection migration succeeds; snapshots scheduled.

### C5 · Temporal self-hosted on ECS · #11 · [CODE+IaC]
**Status: CODE half DONE (PR #42); IaC half NOT started (blocked on C1+C3).**

- **Code (✅ done, PR #42):** `TEMPORAL_ADDRESS` env override in
  `front/lib/temporal.ts` + `connectors/src/lib/temporal.ts`. Unset = current
  `.tmprl.cloud` behavior (cloud Temporal keeps working).
- **IaC (❌ not started):** ECS deployment of `temporalio/auto-setup` + its own
  RDS (reuse the C1 pattern — *separate* DB from the app RDS) + its own OpenSearch
  (reuse the C3 domain, or a dedicated one). **Blocked until C1 + C3 land.**
- **Post-boot (operator):** register the 3 search attributes:
  ```
  temporal operator search-attribute create \
    --name connectorId --type Int \
    --name conversationId --type Text \
    --name workspaceId --type Text
  ```
  Then set `TEMPORAL_ADDRESS` to the self-hosted endpoint (private DNS from D5).
- **Est: ~1–1.5 days** (after C1+C3).
- **DoD (3 of 3 to close #11):** `tsgo` clean (✅); workers connect & workflows
  execute (needs IaC); `search-attribute list` shows all 3 (needs server up).

### C6 · 9 S3 buckets (versioned, SSE-KMS, TLS-only) · #12 · [IaC]
**Status: NOT started.**

- **What:** `aws_s3_bucket` × 9 + versioning + public-access-block + SSE-KMS
  (reuse foundation KMS) + TLS-only bucket policy. The 9:
  - 8 consumed by `front/lib/file_storage/config.ts`: `DUST_UPLOAD_BUCKET`
    (public), `DUST_PRIVATE_UPLOADS_BUCKET`, `DUST_UPSERT_QUEUE_BUCKET`,
    `DUST_DATA_SOURCES_BUCKET`, `DUST_WEBHOOK_REQUESTS_BUCKET`,
    `DUST_LLM_TRACES_BUCKET`, `DUST_POKE_USER_CONFIG_BUCKET`, `DUST_TABLES_BUCKET`.
  - 1 consumed by egress-proxy (Rust): `EGRESS_PROXY_POLICY_BUCKET` — **not
    exercised until E6**, but create now for parity.
- **IAM:** policy granting the front task role access scoped to the 9 (task role
  itself lands in D2 — create the policy now, attach then).
- **After apply:** set the 8 `DUST_*_BUCKET` env vars + flip `STORAGE_BACKEND=s3`.
  Smoke 8 buckets via `lib/file_storage/backend.test.ts` with
  `DUST_TEST_STORAGE_BACKEND=s3`.
- **Est: ~0.5 day.**
- **DoD:** versioning + policy confirmed; app writes/reads with `STORAGE_BACKEND=s3`.

---

## 4. Ordering — what to do when

```
                 ┌─ P-1 B2 gate (operator, same-day) ──────────┐
                 │   PASS → proceed;  FAIL → region reopens    │
                 └─ P-2 tfstate bootstrap (operator) ──────────┘
                              │  (both must be green)
                              ▼
   ┌── C1 RDS ──┐  ┌── C2 Redis ──┐  ┌── C3 OpenSearch ──┐  ┌── C4 Qdrant ──┐  ┌── C6 S3 ──┐
   │  Path A     │  │              │  │   (de-risked)     │  │  2-node cluster│  │  9 buckets│
   │  ~1d        │  │  ~0.5d       │  │   ~0.5-1d         │  │  ~1d           │  │  ~0.5d    │
   └──────┬──────┘  └──────────────┘  └────────┬──────────┘  └────────────────┘  └───────────┘
          │                                     │
          └────────────────┬────────────────────┘
                           ▼
                   ┌── C5 Temporal IaC ──┐   (the critical-path long pole)
                   │  ECS + own RDS + OS  │
                   │  ~1-1.5d             │
                   └──────────┬───────────┘
                              │  + register search attributes
                              ▼
                        Phase C DONE → Phase D (ECS services)
```

### Waves

- **Wave 0 (operator, now, blocking everything):** P-1 (B2 verdict) + P-2
  (tfstate bootstrap). Also: apply the Phase B foundation if not yet applied
  (C1–C6 consume its outputs).
- **Wave 1 (code/author, parallel, no spend):** author C1, C2, C3, C4, C6
  Terraform. **Merge PR #42 (C5 code)** and **#43 (C1 docs)** so the next session
  reads the corrected plan.
- **Wave 2 (apply, after Wave 0 green + B2 PASS):** `terraform apply` C1 →
  (C2, C3, C4, C6 in parallel) → C5 IaC last (needs C1+C3 outputs).
- **Wave 3 (operator, after each apply):** `.env` / Secrets Manager swaps +
  migration runs + smoke per ticket (§3 "operator steps").

**Critical path:** P-1 → P-2 → C1 → C5. **Longest pole:** C5 (sits on C1+C3).
**Phase C total: ~4–5 engineer-days** (matches the plan's "~4 days"), assuming
Wave 0 is clear and one engineer works sequentially after the parallel applies.

---

## 5. ⛔ COMPULSORY — what Phase C MUST deliver for Phase D to produce a working app

> Phase D's milestone is *"clients can use chat, agents, connectors, tables — no
> sandbox yet."* The Phase D ECS services (D2) boot into private subnets and
> reach their stateful deps over the VPC. **If any Phase C deliverable below is
> missing or mis-wired, a Phase D service fails its health check and the app is
> broken.** D2 explicitly depends on "all of C" — this is why.

### Every Phase C ticket is a hard Phase-D dependency — no exceptions

| Phase C deliverable | If missing at Phase D → | Who breaks |
|---|---|---|
| **C1 RDS** (the 5 DBs) | No databases. `init_db` no-ops; every query 500s. | **ALL services** (front-api, core-api, connectors, oauth) |
| **C2 Redis** (`REDIS_URI` + `REDIS_CACHE_URI`) | No session cache / rate-limit / queue backend. | **front-api** (sessions, caching, upsert queue coordination) |
| **C3 OpenSearch** | Search returns empty; analytics indices missing. | **front-api** (user_search, agent analytics, observability dashboards) |
| **C4 Qdrant** (`QDRANT_CLUSTER_0_URL`) | Data-source retrieval (RAG) returns nothing; `core-api` vector search fails. | **core-api** (data source retrieval — the core of the product) |
| **C5 Temporal** (`TEMPORAL_ADDRESS` → self-hosted) | **ALL background workflows fail to start.** No data-source sync, no agent loops, no upsert queue, no analytics queue. | **front-workers + connectors** (Temporal workers) — chat appears to work then silently drops every async task |
| **C6 S3 buckets** (`STORAGE_BACKEND=s3` + 8 `DUST_*_BUCKET`) | File uploads 500; data-source documents can't be stored; traces drop. | **front-api** (every object-storage flow) |

### The runtime wiring that MUST happen during Phase D (not C)

Phase C builds the infra; Phase D **points the app at it**. These env flips are
compulsory for the C infra to actually be used — they land in Phase D tickets
(noted so you don't miss them):

| Env / config | Value for AWS | Set in Phase D ticket |
|---|---|---|
| The 9 `*_DATABASE*_URI` + 4 `*_READ_REPLICA_URI` DSNs | New RDS endpoint, `?sslmode=require`, replicas → real replica | **D2** (task defs) / **D7** (Secrets Manager) |
| `REDIS_URI` / `REDIS_CACHE_URI` | ElastiCache endpoints | **D2 / D7** |
| `ELASTICSEARCH_URL` / `USERNAME` / `PASSWORD` | OpenSearch domain master-user | **D2 / D7** |
| `QDRANT_CLUSTER_0_URL` | Qdrant primary gRPC 6334 (private DNS) | **D2 / D7** |
| `TEMPORAL_ADDRESS` | Self-hosted Temporal endpoint (Cloud Map, D5) | **D5** (Cloud Map DNS) |
| `STORAGE_BACKEND` | `s3` | **D2** (task env) |
| The 8 `DUST_*_BUCKET` | The 9 C6 bucket names | **D2 / D7** |
| `PREFERRED_LLM_HOST` | `litellm` (LiteLLM → Bedrock) | **D5** (LiteLLM ECS service) |
| `LITELLM_BASE_URL` | LiteLLM private DNS (D5) | **D5** |
| `REGION` / region config | `ap-southeast-2` (D6 code change) | **D6** |

> **The trap:** Phase D tasks will *boot* (pass liveness) even if a stateful dep
> is mis-wired — but they'll **fail readiness or 500 on first request**. The
> substantive readiness probes (D3) exist precisely to catch this. **Do not
> declare Phase D "working" without exercising each service's real path**
> (chat create, data-source sync, a file upload, a search) — not just a `GET /` 200.

### Specifically for Temporal (C5) — the easiest to get subtly wrong

Because Temporal is async, a broken `TEMPORAL_ADDRESS` or missing search
attributes won't crash the app at boot — **chat will look alive but every
background workflow silently fails.** Compulsory checks before declaring Phase D
done:
1. `TEMPORAL_ADDRESS` resolves to the self-hosted endpoint (not `.tmprl.cloud`).
2. `temporal operator search-attribute list` shows `connectorId`, `conversationId`,
   `workspaceId` — without these, list/query filters return empty and
   `checkRunningUpsertWorkflows` breaks.
3. Trigger a real workflow (e.g. start a data-source sync) and confirm it reaches
   `Running` in the Temporal UI, not just "queued."

---

## 6. The one subtle risk to carry forward

**ECS task role ↔ Phase C infra IAM.** C6 creates the S3 access policy but the
task role it attaches to lands in D2; C1/C4 SGs are scoped to "the ECS task SG"
which also lands in D2. **Author these references by name/variable now; they
resolve at apply once D2 exists.** If you apply C in isolation before D2, use
`var.vpc_cidr` for SG ingress and a broad S3 policy, then tighten in D2. This is
expected — Phase C and the IAM/SG wiring in D2 are designed to converge.

---

## 7. Quick reference — what to do next (in order)

1. **(operator)** Run B2 gate (#3) → paste verdict → close or escalate.
2. **(operator)** Bootstrap tfstate (S3 + DynamoDB) + verify foundation applied.
3. **(you)** Merge open PRs: #41, #42 (C5 code), #43 (C1 docs).
4. **(you)** Author C1/C2/C3/C4/C6 Terraform in `infra/aws/` (one branch each
   off feat, `ws-2/c<N>-<slug>`). No spend.
5. **(operator, after B2 PASS)** `terraform apply` C1 → C2/C3/C4/C6 parallel →
   operator `.env` swaps + migrations + smoke per ticket.
6. **(you)** Author C5 IaC (needs C1+C3 outputs) → apply → register search
   attributes → set `TEMPORAL_ADDRESS`.
7. **Phase C done →** Phase D (D1–D7), carrying the §5 runtime-wiring checklist.
