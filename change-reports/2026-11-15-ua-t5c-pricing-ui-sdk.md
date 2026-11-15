# Change report — UA-T5 group C: upstream-absorb pricing / UI / SDK types

- **Task:** resolve the 12 TAKE-OURS placeholders of upstream-absorb packet
  T5C (ticket UA-T5, #448): "Final = upstream shape + our data" across the
  reasoning-effort vocabulary (#33184), the Ultra tier, per-effort pricing,
  the model-picker UI, and `sdks/js` types.
- **Date:** 2026-11-15 · **Branch:** `ws-4/upstream-absorb` (worktree
  `/home/dust/dust-upstream-absorb`) · **Range:** uncommitted work on top of
  `5d8edbdde2` (merge commit), scoped to this packet's file set — other
  absorb packets were being resolved concurrently in the same worktree and
  are NOT part of this diff.
- **Files:** 16 tracked (8 deleted, 8 edited) + 1 restored untracked test
  file + packet notes `docs/upstream-absorb/packets/T5C-pricing-ui.md`.
- **Fingerprint:** `+1705 / −3453` (git diff HEAD, packet file set).

## What was asked / what was done

**Asked:** each listed file was our pre-absorb version (placeholder) missing
upstream's 2026-10-16 changes. Merge rule: take upstream's new structures
(router effort vocabulary, Ultra tier, per-effort pricing data, tier-badge
picker UI) and re-seat OUR deployment's data in them — bedrock GLM/Nova +
open-weight family via LiteLLM, deepseek-chat via LiteLLM, zai glm — dropping
models we cannot serve only where not compile-required; keep the
servable-provider regression logically green; take `sdks/js` types nearly
wholesale but keep our additions; preserve our INR presentation where it
exists.

**Done:** the three data tables now live in upstream's new homes and carry a
script-verified identical 139-key set (upstream 102 + our 37); the old-path
islands and the superseded picker UI trio are deleted; `models.ts` /
`model_preferences.ts` keep our servable leads on upstream's maker-based
shape; `models.test.ts` keeps the servable regression plus our BYOK
whitelisting semantics on upstream's suite; `setups.ts` is the exact union of
both endpoint families matching the concurrently-resolved stream registry
(145 entries); `sdks/js/src/types.ts` is upstream + 2 provider ids + 38 model
ids + 4 feature flags. The "INR dual pricing" of the brief was found NOT to
exist in marketing (it lives in the untouched razorpay files) — evidence in
the packet notes.

## Walkthrough

### 1. Deleted: the three ours-side UI files (+ their ours-only tests)

Files: `front/components/agent_builder/instructions/ModelSelectionSubmenu.tsx`
(+ `.test.tsx`), `front/components/agent_builder/instructions/utils.ts`,
`front/components/assistant/conversation/input_bar/ModelPickerMoreModels.tsx`
(+ `.test.tsx`).

- **Code:** `AdvancedSettings.tsx` (same-as-upstream) now renders the shared
  `ModelPicker` from `front/components/model_picker/` (18 files, all
  same-as-upstream: effort slider, tier chips, maker groups); the input bar
  renders `InputBarModelPicker.tsx` (same-as-upstream). Nothing imports the
  three deleted files (repo-wide grep: only their own tests; `utils.ts` only
  via `ModelSelectionSubmenu`).
- **Logic:** upstream replaced the per-surface model menus with one
  tier-based picker fed by the data tables this packet resolves; keeping the
  dead ours components would be double UIs drifting apart.
- **Technical:** `ModelPickerMoreModels.tsx` imported old siblings
  (`input_bar/modelPickerUtils`, `input_bar/ModelPickerModelRow`) that no
  longer exist — the placeholder was already uncompilable dead code. The
  ours-side product directive in `utils.ts` ("UDAY Anant (Free) leads
  BEST_PERFORMING_MODELS_ID", zai rendered as a bare row) has no equivalent
  in the tier picker — flagged for a product call, not silently dropped.

### 2. Deleted: old-path data islands

Files: `front/lib/api/assistant/token_pricing/tiers.ts` (534 l),
`front/lib/api/assistant/token_pricing/static_model_reasoning_efforts.ts`
(710 l), `marketing/lib/api/assistant/token_pricing.ts` (848 l).

- **Code:** upstream moved efforts → `front/types/assistant/models/static_model_reasoning_efforts.ts`
  and tiers → `front/types/assistant/models/model_tiers.ts`; marketing
  pricing became API-served (`marketing/lib/api/model_credits.ts` fetching
  `/api/marketing/model-credits`). Zero importers remained for the old paths
  (verified by grep; the last "reference" was a comment).
- **Logic:** single source of truth: front tables feed both the product and
  the marketing page; the ours-side marketing copy (UDAY_MARKUP_PERCENT=30,
  Bedrock price block, glm-5p3 display entry) had already stopped being read.
- **Technical:** `dangerfile.ts` (another packet's placeholder) still names
  the deleted marketing file in its snapshot-sync machinery — flagged
  (UNRESOLVED #3); that machinery is gone from upstream's dangerfile.

### 3. `front/types/assistant/models/static_model_reasoning_efforts.ts` (+290 l)

```diff
   auto_complex: { none: true, minimal: false, ... },
+  // Models served by this deployment (Bedrock GLM/Nova via LiteLLM, ...)
+  "nova-pro": { none: true, ... false },
+  ... 36 more none-only entries ...
+  "glm-5p3": { none: false, ..., high: true, ..., maximal: false },
 } as const satisfies Record<StaticModelIdType, ReasoningEffortSupport>;
```

- **Code:** 37 entries appended (marked block) to upstream's router-vocabulary
  table; 36 are non-reasoning (`none` only), `glm-5p3` carries ours'
  high-only support converted from the old vocabulary (`light`→`low` per
  upstream's migration file).
- **Logic:** the table is the picker's single authority for which effort
  stops exist per model; without these rows our models would show no slider
  data and fail `satisfies Record<StaticModelIdType,…>` once the models
  packet lands the union.
- **Technical:** key set must equal `StaticModelIdType` exactly (excess keys
  fail too) — final set 139 = upstream 102 + ours 37, script-verified against
  the other two tables.

### 4. `front/types/assistant/models/model_tiers.ts` (+155 l)

```diff
   auto_complex: { none: "premium" },
+  "nova-pro": { none: "premium" },
+  "glm-4-7-flash": { none: "cost_efficient" },
+  "glm-5": { none: "premium" },
+  "glm-5p3": { high: "balanced" },
+  ... 32 more, tiers carried over from old tiers.ts ...
 } satisfies StaticModelTiersMap;
```

- **Code:** per-model tier-per-effort entries appended, assignments lifted
  1:1 from the deleted ours `tiers.ts` (nova-lite cost_efficient, gemma/
  ministral/nemotron/gpt-oss cost_efficient, minimax/devstral/qwen-235b
  balanced, kimi-k2p5/mistral-large-2402/qwen3-vl premium, …).
- **Logic:** tiers gate member access (`getTierForModel`, effort locks in the
  picker); ours' 3-tier world becomes upstream's 4-tier world (ultra adopted)
  without re-rating any of our models.
- **Technical:** same satisfies interlock; the tier vocabulary
  (`cost_efficient|balanced|premium|ultra`) is also the analytics filter —
  our models slot into the existing three bands, none rated ultra.

### 5. `front/lib/api/assistant/token_pricing/global.ts` (placeholder → upstream + block)

- **Code:** file reset to upstream's 955-line version (updated prices with
  verification dates, `long_context` tiered pricing, `gpt-image-2.5-flare`,
  `CUSTOM_MODEL_PRICING` derived from `custom_models.generated`, 4-way
  `MODEL_PRICING` spread), then our 37 price entries + `mistral-large-2402`
  (5.2/15.6) inserted in a marked block before `IMAGE_MODEL_PRICING`.
- **Logic:** USD/MTok list prices per model id; ours' Bedrock prices came
  from the AWS Price List bulk API (commented URL preserved in ours' old
  file; the merged block cites provenance generally).
- **Technical:** `mistral-large-2402` now exists in BOTH CURRENT (ours,
  5.2/15.6) and LEGACY (upstream, 3.8/11.3); LEGACY wins the spread — exactly
  the pre-absorb behavior (ours had the same duplication), documented in an
  inline comment. This file feeds `/api/marketing/model-credits`, run cost
  computation, and the credits stack.

### 6. `front/lib/api/assistant/models.ts` (placeholder → maker-based + overlay)

```diff
+function getMakersForProviders(providerIds: Iterable<ModelProviderIdType>) {
+  ... z_ai→zai; native providers are their own maker;
+  hosts contribute the makers of their SUPPORTED_MODEL_CONFIGS entries ...
 }
 export function getWhitelistedProviders(auth) {
-  ... Set<ModelProviderIdType> ...
+  ... Set<WhitelistableModelMakerIdType> ...
+  if (isByokTransitioningPlan(plan)) return getMakersForProviders([...BYOK_MODEL_PROVIDER_IDS, "noop"]);
   const configuredProviders = new Set<ModelProviderIdType>(
-    MODEL_PROVIDER_IDS.filter((p) => isByokProviderId(p) && providersHealth?.[p] === true));
+    BYOK_MODEL_PROVIDER_IDS.filter((p) => providersHealth?.[p] === true));
   ...
+  return whiteListedProviders.intersection(
+    getMakersForProviders(configuredProviders).union(udayConfiguredMakers));
 }
+export function isModelWhitelistedForAuth(...) { ... }
 const ORDERED_FAST_MODEL_CONFIGS = [
+  GLM47FLASH_MODEL_CONFIG, NOVALITE_MODEL_CONFIG,
   MISTRAL_SMALL_MODEL_CONFIG, GEMINI_3_5_FLASH_MODEL_CONFIG,
+  GEMINI_3_8_FLASH_MODEL_CONFIG,
 ];
 const ORDERED_SMALL_MODEL_CONFIGS = [
+  GLM47FLASH_MODEL_CONFIG, NOVALITE_MODEL_CONFIG,
+  GPT_5_4_MINI_MODEL_CONFIG, CLAUDE_HAIKU_5_5_DEFAULT_MODEL_CONFIG,
+  GEMINI_3_8_FLASH_MODEL_CONFIG,
   GPT_5_MINI_MODEL_CONFIG, CLAUDE_4_5_HAIKU_DEFAULT_MODEL_CONFIG,
   GEMINI_3_5_FLASH_MODEL_CONFIG, MISTRAL_SMALL_MODEL_CONFIG,
+  GROK_4_7_MODEL_CONFIG,
   GROK_4_5_MODEL_CONFIG,
 ];
```

- **Code:** upstream's maker-typed whitelist with our three BYOK
  enhancements re-expressed in maker language: healthy-keys-only rule,
  `isByokTransitioningPlan` branch, and the `getUdayManagedProviderIds()`
  platform floor (LiteLLM master key ⇒ bedrock+deepseek managed). New
  `getMakersForProviders` derives host→makers from `SUPPORTED_MODEL_CONFIGS`
  so a newly added hosted model is automatically covered.
- **Logic:** "enabled ≠ servable" is codified only in the FAST/SMALL lead
  order (ours' rationale comment kept verbatim: the schedule-generation
  outage); the whitelist itself stays semantic (who MAY use what), and the
  platform floor states what this deployment can actually serve.
- **Technical:** coupling — this shape requires the maker-based
  `isModelEnabled` in `front/lib/assistant.ts` (another packet). Until that
  lands, the provider-based placeholder there would reject bedrock models
  against the maker default (which excludes hosts). Both packets must land
  before CI is expected green; flagged as UNRESOLVED #1. Ours' unused
  re-export of `isProviderWhitelisted` dropped (zero importers).

### 7. `front/lib/api/assistant/models.test.ts` (upstream suite + our semantics)

- **Code:** upstream's file taken wholesale (AgentResource-based
  `resolveModel`, tier-cap fallback tests, simulated-failure/degradation/
  sidekick tests, `resolveStreamModel` spies, Sonnet 5.5 / Grok 4.7
  `pickPreferredLargeModel` expectations), then: ours' `SERVABLE_PROVIDERS`
  describe re-added verbatim; the whitelisting describe rewritten to our
  healthy-only semantics under maker expectations (`zai` not `z_ai`;
  staged-LiteLLM test asserts maker membership — zai/amazon/deepseek in,
  anthropic/xai/google_ai_studio/mistral out — instead of full equality).
- **Logic:** the regression the fork actually lives by — fast/small picks
  must come from bedrock|deepseek — survives unchanged because the leads in
  models.ts survive; the whitelist tests document our stricter-than-upstream
  BYOK rules in upstream's new vocabulary.
- **Technical:** dropped ours' `models_picker`-gated auto tests and the
  DEEPSEEK auto-fallback test — upstream's `resolve_model.ts` (same-as-
  upstream in tree) has no such paths; keeping them would be red forever.
  Membership-style assertions cost a little strictness, but full equality
  against a derived maker set would re-run the implementation.

### 8. `front/lib/api/assistant/model_preferences.ts`

```diff
 export const PREFERRED_LARGE_MODEL_CONFIGS = [
+  DEEPSEEK_CHAT_MODEL_CONFIG,
+  CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG,
+  GPT_5_6_TERRA_MODEL_CONFIG, GPT_6_LUNA_MODEL_CONFIG,
+  GPT_5_6_LUNA_MODEL_CONFIG, GPT_5_5_MODEL_CONFIG,
   GEMINI_3_1_PRO_MODEL_CONFIG,
-  GEMINI_3_1_FLASH_LITE_MODEL_CONFIG,
+  GEMINI_3_5_FLASH_LITE_MODEL_CONFIG,
   MISTRAL_MEDIUM_3_5_MODEL_CONFIG, MISTRAL_SMALL_MODEL_CONFIG,
+  GROK_4_7_MODEL_CONFIG,
   GROK_4_5_MODEL_CONFIG, GROK_3_MINI_MODEL_CONFIG,
-  DEEPSEEK_CHAT_MODEL_CONFIG, CLAUDE_SONNET_4_6..., GPT_5_5..., (old order)
 ];
-    ?? CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG
+    ?? CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG
```

- **Code:** DeepSeek keeps the lead (ours; litellm-proven, Anthropic blocked
  until the #191 Bedrock Marketplace binding), upstream's new order follows,
  ours' extra fallbacks trail; empty-list default moves to Sonnet 5.5 with
  upstream.
- **Logic:** the preferred-large list drives agent-name/description/tag and
  auto fallbacks; leading with an unservable model reproduced the
  schedule-generation class of failure, hence ours' order is preserved at the
  head only.
- **Technical:** the Sonnet-5.5 first preference also serves the
  cost_efficient-cap pick in the (taken) upstream tests — the hardcoded
  default constant change is required for those tests to stay green.

### 9. `front/lib/model_constructors/test/endpoints/setups.ts` (+ union merge)

- **Code:** rebuilt as the union of ours' and upstream's import lines and
  registry entries (script: parse both files, key by module path / symbol,
  emit ours-order-then-upstream-only, imports biome-sorted). 145 entries ==
  the key set of the concurrently-resolved `stream/index.ts` (verified by
  extraction + set equality). Dropped 3 ours entries the stream packet
  removed from the registry (Fable-5 EU, Kimi K2.5/K2.6 Fireworks) and their
  6 imports.
- **Logic:** this file is the completeness map — `satisfies
  Record<StreamEndpointId, StreamSetup>` fails typecheck the moment the
  registry and the setups drift; being the exact union is the only state
  that compiles against the unioned endpoint registry.
- **Technical:** ours-vs-upstream here was not a conflict of content but of
  POPULATION (two endpoint families). Test files for both families exist on
  disk; the `z_ai_glm_five_dot_two_global_fireworks.test.ts` (needed by the
  surviving glm-5p2 endpoint) had been deleted by the mechanical pass
  (ours==script(base) ⇒ rm) — restored from base with the env var rebranded
  to `UDAY_MANAGED_FIREWORKS_API_KEY` (the name the other 7 fireworks tests
  use).

### 10. `sdks/js/src/types.ts` (upstream wholesale + grafts)

```diff
 const ModelProviderIdSchema = FlexibleEnumSchema<
   | ... | "xai"
+  | "bedrock"
+  | "z_ai"
 >();
   | "simulated-failure-model" // Internal synthetic failure model
+  | "nova-pro" ... | "glm-5" | "glm-5p3" | "glm-5p3-flash"   (38 ids)
   | "fireworks_new_model_feature"
+  | "z_ai_byok_feature"
   | "power_bi_mcp"
+  | "prepaid_packs_razorpay"
   | "legacy_billing"
+  | "chat_credit_enforcement"
   | "use_vertex_for_supported_models"
+  | "web_session_tools"
-// ... (see uday-tt/uday#26698).
+// ... (see prossima-ai/Beta-App-ProssimaAI#26698).
```

- **Code:** upstream's +536-line API surface taken as the base (verified the
  T3 rebrand is in it: `UdayAppTypeSchema`, `vnd.uday.*`), then ours'
  non-rebrand delta vs base re-grafted: 2 provider ids, 38 model ids, 4
  feature flags, ours' repo-URL comment.
- **Logic:** `sdk_drift.test.ts` enforces front-ids ⊆ SDK-ids
  (one-directional; SDK is a deliberate loose superset) — our additions keep
  that true for the converged 139-id catalog plus history.
- **Technical:** bare `glm-5p3-flash` (ours-era) has no backing front model
  (only the fireworks-path id exists) — kept because the superset is
  intentional; noted. The SDK publishes to npm consumers (`@uday-tt/client`)
  — a rebuild/publish of sdks/js is owed after the absorb program lands (the
  SDK flag-parity tripwire from the razorpay run will catch misses at tsgo
  time).

## Architecture impact

The pricing/tier/effort data layer moved from a fork-local layout (three
islands, one embedded in marketing) to upstream's centralized one, and the
whitelist vocabulary changed from providers to makers:

```mermaid
flowchart LR
  subgraph Data[front/types/assistant/models]
    efforts[STATIC_MODEL_SUPPORTED_REASONING_EFFORTS<br/>139 keys]
    tiers[STATIC_MODEL_TIERS + ultra<br/>139 keys]
  end
  pricing[token_pricing/global.ts<br/>CURRENT 139 + legacy/image/custom]
  pricing --> credits[/api/marketing/model-credits/] --> mktpg[marketing pricing page]
  efforts --> picker[model_picker/<br/>ReasoningEffortSlider + ModelTierChip]
  tiers --> picker
  tiers --> analytics[consumption / usage filters]
  picker --> AdvancedSettings[agent builder]
  picker --> InputBarModelPicker[input bar]
  models[api/assistant/models.ts<br/>maker-based whitelist + servable leads]
  models --> enabled[lib/assistant.ts isModelEnabled<br/>PACKET COUPLING: must go maker-based]
```

Consumers that shift behavior: the model picker (our models now render with
correct effort stops/tier locks), run-cost + credits + marketing page (our
Bedrock prices now flow from the single table), BYOK workspaces (overlay
preserved, expressed in makers), the SDK's TS consumers (new upstream surface
+ our ids/flags). The auto streams still resolve to upstream candidates
(GPT-5.6-Luna et al.) — deployment-servability gap unchanged (Risks).

## Pros and cons

**Pros**

- One authoritative pricing/tier/effort layer; the marketing page stops
  depending on hand-synced copies (dangerfile machinery to be dropped by its
  own packet).
- Servable-provider regression and BYOK overlay survive on upstream's shape —
  the live outage classes stay locked.
- `getMakersForProviders` derives host→maker from the catalog: adding a
  hosted model can't silently fall out of the whitelist overlay.
- Setups union is script-verified against the live registry — no drift
  between endpoint registration and test setups.

**Cons**

- Maker-based `getWhitelistedProviders` is temporarily inconsistent with the
  provider-based `lib/assistant.ts` placeholder — the packet pair must land
  together (also flagged in packet notes).
- Unserved frontier models stay in every table (compile-locked to the id
  union) — the "drop unservable" ask is only achievable as a coordinated
  cross-packet sweep.
- Membership-style (not equality) assertion in the staged-LiteLLM test is
  slightly weaker than before.
- `mistral-large-2402`'s live price is still the LEGACY 3.8/11.3 via spread
  order — faithful to both parents, but a pricing wart now documented
  inline.

## Risks & follow-ups

1. **Packet coupling (blocking CI):** maker-based models.ts ⇄ maker-based
   `lib/assistant.ts` ⇄ `types/assistant/models/models.ts` union = 139 ids
   (must match the three tables exactly).
2. **dangerfile.ts** still references deleted marketing snapshots — its
   packet must take upstream's (machinery removed).
3. **Stream registry drift:** 3 ours endpoints dropped from the registry by
   the stream packet mid-flight; if re-added, setups.ts needs their 3 entries
   back (the union script output had them).
4. **Auto streams** resolve to unservable upstream candidates until stream
   configs are re-pointed (enabled≠servable, known #191-class gap).
5. **glm-5p3 effort shape** kept high-only per ours; widen only with live
   evidence.
6. **sdks/js rebuild** owed post-program (flag-parity tripwire will verify).

## Verification

Run (all reading-based — no node_modules in this worktree by instruction;
tsgo/vitest are post-packet CI gates):

- Key-set equality script: efforts 139 == tiers 139 == global CURRENT 139 ==
  upstream 102 ∪ ours 37 → `merged = upstream + ours? True` for all three
  tables.
- Setups registry: `merged entries == final registry: 145` (extracted from
  the in-flight `stream/index.ts`); orphan scan → `missing imports: NONE`,
  unused = 3 → fixed → re-scan clean; brace balance 296/296.
- Importer scans for every deleted file → only self-references (and the
  dangerfile comment, flagged).
- dust-byte scan across all resolved files → zero hits (excluding upstream
  path references in notes).
- ours-vs-base diff enumeration for `sdks/js/src/types.ts` → all 46
  non-rebrand addition lines grafted; zero non-rebrand removals on ours'
  side.
- Not run: tsgo, vitest, biome (no node_modules; deferred to packet CI).

## Files

Deleted: the 5 UI files + `token_pricing/tiers.ts` +
`token_pricing/static_model_reasoning_efforts.ts` +
`marketing/lib/api/assistant/token_pricing.ts`.
Edited: `static_model_reasoning_efforts.ts`, `model_tiers.ts` (both new-path),
`token_pricing/global.ts`, `api/assistant/models.ts`, `models.test.ts`,
`model_preferences.ts`, `model_constructors/test/endpoints/setups.ts`,
`sdks/js/src/types.ts`.
Restored: `z_ai_glm_five_dot_two_global_fireworks.test.ts` (base + env
rebrand).
Notes: `docs/upstream-absorb/packets/T5C-pricing-ui.md` (per-file detail,
counts, UNRESOLVED list).
