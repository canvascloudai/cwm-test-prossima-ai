# UA-T5 group B — LLM ENGINE/STREAMING resolution packet

Branch `ws-4/upstream-absorb`, ticket #448. Base `64ceec08`, theirs `a23e5bef54`
(rebrand-transformed upstream @ 851fba0b73), ours `f3f1439603`. All 15 assigned
files arrived as TAKE-OURS placeholders (byte-identical to `f3f1439603`).
Verified: every resolved file imports zero `dust` bytes and every `@app/...`
import path resolves in the merged tree (no node_modules here; checked by
reading importers/symbols, not by running TS).

## Stack invariants this group protected

- Models served via **Bedrock + LiteLLM proxy + z_ai/fireworks**; no direct
  OpenAI/Anthropic/Google credentials in prod.
- **DSML stream filter subsystem** (`model_constructors/stream/clients/dsml.ts`
  + endpoint wrappers) — untouched files, all 6 wrapped endpoints still
  registered (deepseek-chat x2, v3p2, bedrock glm-5/4.7/4.7-flash, z_ai
  glm-5.2 fireworks).
- **Overlay BYOK semantics (spec #394)**: BYOK workspaces keep the
  platform-managed floor (LiteLLM master key, Z.ai, ...); stored healthy keys
  override per provider.
- **Servable-model fixes**: non-fatal title generation; cron/schedule
  generation resolves via `getFastestWhitelistedModel` (GLM-4.7-Flash +
  Nova Lite leads live in `api/assistant/models.ts`, NOT this group's file).

## Per-file resolutions

### front/lib/api/llm/llm.ts
- **Upstream change adopted (whole file = theirs + subtractions):**
  `LLMRunLifecycle.start` before every provider attempt (durable run + pending
  usage row; token-usage events recorded through the lifecycle with
  cost-micro-usd, free-usage contribution for USAGE_TYPE_FREE);
  `getUsageType()` via metronome + programmatic-usage; error classification
  (`errorSource`, `flex_unavailable` warn path); TTFT/latency telemetry
  (`timeToFirstTokenMs`, `llmAttemptLogFields`, `serviceTierTags`);
  `recordLLMAttempt` model-health counters; `reasoningEffort` non-null with
  `getMinimumReasoningEffort` default + `getReasoningEffortInEffect`;
  `keyForUsageAttribution` for apiKeyId in traces; `host`/`isRetry` fields;
  batch path passes `usageType`/`useWorkspaceProvidedCredentials`/region
  instead of `inferenceRegion`; `buffer.error.content.type`/`errorSource`.
- **Ours kept:** the statsd removal. Stripped from theirs: `statsDMetrics`
  import + 5 increment sites, `emitTokenUsageMetrics` import + 2 sites
  (`usage_metrics.ts` does not exist on ours), the now-empty outcome switch +
  `assertNever` import, both `metricTags` consts. `recordLLMAttempt` and the
  `emitLLM*` telemetry calls kept (they live in already-merged files).
- **UNRESOLVED:** none here, but see cross-group notes — `keyForUsageAttribution`
  (auth.ts) and `RunResource.makeNewWithPendingUsage`/new `recordTokenUsage`
  signature (run_resource.ts) are sibling placeholders.

### front/lib/api/llm/index.ts
- **Upstream change adopted:** #33717 maker/lab whitelist rework —
  `getLabAndHostFilter` → `getLabFilter` (host can no longer grant an
  endpoint), `PROVIDER_ID_TO_LAB/HOST` → `MAKER_ID_TO_LAB` keyed on
  `WhitelistableModelMakerIdType`, BYOK workspace filter excludes
  agent-platform host + EAP models + custom models, `UDAY_BYOK` backstop in
  `withEapAnthropicKey` (inert under overlay), `CUSTOM_MODEL_IDS`,
  `FIREWORKS_MODEL_PREFIX` moved to `providers/fireworks/constants`.
- **Ours kept:** (1) region filter — `udayRegion !== "europe-west1"` gate (the
  AWS single-region deployment is unrestricted; only EU restricts) instead of
  theirs' `=== "us-central1"`; (2) overlay semantics in
  `getWhitelistedMakerIds` — no BYOK∩BYOK_MODEL_PROVIDER_IDS intersection
  (whitelisting already encodes configured-or-platform-managed).
- **Fork adaptation:** `MAKER_ID_TO_LAB` extended to cover the merged maker
  vocabulary (19 keys): theirs' 14 + `z_ai: "z_ai"` (ours' direct Z.ai
  provider; comment notes the shared z_ai lab between direct + Fireworks GLM
  endpoints), `amazon: "bedrock"` (all 36 of our Bedrock endpoints carry
  `BEDROCK_LAB`), `qwen: null`, `nvidia: null`, `google: "google"`.

### front/lib/api/llm/transitionLLM.ts
- **Upstream change adopted:** theirs wholesale (reasoning-effort mapping
  rework, model-migration updates).
- **Ours kept:** `case "bedrock"` in `passthroughProviderToLab` and
  `labToPassthroughProvider`; `LAB_TO_PROVIDER_ID` gains `bedrock: "bedrock"`
  and keeps ours' `z_ai: "z_ai"` (native Z.ai host) instead of theirs'
  `z_ai: "fireworks"`. Required: the merged `Lab` union contains
  `BEDROCK_LAB` (labs.ts resolved to ours' shape), so `Record<Lab, ...>`
  demands the key.

### front/lib/api/llm/traces/buffer.ts
- **Ours kept:** no statsd — `reportCacheMetrics`/`CACHE_METRIC_AGENT_IDS`
  stay deleted; theirs' `statsDMetrics` port NOT taken.
- **Upstream adopted:** `timeToFirstTokenMs` (param + metadata field in
  `toTraceJSON` and `writeToGCS`; `traces/types.ts` already merged with the
  field), `runTokenUsage` getter removed (only consumer was our old llm.ts),
  `catch {}` cleanup in `getByteSize`.

### front/lib/llms/stream/index.ts and front/lib/model_constructors/stream/index.ts (the registries)
- **Upstream shape adopted:** theirs' endpoint set + `createCustomStreamEndpoint`
  / `CUSTOM_MODELS` spread in `getStreamEndpoints` (BYOK custom models);
  new upstream endpoints (Gemini 3.7/3.8/4-Argon, GPT-six series, Claude
  Haiku/Opus/Sonnet 5.5 + Fable 5.1, Grok 4.6/4.7, GLM-5.3 trio incl. EU
  Mistral host, DeepSeek v4.1-flash, Inkling, simulated-failure model,
  Mistral Large 4).
- **Ours kept — every ours-side registration (51 per layer):** 9
  anthropic-LiteLLM endpoints, 36 bedrock-LiteLLM endpoints, 3 deepseek
  (chat-global-deepseek, chat-global-litellm, v3p2-litellm),
  mistral-large-global-litellm, `z_ai_glm_5p3_global_z_ai`,
  `z_ai_glm_five_dot_two_global_fireworks`. The two layers are 1:1
  (`UDAY_STREAM_ENDPOINTS satisfies Record<StreamEndpointId, ...>`): 145
  classes per layer, parity machine-verified.
- **Deliberately dropped** (upstream-decommissioned; ours' delta was
  rebrand-only; not part of our stack): Moonshot Kimi K2.5/K2.6 registrations,
  `anthropic_claude_fable_five_eu_agent_platform`. Their endpoint/model files
  were already deleted by the merge program.
- **glm-5.2 chain kept servable** (one of the 6 DSML-wrapped endpoints):
  endpoint + model files below; two dependency files RESTORED from ours
  because the merge had auto-deleted them (ours' delta there was rebrand-only
  so no conflict was raised):
  - `front/lib/llms/stream/endpoints/z_ai_glm_five_dot_two_global_fireworks.ts`
    (restored, ours content)
  - `front/lib/model_constructors/providers/fireworks/models/glm_five_dot_two.ts`
    (restored; identical to base, zero dust bytes)

### front/lib/model_constructors/stream/endpoints/z_ai_glm_five_dot_two_global_fireworks.ts
- **Kept ours verbatim** (`WithZAiGlm52Config(DsmlFireworksStream)`, DSML
  filter wraps the classic Fireworks chat-completions client — NOT migrated to
  upstream's new `FireworksResponsesStream`; migrating would require porting
  the DSML filter to the Responses API). Structurally identical to theirs'
  glm-5.3 endpoint (same statics), satisfies the current
  `StreamEndpointConstructor`.

### front/lib/llms/providers/fireworks/models/glm_five_dot_two.ts
- **Kept ours verbatim** (`WithUdayZAiGlm52Config`;
  `FIREWORKS_GLM_5P2_MODEL_CONFIG` still exists in the merged
  `types/assistant/models/fireworks.ts`).

### front/lib/api/provider_credentials.ts
- **Upstream structure adopted:** module-level `env()`;
  `dangerouslyGetUdayManagedLlmCredentials()` (required by the already-merged
  `llm/health/probe.ts`); `usesWorkspaceProvidedCredentials()` (required by
  `llm.ts`, merged `run_lifecycle.ts`, `api/run.ts`); theirs' import
  restructure; non-BYOK path returns the factored function.
- **Ours kept (semantics):** the whole overlay flow — `use_uday_keys` feature
  flag branch, BYOK-transitioning branch, healthy-keys-only overlay merge,
  widened embedding assert, and the ours-only key sets (`DEEPSEEK_API_KEY`,
  `ZAI_API_KEY` in the byok-provider map; `LITELLM_API_KEY` in the other map)
  plus `UDAY_MANAGED_PROVIDER_KEYS`/`getUdayManagedProviderIds()` (required by
  `api/assistant/models.ts`).
- **Divergences from theirs, deliberate:** `AGENT_PLATFORM_PROJECT_ID` stays
  in the base set (overlay guarantees the platform floor to BYOK too; theirs
  hides it from BYOK as a Uday identity — see theirs' `@cc byok-credentials-
  are-customer-owned` comment); the `UDAY_BYOK: "true"` marker is NOT adopted
  (meaningless under overlay; the `withEapAnthropicKey` backstop stays inert).

### front/lib/resources/provider_credential_resource.ts
- **Ours kept:** deepseek + z_ai credential validators (`isCredentialHealthy`,
  `hasCredentialAuthError` — Z.ai coding-plan one-token completion probe) and
  their imports.
- **Upstream adopted:** import path move
  `notifications/workflows/provider-credential-updated` → `notifications/triggers/...`
  (both exist in tree; theirs' path taken) + type-import restructure.

### front/lib/tokenization.ts
- **Kept ours verbatim.** Ours' functional fix survives:
  `CORE_KNOWN_PROVIDER_IDS` maps providers core does not know (bedrock etc.)
  to `openai` for tokenizer selection instead of failing the render. Theirs
  merely trimmed the file (removed `tokenSplit`); ours is a superset —
  `tokenSplit` retained though it now has no callers (harmless, exported).
  All current-tree importers (`admin/cli.ts`, `conversation_rendering`,
  `tool_footprint`, `web_search_browse`, scripts) satisfied.

### front/lib/assistant.ts
- **Upstream change adopted:** `isModelReleased`, `checkModelSpecificAccessRules`
  (credit-priced plans, `unavailableIfOneOf` veto, advanced-model access),
  `isModelWhitelisted` maker vocabulary, EAP + custom-model BYOK gates,
  `ReadonlySet<WhitelistableModelMakerIdType>` signatures.
- **Ours kept:** the BYOK provider-id gate stays REMOVED (overlay semantics —
  BYOK plans no longer hide non-BYOK providers; ours' comment preserved).
  Theirs' stream-exemption clause went with it; `isByokProviderId` +
  `isModelStreamId` imports dropped as unused.

### front/lib/model_constructors/utils/tool_search_logging.ts
- **Kept ours verbatim** (statsd call already removed). Theirs' only change
  was renaming `getStatsDClient` → `statsDMetrics`, which does not exist in
  our tree.

### front/lib/api/assistant/conversation/title.ts
- **Upstream change adopted (whole file = theirs + one ours block):** title
  length clamp via `MAX_CONVERSATION_TITLE_LENGTH`, analytics-panel origin
  skip, `getAgentLoopRuntimeData` + config-not-found tolerance, "⚡" trigger
  prefix, keyword-title prompt/spec rework, `FastModel { model,
  reasoningEffort }` (GPT-6-Luna / Claude-Haiku-5.5 / Gemini-3.8-Flash with
  per-model effort, `getSmallWhitelistedModel` fallback), `reasoningEffort`
  passed to `runMultiActionsAgent`.
- **Ours kept:** the non-fatal try/catch around `runMultiActionsAgent`
  (title generation must never abort the message flow when the preferred fast
  model is unservable).

### front/lib/api/assistant/configuration/triggers/cron_timezone.ts
- **Ours kept:** `getFastestWhitelistedModel(auth)` model resolution.
  Theirs' `providers.has("openai") ? GPT_5_4_MINI : getSmallWhitelistedModel`
  branch was NOT taken — openai is whitelisted-by-default on our workspaces
  but unservable here, which is exactly the bug ours fixed (schedule form
  failing regardless of phrasing).
- **Upstream adopted:** the `reasoningEffort` argument (passed `undefined` on
  the servable path; theirs passes "none" only on its hardcoded GPT path).

## Cross-group notes / flags for the integrator

1. **`front/lib/utils/statsd.ts` (DU conflict, kept deleted).** Already-merged
   files `api/llm/telemetry.ts`, `api/llm/health/counters.ts`,
   `api/llm/health/transitions.ts` import the missing module. Program-level
   decision needed (stub module vs strip). My files import nothing from it.
2. **Sibling placeholders my llm.ts depends on** (same deps the MERGED
   `run_lifecycle.ts` already has, so not new with this group):
   `auth.keyForUsageAttribution` (auth.ts) and
   `RunResource.makeNewWithPendingUsage` + the new `recordTokenUsage`
   signature `{ isBatch, inferenceProvider, region, usageType,
   useWorkspaceCredentials }` (run_resource.ts).
3. **`model_constructors/test/endpoints/setups.ts`** (placeholder, other
   group) still imports the deleted Kimi K2.5/K2.6 endpoint and test files —
   its owner must drop them (consistent with this group's drop decision).
4. **`api/assistant/models.ts`** (placeholder, other group): the
   `models.test.ts` servable regression and my `cron_timezone.ts` depend on
   ours' `ORDERED_FAST_MODEL_CONFIGS`/`ORDERED_SMALL_MODEL_CONFIGS` leads
   (GLM-4.7-Flash, Nova Lite). Do not take theirs' lists unmodified. Its
   maker-vocabulary `getWhitelistedProviders` (already overlay-adapted) is
   the contract my `index.ts` consumes.
5. **`api/llm/index.test.ts`** (theirs, merged) BYOK expectations ("keeps the
   direct Google AI Studio API endpoints for byok workspaces", "excludes
   agent-platform endpoints for byok") may diverge from overlay semantics at
   the integration gate — expected, decide at test time.
6. **Bedrock whitelist key:** `amazon` is the maker id that surfaces the
   `bedrock` lab (all 36 ours Bedrock endpoints carry `BEDROCK_LAB`;
   "bedrock" itself is excluded from whitelistable makers by the resolved
   providers.ts).

## Verification performed (no node_modules in this worktree)

- Every `@app/*` import in all 17 touched files resolves to an existing file.
- Class-set parity between the two endpoint registries machine-checked (145
  per layer; `satisfies Record<StreamEndpointId, ...>` requires exact match).
- Zero `dust` bytes (case-sensitive token scan) in every touched file.
- Brace/paren balance check on every touched file.
- Symbol existence checked against merged neighbors (`errorSource` in
  `types/errors.ts`, `timeToFirstTokenMs` in `traces/types.ts`,
  `PassthroughLab` includes bedrock via `Lab`, `MODEL_PROVIDER_IDS` includes
  bedrock/z_ai, ZAI constants in `types/provider_credential.ts`,
  `isModelWhitelisted`/`isModelStreamId`/`isStaticModelId`/
  `isCreditPricedPlanPrefix`/`MAX_CONVERSATION_TITLE_LENGTH`/
  `getAgentLoopRuntimeData` all present).
- `git status`: 15 modified placeholders + 2 restored files + this packet;
   nothing committed, per instructions.
