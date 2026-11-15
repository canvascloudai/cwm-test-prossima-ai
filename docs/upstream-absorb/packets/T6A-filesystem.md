# UA-T6 group A — file system / storage backend (ticket #449)

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`.
Resumed after the previous pass was OOM-killed; its uncommitted edits were
verified, corrected where broken, and the remaining placeholder set finished.
Reading-based verification only (git show / diff / grep); no tsgo, vitest, or
npm was run (box just OOM'd). Nothing committed or pushed.

Reference points: base `64ceec08`, theirs `a23e5bef54` (UA-T3 rebrand of
upstream dust-tt/dust @ 851fba0b73), ours = worktree. Scope = paths matching
`file_system | files/ | file_resource | storage | file_storage` (the
regenerated equivalent of the lost `/tmp/t6-files.txt`; the ordered diff list
was rebuilt to `/home/dust/t6a-upstream-diff.txt` because /tmp is wiped
mid-session on this box).

Divergence direction honored throughout: **our provider-neutral StorageBackend
(S3 implementation, E-series litestream pod state, Mountpoint wake semantics)
survives; upstream's changes to shared code are taken; upstream's GCS-only
direction is not followed into the interface.**

## 1. Verification of the pre-existing partial edits (the killed pass)

The killed pass's edits were a coherent, high-quality merge except for four
regressions, all fixed in this session:

| File | Verdict |
| --- | --- |
| `front/lib/api/file_system/types.ts` (new) | KEPT — compat shim re-exporting `@app/types/file_system` (upstream moved the module; 4 tracked importers: pod_manager metadata, s3 backend + test, sandbox_adapter_selection.test). Direction correct. |
| `front/lib/api/files/mount_path.ts` (new) | KEPT — same pattern for `@app/types/mount_path` (2 tracked importers: sandbox/pod_state_s3, viz/publish_frame.test). |
| `front/lib/resources/storage/models/group_spaces.ts`, `labs_transcripts.ts`, `workspace_sandbox_env_var.ts` (new, = base) | KEPT — upstream DELETED all three; ours restores them because `auth.ts` / `space_resource.ts` still import group_spaces + workspace_sandbox_env_var. `labs_transcripts.ts` has ZERO importers in both trees (restored for model completeness; candidate for later deletion). |
| `connectors/src/connectors/microsoft/lib/delta_storage.ts` | KEPT + verified — ours entirely (upstream has no such module); the pass had ported upstream's batched incremental sync (`readDeltaBatchFromStorageStream`, `DeltaBatchFromGCS`) onto our neutral `@connectors/lib/file_storage` seam. Signatures match all call sites. |
| `connectors/src/connectors/microsoft/temporal/activities.ts` | FIXED — the pass had taken upstream's version but LOST the `delta_storage` import while keeping the call sites (compile break). Restored `import { deltaSyncFile, readDeltaBatchFromStorageStream, saveDeltaDataToStorage }`; verified argument shapes match. |
| `core/src/data_sources/file_storage_document.rs` | KEPT — upstream deltas (4x `duration`→`duration_ms`, `UDAY_DATA_SOURCES_BUCKET`) taken; residual vs upstream is entirely our neutral `file_storage` rust seam (object_exists pre-check, Option download, `url_scheme()` blob URLs). |
| `front/lib/resources/storage/index.ts` | REGENERATED — the pass had taken upstream wholesale, REINTRODUCING `@app/lib/utils/statsd` (pool gauges + acquisition distribution + acquireAttempts machinery) against T6C's completed purge, and dropping our post-Datadog pool stub. Rebuilt as HEAD's clean version (no observability, `getPoolMaxForService()→25` stub with our rationale) + upstream's only takeable non-observability delta (both `eslint-disable` comment removals). See UNRESOLVED-1 for upstream's POOL_MAX=10. |
| `front/lib/resources/file_resource.ts` | KEPT + FIXED — merge itself correct (neutral `StorageFile`, `copyFile`+`sourceGeneration`/`deleteVersion` portability, no `setDfsObjectId`/dfs, no `@google-cloud/storage` File, C7 avatar signed-URL fallback twins). But it had reintroduced `tracer.trace("file_resource.delete_core_artifacts", …)` from upstream — unwrapped to the plain body per T6C's pattern, import removed. |
| `front/lib/api/file_system/sandbox/gcs_sandbox_mount_adapter.ts` | KEPT + FIXED — upstream's version taken (uday-gcs token paths, `sandbox_state_replica` profile, stat-cache TTL); but it carried 3 `traceSandboxStartupPhase` wrapper calls to the deleted `@app/lib/api/sandbox/instrumentation` — all three unwrapped to direct calls, import removed. |
| `front/lib/api/file_system/uday_file_system.ts` | KEPT — upstream + our `selectSandboxAdapter` (S3 mount adapter selection, E1) + neutral bucket getter. |
| `front/lib/api/file_system/backends/gcs_file_system_backend.ts` | KEPT — upstream + neutral `StorageFile` reads + our `pod_sandbox_functions`/`pod_state` `SandboxOnlyMount` cases (mapping `pod_state` onto upstream's renamed `sandbox_state_replica` profile). |
| `front/lib/api/file_system/backends/s3_file_system_backend.ts` + test | KEPT — ours-only file (no upstream counterpart); the pass extended it with upstream's new mount kinds (frames×3, user, conversation_metadata), nullable `sandboxMountPoint` filtering, `mkdir` `{entry}` shape, new `move()` stub — interface-conformance verified against `file_system_backend.ts` (move declared; gcs backend implements). |
| `front/lib/file_storage/{backend,config,index,s3}.ts` | KEPT — verified in detail: config carries every upstream getter (neutral names) + `UDAY_*` env renames + optional `SERVICE_ACCOUNT` + tmp-workloads bucket + our 6 S3 getters; index (our GCS arm behind the neutral facade) took upstream's `listSubdirectoryNames`, `composeFiles` + `GCS_COMPOSE_MAX_SOURCES`, `getSignedUploadUrl` omitted (zero consumers in either tree), `IdempotencyStrategy.RetryAlways` deliberately NOT set with a NOTE (our lockfile pins @google-cloud/storage 7.19.0, verified in package-lock, which predates the option); `uploadFileToBucket` kept although upstream deleted it (dead but on our neutral interface — see UNRESOLVED-2). |
| `front/lib/api/files/revisions.ts`, `storage/models/files.ts`, `spaces.ts` | KEPT — neutral-handle revision reads; `dfsObjectId` model columns removed (the `add_dfs_object_ids` pre-deploy migration stays untouched; columns go dormant in the ORM). |
| relocation ×3 (`destination_region`, `source_region`, `transfer.ts`) | KEPT — upstream + neutral getters + our D0 gate (throw on `STORAGE_BACKEND=s3` at the StorageTransferService boundary) + lazy GCP SDK loading. |
| `front/tests/utils/mocks/file_storage.ts` | KEPT — our mock extended by the pass with `setObject` / `setFilesByPrefix` (projects GCS-style nested metadata → flat `StorageFile`) / `setOnDeleteByPrefix` / tmp-workloads + tables bucket factories; covers every method upstream's adopted tests use (`setFileContent`, `setFileExists`, `setFilesByPrefix`, `setObject`, `reset` — verified against the rebuilt route test). |
| `connectors/src/connectors/github/lib/code/gcs_repository.ts` | KEPT — upstream's tarball spool methods ported onto our neutral handle; callers exist in `tar_extraction.ts`; `UDAY_INTERNAL_*` renames + `getUdayTmpSyncBucketName` resolve. |
| `dockerfiles/front.Dockerfile.dockerignore` | KEPT — dfs includes removed (matches our dfs deletion). |

## 2. Files finished in this session

| File | Decision |
| --- | --- |
| `front/types/file_system.ts` | Already resolved at HEAD: upstream + our `SandboxOnlyMountKind` ("pod_sandbox_functions" \| "pod_state"). No action. |
| `front/types/mount_path.ts` | Already resolved: all upstream content present (`normalizePosixPath` relocated, not lost) + our tool-outputs path + the documented pod-state/sandbox-state DUAL CONTRACT block. No action. |
| `front/lib/resources/storage/models/workspace.ts` | Already upstream + our `stripeCustomerId` (whitelistable-makers + locale taken). No action. |
| `front/lib/resources/file_resource.test.ts` | OURS — destination-keyed copy-failure predicate is a refinement of upstream's call-order version; upstream-only lines are only that one test region. No action. |
| `front/lib/api/file_system/uday_file_system.test.ts` | Already upstream + neutral fixtures. No action. |
| `front-api/routes/w/[wId]/files/index.ts`, `files/[fileId]/index.ts` | Already upstream + our C7 async avatar serialization (`toJSONWithPublicUrl` / async `toJSONWithUploadUrl`). No action. |
| `front-api/routes/w/[wId]/files/index.test.ts` | MERGED — appended upstream's audio-intake describe (4 cases: 200 available / 400 workspace-disabled / 400 BYOK / non-audio 200), verified honest against our `upload.ts` (`file_type_not_supported` + `AUDIO_TRANSCRIPTION_UNAVAILABLE_MESSAGE`) and `WorkspaceFactory.byok` / `WorkspaceResource.updateMetadata`. |
| `front-api/routes/w/[wId]/files/[fileId]/index.test.ts` | REBUILT — upstream's 879-line file as base (Frames v2 UI-bundle/download tests, skill-attachment permission tests, project_context Pod-editor deletions, skill-history delete rejection, unattached-file isolation) + our three vi.mock blocks (data_sources, upsert; processing+prewarm came from upstream) + our five fork-only tests (3 upsert-to-data-source incl. invalid-CSV 400 + raw-sandbox-delimited skip, 2 C7 avatar publicUrl cases). Our stale builder-era permission tests DROPPED — the routes gate on `auth.isManager()` (both sides identical), so upstream's manager/author/skill-editor tests are the correct model. 1082 lines, braces/parens balanced, zero dust bytes. |
| `front-api/routes/.../project_files/index.test.ts`, `spaces/[spaceId]/files/index.test.ts` | Already resolved (upstream + flat StorageFile fixtures / neutral getter). No action. |
| `front/lib/api/actions/servers/files/metadata.ts` | OURS — upstream + our `coerceJsonStringArg` (deepseek JSON-string args) + PR #261 binary-guard tool description. No action. |
| `front/lib/api/actions/servers/files/tools/create.ts` (+ test) | OURS — upstream + the binary content-type rejection (`isReadableAsText`); test is a pure superset of upstream's (zero upstream-only lines). No action. |
| `front/lib/api/actions/servers/files/tools/{utils,delete,list,edit}.ts(+tests)` | Already upstream + neutral type/getter swaps. No action. |
| `front/lib/api/actions/servers/files/tools/extract_text.ts` + test | DELETED — upstream removed the tool; registration, action-name constant, and metadata were already gone at HEAD, leaving these unregistered orphans (completing that resolution). |
| `front/lib/api/files/gcs_mount/files.ts` | Already ours-adapted (flat `StorageFile` field reads). No action. |
| `front/lib/api/files/pdf_footer.ts` | OURS — the real Uday logo SVG (upstream's rebrand-superceded art kept their logo paths). No action. |
| `front/lib/api/files/processing/index.ts` | OURS — empty-extraction guard (#173), BYOK/metadata/credentials-based transcription gating. Upstream's central `workspace_policies` gate is already enforced at our intake layer (`attachments.ts`, `upload.ts` import `isAudioTranscriptionAvailable`), so processing's own checks are a redundant-but-harmless second layer plus our #181 no-key skip (see UNRESOLVED-3). |
| `front/lib/api/files/processing/images.ts` | OURS — direct sharp streaming; upstream's version depends on the `image_converter` module we deleted with dd-391/T6C. No action possible or needed. |
| `dockerfiles/front.Dockerfile` | ADDED upstream's `COPY --from=base-deps /app/front/lib/resources/skill/code_defined/global/frames/assets` (frame skill attachments read at definition load; without it the runtime image lacks them). Upstream's dfs COPY lines correctly absent. |
| dockerfiles `{connectors,sandbox-bedrock,oauth,egress-proxy,core}.Dockerfile` | Verified: rebrand deltas (prossima repo URLs, `/etc/uday`) already applied at HEAD; remaining upstream deltas are npm 11.11→11.19 / tini / lingui / build-script refactors — infra group's call, NOT taken here. |
| Zero-upstream-delta ours-only files (verified, no action) | `connectors/src/lib/file_storage{,.test}.ts`, `connectors/src/resources/storage/index.ts`, `connectors/vitest.storage.config.mjs`, `core/src/file_storage/{gcs,mod,s3}.rs`, `core/tests/file_storage_s3.rs`, `front/lib/file_storage/{backend.test,content_type*,s3,types}.ts`, `s3_file_system_backend.test.ts`, `s3_sandbox_mount_adapter{,.test}.ts`, `sandbox_adapter_selection.test.ts`, `prag/src/storage/*`, `front/vitest.storage.config.mjs`, storage models `{coupons,project_task}.ts`, `transfer.test.ts`, `processing/index.test.ts`, `gcs_mount/files.test.ts`, `files tools {list,edit,delete,metadata}.test.ts`. |
| Deleted-upstream, zero refs (T6C-adjacent confirmations) | `files/processing/image_converter/index.ts` absent — correct (T6C verified zero references). |

## 3. Convention compliance

- **No observability**: three reintroductions by the killed pass were stripped
  this session (storage/index.ts statsd facade + pool-metrics machinery;
  file_resource.ts tracer block; gcs_sandbox_mount_adapter.ts instrumentation
  wrappers). Final sweep: zero `statsd|tracer|traceSandboxStartupPhase`
  references across `front/lib/api/file_system/**`, `front/lib/file_storage/**`,
  `front/lib/api/files/**`, `front/lib/resources/file_resource.ts`,
  `front/lib/resources/storage/**`, `front/temporal/relocation/**`.
- **No dust bytes**: grep over every touched directory/file — zero matches.
- **Migrations untouched**: `add_dfs_object_ids.sql` and
  `drop_dead_spend_cap_credit_state_columns.sql` left exactly as merged.
- Structural sanity on every edited file: braces/parens balance zero.

## 4. UNRESOLVED / hand-offs

1. **Sequelize pool max (storage/index.ts)** — upstream flattened per-service
   sizing to `POOL_MAX = 10` with PgBouncer-containment rationale; ours runs
   the documented post-Datadog stub returning 25 (this deployment never ran
   the 40 web-serving tier). Our stack has no PgBouncer signal. Kept ours;
   operator call whether to adopt 10.
2. **`uploadFileToBucket` on the neutral interface** — upstream deleted it
   (no callers); ours still declares + implements it in backend.ts / index.ts
   / s3.ts / the mock with zero production callers. Dead-but-harmless; remove
   across the four files in a follow-up or keep for interface stability.
3. **Audio-transcription gating layering (processing/index.ts)** — ours keeps
   skip-and-store semantics in processing (self-hosted #181: no ElevenLabs key
   ⇒ store original) while intake refuses for policy reasons via
   `workspace_policies` (upstream's model). Coherent combined behavior; a
   future convergence could move the no-key check behind the policies module.
4. **CROSS-GROUP: `front/lib/resources/workspace_resource.ts` reads
   `workspace.programmaticCreditState`** (5 refs) but the model column is gone
   (upstream's `drop_dead_spend_cap_credit_state_columns` post-deploy
   migration is in our tree) — a live type error + potential runtime break in
   the billing/model-layer group's files, not mine. Our fork RUNS programmatic
   API credits (exhausted-keys evidence Oct-12), so dropping the column may
   itself be wrong for us: needs the billing owner + operator.
5. **CROSS-GROUP: `front/lib/resources/sandbox_resource.test.ts` still
   `vi.mock("@app/lib/utils/statsd")`** (T6B's file) — breaks once the
   untracked `front/lib/utils/statsd.ts` resurrection is removed.
6. **Untracked strays owned by concurrent sessions** (not mine to delete):
   `front/lib/utils/statsd.ts`, `front/logger/tracer.ts`,
   `front/lib/api/sandbox/instrumentation.ts` (T6C-documented resurrections;
   after this pass only the sandbox_resource.test mock needs statsd),
   `front/types/dfs.ts` (zero importers — pure orphan), and
   `front/lib/api/sandbox/pod_mounts.ts` (load-bearing FORK module imported by
   3 tracked files — lifecycle.ts, pod_sandbox_adapter.ts, s3 backend test —
   it must be committed with this packet's work or those files break).
7. **`@google-cloud/storage` SDK bump** — `IdempotencyStrategy.RetryAlways`
   deferred behind the lockfile bump (7.19.0 today); the NOTE in
   `front/lib/file_storage/index.ts` marks the exact insertion point.
8. **bm25 tool-search corpus** — `bm25_tool_search.test.ts` still expects
   `files.extract_text` to rank for "extract text from a pdf…" while the tool
   is now fully removed (registration was already gone at HEAD; this pass
   deleted the orphan files). Tool-search group must drop that case (or
   re-add the tool deliberately).
9. **dockerfiles npm 11.19 / tini / lingui / build-script deltas** — infra
   group's scope (only the frames-assets COPY was storage-relevant and is
   taken).
10. **`gcs_sandbox_mount_adapter` runs `sandbox_state_replica` mounts as the
    `uday-state` user** (upstream renamed from `dust-state`). Our deployed
    sandbox images must actually carry that user for the wake path — sandbox
    image group should verify before the next image roll.

## 5. Verification status (no compile/test runs, per constraints)

- Every decision above is byte-verified three-way (base / a23e5bef54 /
  worktree) with `git show` + `diff`; importer resolution via `git grep`
  (module paths, symbols, mock API coverage, factory/helper existence).
- Balance checks (braces/parens) on all edited files: zero deltas.
- NOT verified (impossible without tsgo/vitest on this box): full type
  inference across the rebuilt test file, the vitest suites, biome format.
  The two rebuilt test files are the highest-risk artifacts for a CI run.
