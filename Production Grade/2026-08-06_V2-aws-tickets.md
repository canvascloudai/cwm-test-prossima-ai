# Production Deployment — Subagent Tickets

> **Source of truth:** `Production Grade/2026-08-06_V2b-aws-deployment-plan-grilled.md`.
> Each ticket is scoped for a single subagent: self-contained inputs, files to touch, definition-of-done, and dependencies.
> **Legend:** `[P]` = parallelizable (no blocking dep); `[SEQ]` = must wait on listed deps; `[CODE]` = in-repo code; `[IaC]` = Terraform / AWS; `[OPS]` = operator-run commands.

---

# Phase A — Storage Abstraction (WS-3)  · CODE · dual-cloud-safe  ✅ DONE (2026-08-06)

> All Phase A tickets default `STORAGE_BACKEND=gcs`; GCS path stays green throughout. Run `npx tsgo --noEmit` after each.
>
> **STATUS: all of Phase A is implemented.** `StorageBackend` interface + `GCSFileHandle`/`S3FileHandle` + `S3StorageBackend` + neutral error model landed in `front/`. `tsgo` clean across front/front-api/connectors. The 4 bypass sites are clean of runtime `@google-cloud/storage` imports. S3 live round-trip deferred to operator (run `lib/file_storage/backend.test.ts` with `DUST_TEST_STORAGE_BACKEND=s3`). Tickets below kept for reference with the as-built corrections folded in.

## TICKET-A1 · Author the `StorageBackend` interface  [CODE] [SEQ: none] ✅
**Subagent prompt seed:** "Read `front/lib/file_storage/index.ts`, `config.ts`, `types.ts`. Create `front/lib/file_storage/backend.ts` with the `StorageBackend`, `StorageFile`, `FileMetadata`, `StorageFileHandle`, `StorageFileMetadata` interfaces exactly per `2026-08-06_V2b-aws-deployment-plan-grilled.md` §A1. Export `RawContentUpload` type if not already exported. Do not implement anything."
- **Touch:** `front/lib/file_storage/backend.ts` (new).
- **DoD:** file exists; interfaces exported; `tsgo --noEmit` clean (no consumers yet).
- **As-built:** `file(name): StorageFileHandle` is ON the interface (9-method polymorphic handle, not "minimal"). This resolves the earlier §A1/TICKET-A1 contradiction — the handle approach won because the ~42 callers use ≥6 distinct methods on the handle.

## TICKET-A2 · Rename `FileStorage` → `GCSStorageBackend` (no behavior change)  [CODE] [SEQ: A1]
**Prompt seed:** "Rename class `FileStorage` to `GCSStorageBackend implements StorageBackend` in `front/lib/file_storage/index.ts`. Keep `FileStorage` as `export type FileStorage = GCSStorageBackend` (deprecated alias). Map native GCS `File` → `StorageFile` at method boundaries. Preserve every retry/backoff constant and `withRetryOnTransientGCSError` verbatim. Implement all new interface methods (`exists`, `stat`, `readStream`, `writeStream`, `save`) as thin wrappers over existing `file().` calls."
- **Touch:** `front/lib/file_storage/index.ts`.
- **DoD:** `tsgo --noEmit` clean; GCS smoke (upload+download via existing flows) unchanged.
- **Risk:** the ~22 `file()` callers must still compile — that's why A1 puts a minimal `file()` on the interface.

## TICKET-A3 · Make bucket factories backend-agnostic  [CODE] [SEQ: A1, A2, A6]
**Prompt seed:** "`getBucketInstance` in `front/lib/file_storage/index.ts` reads `config.getStorageBackend()` and instantiates `GCSStorageBackend` or `S3StorageBackend`. The 8 exported factory functions (`getPrivateUploadBucket`, etc.) keep their names but now return `StorageBackend`."
- **Touch:** `front/lib/file_storage/index.ts` (factories + `getBucketInstance`).
- **DoD:** `tsgo --noEmit` clean; default (gcs) unchanged.
- **Decide at impl:** if widening the return type breaks `file()` callers, fall back to keeping GCS alias return + separate `getS3*Bucket` factories. Document the choice in the file header.

## TICKET-A4 · Implement `S3StorageBackend`  [CODE] [SEQ: A1, A5, A6]  [P]
**Prompt seed:** "Add `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` to `front/package.json`. Create `front/lib/file_storage/s3.ts` with `class S3StorageBackend implements StorageBackend`. Implement every method per the GCS→S3 mapping table in §A4. Credentials: default AWS SDK chain (no keys in code). Map S3 errors to `StorageAPIError` (NoSuchKey→NOT_FOUND, PreconditionFailed→412)."
- **Touch:** `front/package.json`, `front/lib/file_storage/s3.ts` (new).
- **DoD:** `tsgo --noEmit` clean; `S3StorageBackend` satisfies the interface (compile-time check via `const _check: StorageBackend = new S3StorageBackend(...)`).
- **Cannot fully verify without a real S3 bucket** — leave a `// TODO(smoke)` and provide a manual smoke command in the file header.

## TICKET-A5 · Provider-neutral error model  [CODE] [SEQ: A1]  [P]
**Prompt seed:** "In `front/lib/file_storage/types.ts`, add `StorageAPIError`, `isStorageNotFound`, `isStoragePreconditionFailed`. Make existing `GCSAPIError`/`isGCSNotFound`/`isGCSPreconditionFailed` deprecated aliases that delegate to the new fns. GCS 404→NOT_FOUND; S3 NoSuchKey→NOT_FOUND."
- **Touch:** `front/lib/file_storage/types.ts`.
- **DoD:** `tsgo --noEmit` clean; no caller changes required (aliases).

## TICKET-A6 · Config layer: neutral bucket getters + `STORAGE_BACKEND` selector  [CODE] [SEQ: none]  [P]
**Prompt seed:** "In `front/lib/file_storage/config.ts`, add provider-neutral canonical getters (`getPrivateUploadsBucket`, etc.) that delegate to the existing `getGcs*` fns. Add `getStorageBackend(): 'gcs'|'s3'` reading env `STORAGE_BACKEND` (default `gcs`) via `EnvironmentConfig`. Same env vars / bucket names — no rename of env vars."
- **Touch:** `front/lib/file_storage/config.ts`.
- **DoD:** `tsgo --noEmit` clean.

## TICKET-A7 · Re-point the 4 GCS-SDK bypass sites  [CODE] [SEQ: A2, A4]  [P per site]
Split into 4 mini-tickets (one per site) so they can run in parallel and fail independently:
- **A7a** `front/lib/api/actions/servers/files/tools/utils.ts:33,127-143` → `bucket.stat()` + return `{path, name}` instead of a native `File`. Check downstream `file_utils.ts:116,213` for `.createReadStream()/.name` usage and adjust.
- **A7b** `front/lib/resources/file_resource.ts:101,870-873,741-745,920-978` → `writeStream/readStream/getPublicUrl`; restructure `revert()` to `copyFile(prev.name, destPath, {sourceGeneration})` instead of `.copy(destinationFile)`.
- **A7c** `front/temporal/upsert_queue/activities.ts:14,58-63` → remove `new Storage()`; use `getUpsertQueueBucket().fetchFileBuffer(path)`.
- **A7d** `front/temporal/upsert_tables/activities.ts:10,17-19` → remove `new Storage()`; use `getUpsertQueueBucket().fetchFileBuffer(path)` (**correction:** the payload lives in the upsert-queue bucket, NOT the tables bucket — table payloads are enqueued there).
- **DoD (each):** no `@google-cloud/storage` import remains in that file; `tsgo --noEmit` clean; existing tests for that file pass.

## TICKET-A8 · Contract test suite + typecheck gate  [CODE] [SEQ: A1–A7]
**Prompt seed:** "Create `front/lib/file_storage/backend.test.ts` — a contract suite parametrized over both backends (upload/download/round-trip/signed-url/list/version-list/delete/copy/not-found/precondition). Skip if no bucket env configured (`DUST_TEST_STORAGE_BACKEND` + bucket creds). Add a vitest run to the file header. Then run `npx tsgo --noEmit` across front, front-api, connectors and report exit code."
- **DoD:** test file exists and runs (skips gracefully without creds); `tsgo` exit 0.
- **Gate:** this ticket closes Phase A. No Phase B+ work until it's green.

## TICKET-A9 · Fold audit corrections into the AWS plan doc  [CODE/DOC] [SEQ: none]  [P]
**Prompt seed:** "Edit `Production Grade/2026-08-04_V1-aws-migration-plan.md`: (1) delete WS-1 step 2 (connectors migrate.js patch — already exists at `connectors/esbuild.config.ts:28-29`); (2) replace '37 non-test consumers' with '~26–32'; (3) fix `types.ts:127-128` → `types.ts:126-127` (Appendix B item 15 + security checklist); (4) add a VERIFIED GOTCHA box listing: Temporal `.tmprl.cloud:7233` hardcode (`front/lib/temporal.ts:79`, `connectors/src/lib/temporal.ts:74`), `init_db.rs:12` silent no-op, `psql`-on-PATH requirement, DeepSeek R1 placeholder (`litellm/config.yaml:82-98`)."
- **DoD:** doc edited; no contradiction with `2026-08-06_V2b-aws-deployment-plan-grilled.md`.

---

# Phase B — AWS Foundation + Images (WS-0, WS-1)

## TICKET-B1 · Terraform foundation — VPC, KMS, CloudTrail, account baseline  [IaC] [SEQ: none]  [P]
> **As-built (PR #37, merged):** Terraform lives in **`infra/aws/`** in this monorepo — per `Production Grade/ADR-001-aws-infra-in-monorepo.md` (accepted). **Not** a separate `dust-aws-infra` repo. Static validation passed (`terraform fmt -check`, `validate` → "Success!"); live acceptance is still **PENDING** (issue #2 reopened).
**Scope (as-built in `infra/aws/`):** S3 tfstate + DynamoDB lock; VPC (3-AZ pub/private, IGW, NAT); VPC endpoints (S3, ecr.api, ecr.dkr, sts, secretsmanager, logs); KMS key; **AWS Config**; **organization CloudTrail**; account password policy. Root MFA is handled as **detection + an operator gate**, not Terraform scope.
- **Prerequisites:** **AWS Organizations** (management account / delegated admin) is required for organization-mode CloudTrail testing — a generic standalone scratch account is insufficient for that path; use a separate production-org test if running standalone.
- **DoD (static — DONE):** `terraform fmt -check` exit 0; `terraform validate` → "Success!".
- **DoD (live acceptance — PENDING, issue #2 open):** bootstrap tfstate backend + DynamoDB lock; real `terraform plan`; `apply` in a scratch/organizational account; **idempotent re-plan** (no changes); root-MFA operator evidence attached to #2. Close #2 manually only after these pass.

## TICKET-B2 · Validate Bedrock model availability (PREMISE GATE)  [OPS] [SEQ: B1]
**Scope:** `aws bedrock list-foundation-models --region ap-southeast-2` + `list-inference-profiles`. Diff all 15 `litellm/config.yaml` aliases against the listing. **Known-wrong:** 3 DeepSeek aliases route to R1 — drop or keep on native. Rewrite `config.yaml` with verified ids. Smoke 1 Claude + 1 Mistral + 1 DeepSeek via `RUN_LLM_TEST=true`.
- **DoD:** all aliases resolve to a real Bedrock model id; smoke test streams a response (not 404/ValidationException).
- **Why gate first:** if required models aren't in ap-southeast-2 even cross-region, the region decision reopens.

## TICKET-B3 · ECR repos + lifecycle + OIDC GHA role  [IaC] [SEQ: B1]  [P]
**Scope:** 7 ECR repos (`dust/front-api`, `dust/front-workers`, `dust/core`, `dust/connectors`, `dust/oauth`, `dust/egress-proxy`, `dust/litellm`); lifecycle (keep last N, expire untagged); GitHub OIDC provider + one IAM role per workflow (no long-lived keys).
- **Decision — 7 images (not 6):** `dust/litellm` is a **mirror** of an approved, **digest-pinned** upstream LiteLLM image (LiteLLM is third-party, not built from our source). The mirror gets the same scanning + immutable-tag rules as the other repos; do **not** deploy LiteLLM from GHCR at runtime. (Alternative rejected: 6 artifacts + pinned GHCR runtime pull — adds a runtime external-registry dependency and an inconsistency with the 7 repos.)
- **DoD (static — DONE):** `terraform validate` clean. (Schema-level only — does **not** prove the lifecycle policy, OIDC trust, or IAM are correct.)
- **DoD (live — PENDING, addresses PR #38 review):**
  - **Lifecycle policy:** `tagStatus = any` combined with `tagPrefixList` is rejected by ECR — fix the rule shape; preview with `aws ecr get-lifecycle-policy-preview`, then `put-lifecycle-policy`, and confirm untagged/old images expire.
  - **Immutable tags:** SHA tags immutable (`IMMUTABLE_WITH_EXCLUSION` — only `latest` overwritable).
  - **OIDC trust:** verify the **exact** OIDC subject claim (`repo:prossima-ai/Beta-App-ProssimaAI:ref:refs/heads/<branch>` + workflow), not the old name-only subject. Make the workflow-trust scoping decision explicit — the current role checks repo+branch only, so do not claim workflow-level restriction.
  - **Push-role KMS:** remove direct KMS data-plane permissions from the image-push role (ECR uses service-managed grants); rely on the ECR-managed key or an explicit grant decision.
  - **Real push:** assume the role from GHA and push a test image to each repo; `aws ecr describe-images` lists it.

## TICKET-B4 · `build-aws.yml` GHA workflow (Depot → ECR)  [CODE] [SEQ: B3]
**Scope:** new `.github/workflows/build-aws.yml` mirroring `.github/actions/build-image/action.yml` but with `aws-actions/configure-aws-credentials` + ECR login instead of WIF/gcloud. **Replicate the front dual-target pattern** (`action.yml:187-240`: workers + front-api from one Dockerfile, two tags). One workflow per service (dispatch `component`).
- **LiteLLM matrix entry (decision above):** the `litellm` component does **not** build from source — it mirrors the pinned upstream digest into `dust/litellm` (a `docker pull` + `docker push` / `ecr put-image` step), so the "all 7 images" DoD produces 7 real ECR artifacts and the `litellm` `latest` step is not a no-op.
- **Action pins (correct for the declared versions):** `aws-actions/configure-aws-credentials@b47578312673ae6fa5b5096b330d9fbac3d116df` and `aws-actions/amazon-ecr-login@261fc3d4806db1fa66a15cc11113c456db8870a7` (the pins in PR #39 do not exist).
- **Required build inputs (must be explicit, not optional):** `front/custom-models.json`, Datadog, and Virtuoso inputs; a missing production build config must **fail**, not warn.
- **Triggers + concurrency:** complete path filters; prevent a manual dispatch and a main push of the same component from racing (concurrency group on `component`).
- **`latest` handling:** do not delete-then-recreate `latest` (deletion failures get silently hidden) — overwrite it directly or use a separate mutable-only step.
- **DoD (live — PENDING, addresses PR #39 review):** a green GHA run on push that **builds and pushes all 7 images** (including the mirrored `dust/litellm` — see B3/decision), each boots clean with `docker run` + AWS env, with immutable image ids (SHA digest) attached to issue #5; `aws ecr describe-images` lists each. `actionlint` + valid YAML is necessary but not sufficient.

## TICKET-B5 · Fix `core.Dockerfile` to build `init_db`; ensure `psql` on PATH  [CODE] [SEQ: none]  [P]
> **As-built (PR #36, merged):** `init_db` added to the core image build list; `postgresql-client` baked into the **connectors** image (the image PR #36 actually changed — not just front).
**Scope:** add `init_db` to `dockerfiles/core.Dockerfile:14` build list. Ensure the **front + connectors** migration images have `psql` on PATH. **Skip the connectors-migrate patch** (audit: unnecessary).
- **DoD (static):** `cargo check --bin init_db` exit 0; `docker buildx build --check` clean on `core.Dockerfile` and `connectors.Dockerfile`.
- **DoD (image-level — required; the static checks don't prove it):** real `docker run` checks against the built images:
  ```bash
  docker run --rm --entrypoint /bin/sh <core>      -ec 'test -x /usr/local/bin/init_db'   # NOT `init_db --help` (it has no arg parser)
  docker run --rm --entrypoint /bin/sh <front>      -ec 'command -v psql'
  docker run --rm --entrypoint /bin/sh <connectors> -ec 'command -v psql'
  ```

---

# Phase C — Managed Stateful Infra (WS-2)  · blast radius HIGH

> Each ticket is `[OPS]` + `[IaC]`. Data-loss risk — never `terraform destroy` on imported RDS.

## TICKET-C1 · Adopt RDS into Terraform + Multi-AZ + replica + PITR  [SEQ: B1]
**Scope:** `terraform import aws_db_instance.primary <id>`; reconcile config; enable Multi-AZ; add read replica; enable PITR / 30-day backups. Wire real `*_READ_REPLICA_URI` (currently = primary, `.env:206-209`).
- **DoD:** `terraform plan` clean post-import; replica reachable; for **each runtime** (front, connectors, core, oauth) the app's own connection is verified encrypted — `SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()` returns `ssl = true`. (`SHOW ssl` only proves the server *supports* SSL, not that the client session uses it.)

## TICKET-C2 · ElastiCache Redis (Multi-AZ)  [SEQ: B1]  [P]
**Scope:** `aws_elasticache_replication_group` for cache + queues. Wire `REDIS_URI`/`REDIS_CACHE_URI`.
- **DoD:** app pings both; `redis-cli` from a private-subnet ECS task connects.

## TICKET-C3 · OpenSearch Service domain  [SEQ: B1]  [P]  ⚠ UNVERIFIED
**Scope:** first verify the exact ES version/features the app uses (grep `front/` for ES API surface), then create `aws_opensearch_domain` matching. Wire `ELASTICSEARCH_URL`/`USERNAME`/`PASSWORD`.
- **DoD:** version parity verified; app indexing works against the new domain.

## TICKET-C4 · Qdrant on EC2 (primary + secondary)  [SEQ: B1]  [P]
**Scope:** 2 × `aws_instance` + EBS + `aws_backup_plan`. Ports 6333/6334. Snapshot schedule.
- **DoD:** both nodes reachable; collection migration from docker qdrant succeeds; snapshots scheduled.

## TICKET-C5 · Temporal self-hosted on ECS (CODE + IaC)  [SEQ: C1, C3]  ⚠ needs code change
**Scope:** ECS deployment of `temporalio/auto-setup` + its own RDS + OpenSearch. **Code change (plan missed):** add `TEMPORAL_ADDRESS` env override to `front/lib/temporal.ts:79` and `connectors/src/lib/temporal.ts:74` so the address isn't derived from the `.tmprl.cloud` namespace suffix. Post-boot, register search attributes: `temporal operator search-attribute create --name connectorId --type Int --name conversationId --type Text --name workspaceId --type Text`.
- **DoD:** workers connect; workflows execute; `temporal operator search-attribute list` shows all 3.

## TICKET-C6 · 9 S3 buckets (versioned, SSE-KMS, TLS-only)  [SEQ: B1]  [P]
**Scope:** `aws_s3_bucket` × 9 + versioning + public-access-block + TLS-only bucket policy. Buckets: data-sources, upsert-queue, webhook-requests, llm-traces, poke-user-config, tables, private-uploads, public-uploads, egress-policy. IAM policy granting front task role access scoped to the 9.
- **DoD:** `aws s3api` confirms versioning + policy; app writes/reads with `STORAGE_BACKEND=s3`.

## TICKET-C7 · Public S3 file delivery — CloudFront + OAC  [IaC] [SEQ: C6]  [P]
> **Why:** Phase A's `S3FileHandle.publicUrl()` throws unless `S3_PUBLIC_BASE_URL` is set, and C6 puts **public-access-block** on every bucket — so public files (branding, public uploads) have no delivery path until this lands. Blocking for the D milestone (chat/branding).
**Scope:** CloudFront distribution + custom domain; **Origin Access Control** on the private `public-uploads` S3 origin; a scoped bucket policy granting `s3:GetObject` to the OAC only; DNS + ACM TLS for the custom domain; `S3_PUBLIC_BASE_URL` populated in the front-api ECS task defs. (Alternative: signed application endpoint — rejected for hot-path public reads.)
- **DoD:** a real public file URL returns 200 via CloudFront from the **private** bucket; the bucket stays non-public (`get-public-access-block` = block-all); `S3_PUBLIC_BASE_URL` resolves inside the task; a direct S3 public URL 403s.

---

# Phase D — Stateless Services on ECS (WS-4)  · chat goes live

## TICKET-D0 · Connectors runtime storage: GCS → neutral backend  [CODE] [SEQ: Phase A]  ⚠ blocks D2, F5
> **Why:** Phase A (WS-3) only ported `front/` to the neutral `StorageBackend`. The `connectors/` runtime still imports `@google-cloud/storage` directly in **4 places**, so an AWS-only deployment would either keep GCP credentials/buckets alive or lose webhook / Notion / Microsoft / GitHub functionality. The Phase A "runtime GCS gone" claim is scoped to `front/` only.
**Scope:** port these 4 runtime sites to the neutral backend + scoped IAM, with connector integration tests:
- `connectors/src/lib/webhook_router_config.ts:4` (instantiation :55)
- `connectors/src/connectors/notion/temporal/activities.ts:88` (:3672)
- `connectors/src/connectors/microsoft/temporal/activities.ts:86` (:107)
- `connectors/src/connectors/github/lib/code/gcs_repository.ts:11` (:77)
- **DoD:** no runtime `@google-cloud/storage` import remains in `connectors/src/` (type-only imports allowed); `tsgo` clean; each affected connector writes/reads through `STORAGE_BACKEND=s3` in an integration test.

## TICKET-D1 · ALB + ACM cert + target groups + TLS listener  [SEQ: B1]
**Scope:** public ALB, ACM cert, target groups per service, 443 TLS listener. (WAF is in **F1**, not here.)
- **DoD:** `curl https://<alb>/api/healthz` → 200 (after D4).

## TICKET-D2 · ECS cluster + 6 task definitions  [SEQ: C1, C2, C3, C4, C5, C6, B4]
**Scope:** Fargate cluster; task defs for front-api, front-workers, core-api, oauth, connectors, litellm in private subnets. Secret refs via Secrets Manager `valueFrom`. Health probes: front-api `/api/healthz/ready` + `/startup`; others `GET /` (liveness only).
- **DoD:** each task boots and reaches healthy on the ALB target group.

## TICKET-D3 · Add substantive readiness probes to core-api / oauth / connectors / egress-proxy  [CODE] [SEQ: none]  [P]
**Scope:** each currently has only a trivial `GET /` → 200. Add a dependency-checking probe with a 2s timeout, mirroring front-api's **`routes/healthz/startup.ts`** pattern (the real dependency aggregator — `DEPENDENCY_CHECK_TIMEOUT_MS = 2000`, `Promise.all` over Redis ping + `SELECT 1`). Do **not** mirror `routes/healthz/ready.ts` — that one is a lightweight traffic-draining probe that deliberately checks no dependencies. Define dependencies **per service** (they differ): core-api → core DB; oauth → OAuth DB; connectors → DB + Redis + Temporal; **egress-proxy has no DB/cache to ping** — gate on its policy-provider load and critical init instead. Sites: `core/bin/core_api.rs:329`, `core/src/oauth/app.rs:652`, `connectors/src/api_server.ts:56`, `egress-proxy/src/health.rs:38` (route is `/healthz`, not `GET /`).
- **DoD:** `cargo check` + `tsgo` clean; the dependency probe returns 503 with a failed-dependency list when a dependency is down; egress-proxy's probe reflects its actual init/policy state.

## TICKET-D4 · Migration pre-deploy gate (ECS run-task)  [SEQ: B5, D2]
**Scope:** ECS run-task before each deploy: front/connectors `node dist/migrate.js --command pre-deploy --execute` (post-deploy runs after the new code is live). core `init_db` (set both `CORE_DATABASE_URI` + `OAUTH_DATABASE_URI`; **assert non-empty** — `core/bin/init_db.rs:12` silently no-ops if missing).
- **DoD:** a deploy runs migrations first and blocks the service deploy on migration failure.

## TICKET-D5 · Cloud Map inter-service DNS + LiteLLM ECS service  [SEQ: D2]
**Scope:** Cloud Map entries for core-api/oauth/connectors. LiteLLM as ECS service → Bedrock cross-region. `LITELLM_BASE_URL` → LiteLLM private DNS. `PREFERRED_LLM_HOST=litellm`.
- **DoD:** front-api reaches core-api by name; `[MODELS_DEBUG]` shows model count > 0.

## TICKET-D6 · Region config: single-region ap-southeast-2  [CODE] [SEQ: none]  [P]  ⚠ needs code change
**Scope:** `front/lib/api/regions/config.ts:5-8,29-31` hardcodes `europe-west1`/`us-central1`; `isMainRegion()` keys on `us-central1`. Add ap-southeast-2 alias + timezone; update `RegionType` union (`front/types/region.ts`). Decision: single-region for v1 (no region split).
- **DoD:** `tsgo` clean; app boots with `REGION=ap-southeast-2`; `isMainRegion()` true.

## TICKET-D7 · CloudWatch alarms + Secrets Manager population  [SEQ: D2]  [P]
**Scope:** log groups per service; metric alarms (healthz, 5xx, DB conns, Redis evictions, ES cluster health) → SNS → PagerDuty/Slack. Populate ~100 env keys into Secrets Manager (~5 secrets × ~20 keys; many current `.env` keys are build-args, not runtime).
- **DoD:** alarms fire to a test channel; all task defs resolve secrets at boot.

**🎯 Milestone (after D1–D7): clients can use chat, agents, connectors, tables — no sandbox yet.**

---

# Phase E — Sandbox Subsystem (WS-5)  · riskiest, needs security review

> **Verify first (E0):** whether Mountpoint-for-S3 survives E2B's `betaPause` snapshot restore. If not, the FUSE choice (goofys) or the durability model changes.

## TICKET-E0 · Verify Mountpoint survives `betaPause` (PREMISE GATE)  [OPS/RESEARCH] [SEQ: WS-3 done]
**Scope:** build a throwaway bedrock image with Mountpoint; run a sandbox; pause/wake; confirm the mount is still usable. If it fails, evaluate goofys or a credential_process-refresh-on-wake model.
- **DoD:** written verdict (Mountpoint-OK / need-alternative) with reproduction steps.

## TICKET-E1 · AWS STS credential model for sandbox mounts  [CODE] [SEQ: E0]
**Scope:** new `front/lib/api/sandbox/s3/token.ts` — mint short-lived STS sessions with an inline session policy enforcing `s3:prefix`-scoped access per mount (analog of GCP CAB). One role session per mount (blast-radius isolation). Replaces `front/lib/api/sandbox/gcs/token.ts:71,177` + custom role `sandbox_storage_mount`.
- **DoD:** `tsgo` clean; unit test mints a scoped session against LocalStack or real STS.

## TICKET-E2 · `S3SandboxMountAdapter` + `s3fuse` capability  [CODE] [SEQ: E1]
**Scope:** new `front/lib/api/file_system/sandbox/s3_sandbox_mount_adapter.ts` implementing `SandboxMountAdapter` (`sandbox_mount_adapter.ts:11`, 2 methods: `setup`, `refreshCredential`). New `SandboxCapability = "s3fuse"` at `front/lib/api/sandbox/image/types.ts:159`; register on prod image (`image/registry.ts:803`). `S3FileSystemBackend.createSandboxAdapter` produces it.
- **DoD:** `tsgo` clean; capability gating works; adapter structurally complete (live test in E4).

## TICKET-E3 · In-sandbox broker scripts (`dust-s3-*`) + nftables  [CODE] [SEQ: E2]
**Scope:** rewrite the 3 in-image scripts (`front/lib/api/sandbox/image/token/dust-gcs-*` → `dust-s3-*`) for Mountpoint's `credential_process` model (rotating STS session from an atomically-replaced file, written by `refreshCredential` via `sandbox.execRoot`). Keep the nftables UID-1003 firewall concept (new port/protocol).
- **Security model (CODING_RULES SEC3/SEC4 — root-exec controls, mandatory):**
  - Helpers live at an absolute trusted path **`/opt/bin/dust-s3-*`**, owned `root:root`, mode `0755` (no group/other write). Every parent directory up to `/opt/bin` is `root:root` and not writable by the workload user.
  - The credential file consumed by `credential_process` lives in a **root-only directory** (`0700 root:root`) and is replaced **atomically** (write temp + `rename`); the workload user cannot read or write it.
  - The broker is invoked **only** through `sandbox.execRoot(..., rootCommand.exec("/opt/bin/dust-s3-<name>", args))` — never a bare/PATH-resolved command.
- **DoD:** scripts present at `/opt/bin/dust-s3-*` with the ownership/mode above; ownership & mode asserted after image build **and** after sandbox wake; workload-user tamper tests proving that overwriting each helper, the credential file, and the trusted parent directory **fails**; static review against the GCS originals for parity of isolation guarantees.

## TICKET-E4 · Rebuild `dust-sbx-bedrock` image (Mountpoint + ECR)  [OPS] [SEQ: E3]
**Scope:** in the separate sandbox-image repo: replace `gcsfuse` apt with Mountpoint-for-S3; bake `dust-s3-*` scripts; push to ECR. Switch the sandbox image registry: the template lives at **`front/lib/api/sandbox/providers/e2b_template.ts`** (not `image/…`); the only registry factory today is `createGCPRegistryFactory`/`fromGCPRegistry` (~line 46), so an **AWS/ECR registry factory must be added** (there is no `fromAWSRegistry`/`fromECRRegistry` yet) and referenced from the template. New E2B template version.
- **DoD:** sandbox cold-start works; wake (post-`betaPause`) mount survives; `refreshCredential` re-mints; subsequent read works.

## TICKET-E5 · Pod-state durability → litestream native S3  [CODE] [SEQ: E4]  ⚠ deepest coupling
**Scope:** switch litestream to a native S3 replica (`front/lib/api/sandbox/image/litestream/litestream.yml` — point the replica at `s3://...`). Restore pod state via **native Litestream S3 restore**, invoked through the existing privileged path: absolute `/opt/bin/litestream` called only via `sandbox.execRoot(..., rootCommand.exec("/opt/bin/litestream", ["restore", "-o", tmpFile, "s3://..."]))`, preserving the current temporary-file → atomic-move → error/integrity-check flow in `db.ts`. Do **not** shell out to a bare `aws s3 cp` — runtime sandbox root commands must not resolve executables through `PATH`, and the rewrite is unnecessary (the current code already invokes absolute `/opt/bin/litestream` via `rootCommand`; Litestream accepts `s3://` replica URLs directly).
- **`deletePodStatePrefix` is NOT rewritten.** `db.ts:708` already calls the provider-neutral `deleteByPrefix()`, which selects S3 automatically when `STORAGE_BACKEND=s3`; the proposed `→ S3 DeleteObjects` rewrite is dropped.
- **DoD:** create a pod session, force cold restart, SQLite restored from S3 via `/opt/bin/litestream`; the temp-file/atomic-move/integrity path is unchanged and verified; `deletePodStatePrefix` still compiles and clears S3 keys through the neutral backend. Test exhaustively — this is load-bearing for pod sessions.

## TICKET-E6 · Egress-proxy policy store GCS → S3 + new egress IPs  [CODE+IaC] [SEQ: E2]  [P]
**Scope:** port `egress-proxy/src/gcs.rs` → `s3.rs` (`aws-sdk-s3`); `gcp_auth` crate → AWS default creds chain. Regional egress hostnames `eu/us.sandbox-egress.dust.tt` with hardcoded GCP IPs (`front/lib/api/sandbox/image/types.ts:126-127`) → AWS-hosted egress + new IPs. Update `PROXY_ONLY_NETWORK_POLICY` allowlist + `front/lib/api/regions/config.ts`.
- **DoD:** `cargo check` + `tsgo` clean; sandbox egress respects allow/deny policy from S3.

## TICKET-E7 · Egress-proxy runtime deployment (EC2/ASG + Elastic IPs)  [IaC+OPS] [SEQ: E6]  ⚠ blocks F5
> **Why:** B3/B4 build the egress-proxy image and E6 ports its policy store to S3, but nothing **deploys** it — D2's six task definitions exclude it, and the current design relies on two customer-whitelisted static egress IPs per region (`eu/us.sandbox-egress.dust.tt`). Decision: run it on **EC2/ASG with Elastic IPs** for dedicated, stable, whitelisted egress IPs (parity with today's model). (Alternatives rejected: ECS+Fargate behind NAT Gateway — shared, non-dedicated IPs; externally managed — leaves an orphaned image in B3/B4.)
**Scope:** ASG of egress-proxy instances with an **Elastic IP per instance/region** for stable whitelisted egress; DNS for `eu/us.sandbox-egress.dust.tt` → the EIPs; security group (inbound from the VPC only, outbound per policy); health check on **`/healthz`** (not `GET /`); scaling + rollout policy; owner + runbook. D2's networking must allow sandbox → egress-proxy.
- **DoD:** sandbox egress traverses the proxy and exits via the documented static EIP(s); `/healthz` drives the ASG health check; a policy update is picked up without dropping connections; smoke test confirms egress allow/deny is enforced and the source IP matches the whitelisted EIP.

---

# Phase F — Hardening + Cutover (WS-6, WS-7)

## TICKET-F1 · WAF + GuardDuty + Security Hub + CloudTrail  [IaC] [SEQ: D1]  [P]
**Scope:** `aws_wafv2_web_acl` on ALB (OWASP managed rules + rate-based); `aws_guardduty_detector`; Security Hub; CloudTrail org trail (from B1).
- **DoD:** WAF blocks a test SQLi; GuardDuty detector active.

## TICKET-F2 · CodeDeploy blue/green + CI/CD pipeline  [IaC+CODE] [SEQ: D2, B4]  [P]
**Scope:** push → build to ECR → CodeDeploy blue/green to ECS; migration task as pre-deploy gate; auto-rollback on alarm.
- **DoD:** a bad task def auto-rolls back; a clean push deploys with zero downtime.

## TICKET-F3 · Datadog APM + backups + cost alarms + tagging  [IaC] [SEQ: D2]  [P]
**Scope:** Datadog **APM** for Node + Rust (dd-trace already in images); RDS 30d PITR; Qdrant EBS snapshots; S3 versioning + CRR; cost alarms; tagging policy (`Environment`/`Service`/`Owner`).
- **DoD:** APM traces appear in Datadog; backups verified restorable.

## TICKET-F4 · Runbooks per failure mode  [DOC] [SEQ: none]  [P]
**Scope:** write runbooks for: DB failover, ES recovery, Qdrant failover, Bedrock outage → native fallback, sandbox mount failure, secret rotation.
- **DoD:** runbooks in `Production Grade/runbooks/`; each has detection + mitigation + verification.

## TICKET-F5 · DNS cutover (Route53) + smoke + load + 48h soak  [OPS] [SEQ: all of D, E, F1–F3]
**Scope:** lower DNS TTL pre-cutover; Route53 → ALB; raise post. Smoke: WorkOS auth, conversation create, model list (`[MODELS_DEBUG]` count > 0), streaming Claude via Bedrock, a connector (Google Drive), sandbox code-exec. k6 load test. **48h soak with GCP stack warm** for rollback.
- **DoD:** GO/NO-GO checklist signed; 48h clean of Sev-1/Sev-2; GCP decommission plan ready.

## TICKET-F6 · SPA deploy confirmation (independent)  [OPS] [SEQ: none]  [P]
**Scope:** `front-spa/` deploys to Cloudflare Workers (`wrangler-app.toml`, `deploy-spa-production.yaml`) — fully independent of AWS. Confirm `DUST_API_URL` points at the new ALB; deploy via `cloudflare/wrangler-action@v4.0.0`.
- **DoD:** SPA live; reaches the AWS ALB; no AWS coupling introduced.

---

# Suggested subagent assignment order

> "may prepare code in parallel" ≠ "may merge/apply". The waves group work that
> can be **prepared** together; merge/apply still follows the dependency graph
> and the critical path. The two premise gates (B2, E0) run early — a FAIL
> reopens a decision and reorders everything below it. (This graph matches the
> workflow doc §6 and epic #1 — there is one dependency graph, not several.)

**Wave 1 (now, all parallel, no deps):** A1, A6, A5, B1, B5, A9, D3, D6, F4, F6.
**Wave 2 (after A1):** A2, A4.
**Wave 3 (after A2/A4/A6):** A3, then A7a–d (parallel), then A8. **← Phase A gate.**
**Wave 4 (after B1):** **B2 premise gate FIRST** (it blocks Phase C/D on FAIL — do not start C/D until B2 verdicts), then B3, then C1–C6 (parallel), then D1. **D0** (connectors storage port — needs Phase A, not B1) runs in parallel once Phase A is done.
**Wave 5 (after B3 + C*):** **B4 (build → ECR) before D2** (D2's task defs need the images), then D2, then D4/D5/D7, then F1/F2/F3. **C7** (public-S3 CloudFront; after C6) blocks the D milestone.
**Wave 6 (after WS-3 done):** E0 (premise gate) → E1 → E2 → E3 → E4 → E5; E6 parallel with E2. **E7** (egress-proxy deployment; after E6) blocks F5.
**Wave 7:** F5 (cutover) — last.

**Critical path (cutover):** B2 → C1 → C5 → D2 → D4 → (D milestone: chat live) → E0 → E1 → E4 → E5 → F5. Phase A (A1 → A2 → A3 → A8) is the WS-3 prerequisite that gates the E-chain.
**Two premise gates that can change everything:** B2 (Bedrock availability) and E0 (Mountpoint + betaPause). Run both early.
