# UA-T6 group B — sandbox / pod-state / egress + DFS excision (ticket #449)

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`.
Resumed after the previous pass was OOM-killed; its uncommitted edits were
verified, one over-deletion repaired, and the remaining placeholder set
finished. Reading-based verification only (`git show` / `diff` / `grep`,
brace/paren balance); no tsgo, vitest, cargo, or npm was run. Nothing
committed or pushed.

Reference points: base `64ceec08`, theirs `a23e5bef54` (UA-T3 rebrand of
upstream @ 851fba0b73), ours = worktree. The lost `/tmp/t6-files.txt` was
regenerated as the base→theirs delta filtered to the packet's path patterns
(saved to `/home/dust/t6b-code-set.txt`, 209 code files); the decision set
was the 41 of those that still differ from theirs after the merge + the
killed pass.

## 1. DFS excision — inventory and reference check

Staged deletions verified (134 paths): the `dfs/` Rust tree (fuse, mount,
protocol, server + CONTRACTS + design docs), `.github/workflows/build-and-test-dfs.yml`,
`dev/scripts/ensure-fdb.sh`, `tools/install-fdb-client.sh`. Excision hunks
verified clean in: `dockerfiles/front.Dockerfile` (zero dfs COPY lines; the
only addition is T6A's frames-assets COPY), `docker-compose.yml` (fdb +
fdb_init services gone), `tools/mprocs.yaml` (dfs-api proc gone),
`tools/dev.sh` + `tools/start-mprocs.sh` (fdb-client checks gone),
`dev/scripts/env.sh` (DFS_* exports + `ensure_dfs_master_key` gone, both
sites), `dev/scripts/infra.sh` (ensure-fdb call gone),
`dev/scripts/init-data-dirs.sh` (`ensure_fdb` gone), `dev/Dockerfile`
(FoundationDB install block gone). `DfsTenantResource` / `DfsUserFolderResource`
/ Authenticator dfs session wiring (upstream #35094): zero references in
ours AND in a23e5bef54's `workos_authenticator.ts` — never entered this
snapshot.

Repairs this session:
- `dev/README.md` — the killed pass over-deleted the "Infra models", "Base
  image", and "Cursor Cloud snapshots" sections (unrelated to DFS); restored
  verbatim from HEAD. Kept: ensure-fdb row removal, apps.sh row de-mention,
  DFS secrets bullet removal, `infra.sh` row de-mentions FoundationDB.
- `front/lib/api/actions/servers/interactive_content/tools/index.ts` — one
  stale comment said "pod DFS"; reworded to "the pod filesystem".

Reference check (`git grep -I '\b[Dd][Ff][Ss]\b'` excluding docs/change-reports/.scratch/x):
remaining hits are ONLY (a) the two migrations
`front/migrations/pre-deploy/20260712100000_create_dfs_tenants.sql` +
`20261013213801_add_dfs_object_ids.sql` (KEEP — T9 skips applying them; never
touch front/migrations), (b) legitimate depth-first-search identifiers
(`core/src/data_sources/splitter.rs` `fn dfs`, confluence workflow comments),
(c) x/ experiments (x/henry/dfs-bench — allowed). The naive case-insensitive
`grep -il dfs` also hits "PDFs"/"adfskj.com" substring noise — not real
references. `grep -il 'foundationdb|\bfdb\b'`: zero outside the deleted set.

Untracked `front/types/dfs.ts`: zero importers — DELETED.

## 2. Untracked-resurrection dispositions (T6A/T6C hand-off closed)

| File | Decision |
| --- | --- |
| `front/lib/utils/statsd.ts` | DELETED — after the strip below, zero importers (hot-shots is not in package.json; the module could never compile). |
| `front/logger/tracer.ts` | DELETED — sole importer was instrumentation.ts. |
| `front/lib/api/sandbox/instrumentation.ts` | DELETED — zero importers (T6A had unwrapped gcs_sandbox_mount_adapter's 3 call sites; e2b.ts/provider.ts unwrapped by the killed pass). |
| `front/lib/api/sandbox/pod_mounts.ts` | KEPT (untracked, must be committed with this packet) — content verified coherent: pod_sandbox_functions + pod_state mounts; all imports resolve (`POD_STATE_REPLICA_MOUNT_POINT` db.ts:91, `SandboxOnlyMountKind` types/file_system.ts:70, `getPodSandboxFunctionsMountPoint` types/mount_path.ts:200); 3 tracked importers (lifecycle.ts, pod_sandbox_adapter.ts, s3 backend test). |
| `front/lib/resources/sandbox_resource.test.ts` | Statsd strip per dd-391: `vi.mock("@app/lib/utils/statsd")` + `mockIncrement`/`mockDistribution` hoisted members removed; the metric-only describe "sandbox.lifecycle.running_delta counter" (5 tests) deleted; "skips duration recording..." repurposed to a behavioral "updates status even when statusChangedAt is null"; same-status + kill-requested tests kept with metric assertions dropped. All imports still used; braces/parens balanced. |

## 3. egress-proxy crate (the S3/NLB fork vs upstream's GCS proxy)

| File | Decision |
| --- | --- |
| `src/config.rs` | OURS ENTIRELY — the fork's `TlsConfig::{Standalone,NlbTerminated}` + `aws_region`/`s3_endpoint` vs their `policy_base_url=storage.googleapis.com`. Their only takeable delta (the "Uday sandbox egress proxy" about string) was already ours. |
| `src/connection.rs` | OURS + upstream semantics already in — the merge had taken theirs' pod hunks (podId claims guard, `evaluate(w_id, owner_id, pod_id, domain)`); remaining delta is purely our S3PolicyProvider + generic-stream (NLB) architecture. Verified byte-level. |
| `src/policy.rs` | Killed-pass fix KEPT (triplicated test assertion varied across `uday`/`eu.uday`/`app.eu.uday` — better than theirs' single variation). Theirs' comment "deserialized from GCS" REJECTED — ours' "object storage" is the neutral truth for S3. |
| `src/health.rs` | **Coherence fix this session**: the merge had taken upstream's single-key eviction (`w2:` only), but OUR s3.rs still reads the legacy `workspaces/{wId}.json` layout (EGRESS_RELAYOUT window) — restored our dual eviction `["w2:{w}", "w:{w}"]` with a comment explaining why (upstream's simplification assumed their gcs.rs dropped the fallback; check upstream's own stale test name "evicts_both_layouts" for the same confusion). |
| `src/s3.rs` | **Real merge bug fixed**: `evaluate` still had the old 4-arg shape with `sb_id: &str` while connection.rs now passes `pod_id: Option<&str>` — a compile break. Ported upstream's exact semantics: workspace → owner → POD legs, the pod layer reading `w/{wId}/sandboxes/{podId}.json` (same scheme as owner; pods are spaces). Dead `get_sandbox_policy` (`sandboxes/{sb_id}.json`, now unread) deleted, matching theirs' gcs.rs. The health.rs sbId-only invalidate arm stays (documented no-op for older front builds). |
| `src/gcs.rs` | ABSENT by design — our S3 provider is the counterpart; read theirs only to port pod semantics. |
| `tests/integration.rs` | Reworked to the pod semantics on our S3/NLB harness: `TestClaims`/`FullClaims` + `podId`; `MockPolicies.sandbox` → `.pod` seeded at `w/{W}/sandboxes/{POD}.json`; ported theirs' 4 new tests (pod allows, pod ignored w/o claim, podId-without-ownerId rejected, other-owner isolation) + `token_without_workspace_id_is_denied`; legacy-leg tests deleted (sandbox-allows-when-no-workspace, legacy-union, owner-failure-falls-back); failure-injection reworked (`owner_s3_failure_denies_connection`, `pod_s3_failure_denies_connection`, `workspace_s3_failure_falls_through_to_pod_policy`); helper renamed `start_proxy_with_workspace_policy` seeding the legacy workspace layout; `make_token` now carries wId (theirs' shape); `make_token_without_workspace_id` added. 70 test fns, braces balanced. |

## 4. Sandbox core

| File | Decision |
| --- | --- |
| `front/lib/api/sandbox/lifecycle.ts` | **Rewritten this session** to theirs' structure on our stack: `deriveConfig(scope)` — everything scope-dependent derived from the scope ensureActive resolved INSIDE the lifecycle lock (conversation-move race fix); `egressPolicyPodId` plumbed (conversations inside a Pod keep their OWN owner file for on-the-fly approvals and inherit the Pod's policy read-only — the pre-existing `egressPolicyOwnerId: spaceId ?? sId` was the old model the proxy no longer matches); in-flight ready dedup map; `EnsureSandboxReadyWithScopeResult`; `prewarmConversationSandbox` (a skill_management test mocks it); frame helper takes full `FileResource` + `SandboxActivationMode`. Kept ours: the E-series state arms (`setupPodStateOnColdStart`/`ensurePodStateOnWake` keyed `podId: runtimeOwner.frameId`, capability-gated), `ensurePodSandboxReady` (pods ride the merged "frame" owner kind; zero current importers — kept as the fork's pod surface), and NO tracer/startTelemetry/recordSandboxStartupTotal (stripped per dd-391). |
| `front/lib/api/sandbox/lifecycle.test.ts` | Updated to the new contract: `scope: {spaceId}` added to all conversation-adapter mock returns (12 sites); the pod-scoping test rewritten to theirs' assertions (`egressPolicyOwnerId: conversation.sId` + `egressPolicyPodId: "space-id"` + `{...conversation, spaceId: "space-id"}` fs arg); image-lookup log message expectation updated. Non-pod expectations unchanged (vitest ignores `podId: undefined`). |
| `db.ts` | Killed-pass edits verified: `restartLitestreamDaemon` extraction (theirs' rationale: the directory watcher never forgets a deleted database — only a restart makes the daemon let go of a replica prefix about to be wiped) with timeout knob; mount_path import moved to `@app/types` (T6A shim direction); one provenance comment de-dusted. Signatures match my lifecycle calls (`{image, podId}`). The `ensureSandboxStateHealthOnSleep` alias kept (frame adapter compiles against it). |
| `providers/e2b.ts` | THEIRS minus every `traceSandboxOperation`/`traceSandboxStartupPhase` wrapper (dd-391 unwrap) + our tier-capped `SANDBOX_LIFETIME_MS = config.getE2BSandboxLifetimeMs()` (the 2026-10-01 free-tier live fix; theirs hard-codes 24h). Verified hunk-by-hunk. |
| `providers/e2b_template.ts` + test | OURS = theirs + `createAWSRegistryFactory` (E4 ECR pull user; tests cover it). |
| `providers/e2b.test.ts`, `egress.test.ts` | Killed-pass edits verified: tracer mocks/spans stripped; egress.test adds our F5 error-contract test (mint-throw resolves Err). |
| `s3/token.ts` | Killed-pass edit = session-name kind union widened for the new mount kinds (frames/user/conversation_metadata). E1 module otherwise untouched. |
| `image/registry.ts` + test, `types.ts`, `egress-nftables.sh`, `profile.ts`, `pod_package*` | OURS — the E-series image lineage is pinned (bedrock 1.12.0 / uday-base 0.8.61 / dsbx 0.1.38 / @uday/pod 0.1.0; single-uid PROXIED_UID=1003 nft script; S3 + AWS-NLB allowlist entries with the GCP entries kept additive). types.ts carries an explicit FORK SCOPE note: adopting theirs' dual-uid + systemd-resolved layout rides the NEXT image bump (flipping it now would fail every live sandbox healthcheck). Their newer version pins (base 0.8.124, dsbx 0.1.68, @uday/pod 0.7.0) point at images our ECR never built. |
| `image/litestream/litestream.service` | OURS — E5: AWS_CONFIG_FILE/AWS_PROFILE staged-profile selection, /pod-state paths, AF_INET added for the native s3 driver. Coherent with db.ts. |
| `provider.ts` | THEIRS minus the `traceSandboxOperation` APM helper block. |
| `db.test.ts` | == theirs, verified compatible: ours' db.ts kept the same helper export names. |
| `sandbox_mount_adapter.ts`, `gcs_sandbox_mount_adapter.ts` | T6A's resolutions stand (verified untouched by this pass). |

## 5. Resources + remaining files

`sandbox_resource.ts` = theirs minus instrumentation/`recordRunningDelta` (local
`SandboxLifecycleType` alias kept for the pre-sleep types); ours' lifecycle-lock
TTL lease kept. `pod_sandbox_adapter.ts` = fork module (theirs has no
counterpart), imports verified against current sandbox_resource types.
`conversation_sandbox_adapter.ts` / `frame_sandbox_adapter.ts` == theirs (scope
machinery present). `skill/code_defined/global/sandbox.ts` == theirs.
`assistant/generation.ts` = theirs + our E4 wake-honesty prompt line.
`data_sources.ts` = theirs minus tracer + neutral bucket handle.
`dsbx_db.ts`, `sandbox_reaper/activities.test.ts` (GCS-arm pins),
`sandbox_image_build.ts` (AWS registry factory wiring; both image exports
verified), `core/src/databases/csv.rs` (neutral `file_storage` seam,
`BucketCSVContent`), `core/src/data_sources/file_storage_document.rs`,
`connectors microsoft temporal *` (T6A's fixes verified still intact;
`file.ts` has zero orphan refs) — all coherent, no action.

## 6. The two perf ports

- **#33216 (credential refresh overlapped with wake egress check) — PORTED.**
  The killed pass had the shape; this session finished it inside the
  rewritten lifecycle: the wake/warm branch runs `ensureSandboxEgressOnExec`
  (a full forwarder restart) in `Promise.all` with `refreshSandboxMount`,
  egress errors first, refresh errors second. Safety argument adapted to
  BOTH arms: the egress nftables rules are scoped to the non-root exec UIDs
  (1002/1003), and both mount daemons (gcsfuse AND mount-s3) run as root, so
  the restart can never starve the refresh — no serial ordering needed. The
  creation branch's prep/mount overlap was already theirs.
- **#34809 (litestream replica mount-metadata caching, fast restores) —
  PRESENT on the GCS arm, N/A on the S3 arm by architecture.** The win IS
  `SANDBOX_STATE_REPLICA_METADATA_CACHE_TTL_SECONDS = 60`
  (`--metadata-cache-ttl-secs=60`, list/negative caches disabled) in
  gcs_sandbox_mount_adapter.ts — already tracked in our tree via T6A taking
  theirs' adapter, with the same comment lineage (restore lstats every LTX
  file after the initial listing). On OUR S3 arm there is no replica FUSE
  mount to cache: E5 (#25) routes pod-state replication through litestream's
  NATIVE s3 driver and restore runs `litestream restore -o <tmp> s3://...`
  host-side (db.ts `buildPodStateS3RestoreCommand`) — no per-file FUSE stat
  path exists, so the gcsfuse knob has no mount-s3 counterpart to tune.
  Workload mounts already run mount-s3's default 1s metadata TTL, matching
  upstream's workload cache posture. Deliberately NOT adding speculative
  `--metadata-ttl` flags to workload mounts (untested perf guess on the
  live image).

## 7. UNRESOLVED / hand-offs

1. **Sequelize POOL_MAX 25-vs-10 (from T6A, opinion requested).** Keep 25.
   Upstream's 10 assumes PgBouncer containment (their SaaS posture); our
   deployment has no PgBouncer and never ran the 40-connection web-serving
   tier the stub replaced. Front-api + front-workers each hold one pool; 25
   × 2 containers = 50 potential connections against an RDS with default
   max_connections — still half of upstream's pre-flatten worst case, and
   our measured concurrency (single-workspace, agent-loop bursts) has never
   pressed it. Flattening to 10 buys nothing here and risks pool-starvation
   latency under the agent loop's burst fan-out. Revisit only with
   PgBouncer or a multi-AZ RDS.
2. **Image-lineage convergence** — registry.ts/types.ts/nftables keep the
   E-series pins (1.12.0/0.8.61, single-uid egress, GCP entries additive).
   Adopting theirs' dual-uid + systemd-resolved + newer tooling requires a
   coordinated image build + roll (sandbox-image-ack protocol) — operator +
   sandbox-image group, not a merge decision.
3. **egress-proxy policy layout migration** — s3.rs keeps the legacy
   `w:` workspace fallback + health.rs dual eviction (EGRESS_RELAYOUT
   TODOs, 2026-08-15). When the backfill completes, drop the fallback, the
   `w:` eviction key, and rename the now-half-stale
   `invalidate_policy_workspace_evicts_both_layouts` test in one change.
4. **`ensurePodSandboxReady` has zero importers** in the merged tree (upstream
   flows route pods through frame helpers); kept as the fork's documented pod
   surface — if the operator confirms pods are frame-only now, a follow-up
   can delete it + its tests.
5. **No compile/test evidence** — per the OOM constraint everything above is
   byte/grep-verified only. Highest-risk artifacts for the first CI run:
   egress-proxy `tests/integration.rs` (reworked), `lifecycle.ts`+its test
   (rewritten), and the pod-semantics e2b/egress test edits.
