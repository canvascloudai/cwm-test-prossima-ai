# AWS Cutover — Plan & Architecture Changelog

This file tracks how the AWS-cutover plan and architecture evolve over time.
Each version is a snapshot of the planning artifacts at a point in time, so the
architectural reasoning and decisions are auditable as the work progresses.

The **current** plan is always the highest-version entry below. Older versions
are kept for history (they show *why* later decisions changed).

---

## V2 — 2026-08-06 · Grilled + Phase A landed

**The audited plan.** Built by stress-testing V1 (a full grilling pass that
verified every citation against the live code) and folding in the corrections.
Phase A (storage abstraction) was implemented in the same pass.

### Artifacts (this version)
- `PRODUCTION-DEPLOYMENT-PLAN.md` — the plan (supersedes V1's
  `AWS-Production-Migration-Plan.md` for facts; V1 is kept for history).
- `TICKETS.md` — per-ticket detail, one subagent-assignable ticket per item.
- `WORKFLOW.md` — branch naming, issue→PR→close loop, premise-gate handling.
- `Production-Ready-AWS-Plan.md` — earlier variant, folded into the above.

### Architectural decisions locked in (V2)
- **Cloud:** AWS ap-southeast-2. GCP kept warm during cutover, then decommissioned.
- **Storage abstraction (WS-3, Phase A):** shallow polymorphic-handle design.
  `StorageBackend` interface + `GCSStorageBackend` (renamed from `FileStorage`)
  + `S3StorageBackend`. The handle exposes the full 9-method surface so the
  ~42 `.file()` callers compile unchanged against either backend. `copyFile`
  KEEPS `destinationStorage` (1 caller does a real cross-bucket copy — verified).
- **Sandbox (WS-5):** Mountpoint-for-S3 pending the E0 premise gate (zero repo
  evidence it survives `betaPause`; only gcsfuse survival is empirically known).
- **Temporal:** self-host on ECS, with a `TEMPORAL_ADDRESS` code change because
  the address is hardcoded as `${TEMPORAL_NAMESPACE}.tmprl.cloud:7233` in two
  places (`front/lib/temporal.ts:79`, `connectors/src/lib/temporal.ts:74`).

### Grilling corrections folded in (vs. V1)
- "~22 `.file()` callers" → **~42** (V1 undercounted by ~2×).
- "`copyFile` all 12 callers same-bucket" → **WRONG**: 1 caller
  (`front/lib/utils/files.ts:16`) does a cross-bucket copy. `destinationStorage`
  is kept.
- The §A1/TICKET-A1 contradiction on `file()` → resolved in favor of the
  polymorphic handle.
- egress-proxy health endpoint is `/healthz`, not `/` (verified
  `egress-proxy/src/health.rs:38`).
- `init_db.rs:12` silently no-ops on missing env (`print!`, no newline, exit 0).
- `e2b_template.ts` path is `providers/`, not `image/`; SDK method is
  `fromAWSRegistry`, not `fromECRRegistry`.
- SPA workflow is at repo-root `.github/workflows/`; `DUST_API_URL` is a literal
  in `wrangler-app.toml:11`.

### Phase A status (V2)
**DONE.** `tsgo --noEmit` clean across front / front-api / connectors. All 4
bypass sites free of runtime `@google-cloud/storage` imports. S3 live
round-trip deferred to operator (needs a real bucket). See the `AGENTS.md`
work-history entry "Storage abstraction — Phase A (WS-3) complete".

### Open premise gates (V2)
- **B2** — Bedrock model availability in ap-southeast-2 (can reopen the region).
- **E0** — Mountpoint survives E2B `betaPause` (can reopen the FUSE/durability design).

---

## V1 — 2026-08-04 · Initial GCP→AWS migration plan

**Artifact:** `AWS-Production-Migration-Plan.md` (kept for history; superseded
by V2 for facts).

The first cut: a full WS-0 → WS-7 breakdown of moving the platform from GCP to
AWS. Contained several citation inaccuracies and an undercount of the storage
work, which the V2 grilling corrected. Phase A was not yet designed in detail.
