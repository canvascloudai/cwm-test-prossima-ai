# UA-T5 (#448) — Group C: PRICING + UI + SDK TYPES — resolution notes

Branch `ws-4/upstream-absorb`, worktree `/home/dust/dust-upstream-absorb`.
Sides: OURS = worktree file before this packet; UPSTREAM = `a23e5bef54`
(upstream @ 851fba0b73, rebrand-transformed); BASE = `64ceec08`.
Method per file: OURS data + UPSTREAM shape. All verification by reading
(no node_modules in this worktree; tsgo/vitest run post-packets on CI).

## Headline decisions

1. Upstream **moved** the data tables, it did not just edit them: efforts →
   `front/types/assistant/models/static_model_reasoning_efforts.ts`, tiers →
   `front/types/assistant/models/model_tiers.ts` (now with the **ultra** tier),
   marketing pricing → API-served `model_credits` (fetch
   `/api/marketing/model-credits`; server side
   `front/lib/api/marketing/model_credits.ts`, same-as-upstream in tree).
   The old `front/lib/api/assistant/token_pricing/{tiers,
   static_model_reasoning_efforts}.ts` and
   `marketing/lib/api/assistant/token_pricing.ts` were ours-only islands with
   zero importers → **deleted**; the data lives on in the new homes above.
2. Vocabulary migration applied to our entries: old `{none, light, medium,
   high}` → router vocabulary `{none, minimal, low, medium, high, xhigh,
   maximal}` with `light`→`low` (per upstream migration
   `20260924_migrate_reasoning_effort_to_router_vocabulary.ts`).
3. The three data tables are compile-locked (`as const satisfies
   Record<StaticModelIdType, …>`) to the final model-id union. All three now
   carry the **identical 139-key set = upstream's 102 + our 37** (verified by
   script). Unserved upstream models (gpt-6*, claude-5.5*, gemini-4, …) are
   KEPT — compile-required while their ids remain in `STATIC_MODEL_IDS`
   (models.ts types packet drops them only as a coordinated cross-packet
   change; see UNRESOLVED/flags).
4. `front/lib/assistant.ts` (UU, another packet) still runs the PROVIDER-based
   `isModelEnabled` while `provider_whitelist.ts` is upstream's MAKER-based
   API. My `models.ts` resolution is maker-based to match the converged shape;
   that packet must land the maker-based `isModelEnabled` (see flags).

## Per-file resolutions

### front/types/assistant/models/static_model_reasoning_efforts.ts
(new upstream home; was pure upstream → now merged)

- UPSTREAM table kept wholesale (102 entries, router vocabulary).
- Added OUR 37 entries as a marked block: 36 non-reasoning Bedrock/open-weight
  models (`none` only) + `glm-5p3` (`high` only — carried over; old `high`
  stays `high`), vocabulary converted per the migration.
- Old-path file `front/lib/api/assistant/token_pricing/static_model_reasoning_efforts.ts`
  deleted (only importer was old tiers.ts, also deleted).

### front/types/assistant/models/model_tiers.ts
(new upstream home; was pure upstream → now merged)

- UPSTREAM structure kept incl. the new `ultra` tier (4 tiers now; ours had 3).
- Added OUR 37 tier entries (marked block): tier assignments carried over from
  old `tiers.ts` (e.g. nova-pro premium, nova-lite/glm-4-7-flash cost_efficient,
  glm-4-7 balanced, glm-5 premium, glm-5p3 `high: balanced`, gemma/ministral/
  nemotron/gpt-oss cost_efficient, minimax/devstral/magistral/mixtral/kimi-k2-thinking/
  qwen-235b/coder-480b/coder-next/next-80b balanced, kimi-k2p5/mistral-large-2402/
  qwen3-vl-235b premium).
- Key set verified identical to the efforts table (139).
- Old-path `front/lib/api/assistant/token_pricing/tiers.ts` deleted (zero
  importers).

### front/lib/api/assistant/token_pricing/global.ts (UU)

- Base = UPSTREAM file wholesale (updated prices, long_context tiers,
  `gpt-image-2.5-flare`, `CUSTOM_MODEL_PRICING` from
  `custom_models.generated`, 4-way `MODEL_PRICING` spread).
- Added OUR 37 entries (marked block, USD/MTok prices from ours) +
  `mistral-large-2402` in CURRENT at ours' Bedrock price 5.2/15.6 with a
  comment noting LEGACY (3.8/11.3) still wins the spread — matching
  pre-absorb behavior (ours had the same duplication).
- 38 entries added, 0 dropped; CURRENT key set == 139 == the other tables.

### marketing/lib/api/assistant/token_pricing.ts (UD → deleted)

- UPSTREAM deleted it; marketing pricing is now served from the API
  (`marketing/lib/api/model_credits.ts`, same-as-upstream). The last importer
  was only a comment reference in `marketing/types/assistant/models/models.ts`
  (another packet's placeholder). **Deleted.**
- The packet brief said "ours shows ₹ INR dual pricing — preserve the INR
  presentation logic": **no INR/₹ logic exists in this file or anywhere in
  marketing** (repo-wide grep). Ours-vs-base delta here was exactly:
  `DUST_MARKUP_PERCENT`→`UDAY_MARKUP_PERCENT` rebrand, a display-only
  `glm-5p3` entry, and the 37-model Bedrock price block (now carried by
  `global.ts` above). The INR dual pricing in this deployment lives in the
  razorpay files (`front/lib/payments/razorpay.ts`,
  `front/lib/plans/credit_packs.ts`, `ChoosePlanPage.tsx`,
  `CreditPacksSection*`) — untouched by this packet, no action needed.

### front/lib/api/assistant/models.ts (UU)

- Base = UPSTREAM maker-based shape: `getWhitelistedProviders` returns
  `Set<WhitelistableModelMakerIdType>`, new `isModelWhitelistedForAuth`,
  `selectEnabledModel` unchanged in substance.
- OUR BYOK overlay kept, adapted to maker language: new
  `getMakersForProviders()` maps serving providers → whitelistable makers
  (native providers are their own maker; hosts bedrock/fireworks contribute
  the makers of the models they serve, derived from
  `SUPPORTED_MODEL_CONFIGS`; `z_ai`→`zai`). Healthy-only stored-key rule and
  `isByokTransitioningPlan` branch preserved; `getUdayManagedProviderIds()`
  overlay (LiteLLM-staged bedrock/deepseek) preserved.
- SERVABLE LEADS kept and extended: `ORDERED_FAST_MODEL_CONFIGS` =
  [GLM47FLASH, NOVALITE, MistralSmall, Gemini3.5Flash, **Gemini3.8Flash(new)**];
  `ORDERED_SMALL_MODEL_CONFIGS` = [GLM47FLASH, NOVALITE, **GPT5.4Mini, ClaudeHaiku5.5,
  Gemini3.8Flash (new upstream picks)**, GPT5Mini, Claude4.5Haiku, Gemini3.5Flash,
  MistralSmall, **Grok4.7(new)**, Grok4.5] — ours' rationale comment kept verbatim.
- Dropped ours' unused re-export of `isProviderWhitelisted` (zero importers).

### front/lib/api/assistant/models.test.ts (UU)

- Base = UPSTREAM suite (new `resolveModel` API with `agent: AgentResource`,
  tier-cap tests, simulated-failure model, degradation lease, sidekick
  cap-bypass, `resolveStreamModel`; new `pickPreferredLargeModel` tests on
  Sonnet 5.5 / Grok 4.7). All of upstream's resolveModel/picker tests depend
  only on same-as-upstream files (`resolve_model.ts`, `enabled_models.ts`,
  factories) → taken wholesale.
- OURS kept: the SERVABLE_PROVIDERS regression describe (fast/small picks ∈
  {bedrock, deepseek}) — unchanged, still logically enforced by the leads in
  models.ts.
- Whitelisting tests merged to OUR semantics under upstream's maker shape:
  healthy-only BYOK (upstream's "any stored key counts" expectation corrected
  to ours), ours' z_ai tests rewritten to expect the `zai` maker, staged-env
  LiteLLM test rewritten to maker-membership assertions (zai/amazon/deepseek
  present; anthropic/xai/google_ai_studio/mistral absent) — full-equality
  would break whenever a hosted model is added.
- Dropped ours' models_picker-flagged auto tests and the DEEPSEEK auto
  fallback test — upstream's resolve_model has no such paths (it always
  streams).

### front/lib/api/assistant/model_preferences.ts (UU)

- UPSTREAM list adopted (Sonnet 5.5 leads the cost-cap pick, Terra/GPT-6-Luna/
  Luna/Gemini 3.1 Pro/Gemini 3.5 Flash-Lite/Mistral pair/Grok 4.7) with OUR
  servable lead `DEEPSEEK_CHAT_MODEL_CONFIG` first + ours' rationale comment
  (Anthropic unreachable via LiteLLM until #191). Ours' GPT-5.5, Grok 4.5,
  Grok 3-mini kept as trailing fallbacks. 13 entries total.
- Note: the packet brief's "per-agent effort persistence" is not in this file
  on either side (it lives in agent configuration / resolve_model, upstream's
  files already in tree); this file's real delta was the preferred list.

### front/components/agent_builder/instructions/{utils.ts, ModelSelectionSubmenu.tsx},
### front/components/assistant/conversation/input_bar/ModelPickerMoreModels.tsx (UD → deleted)

- UPSTREAM deleted all three: agent-builder model selection now uses the
  shared `front/components/model_picker/ModelPicker` (effort slider, tier
  chips — full upstream UI, same-as-upstream in tree) via
  `AdvancedSettings.tsx`; the input bar uses `InputBarModelPicker.tsx`
  (same-as-upstream). Our three files were orphaned (only their own tests
  imported them; ModelPickerMoreModels even imported old siblings that no
  longer exist) → **all five files deleted** (components + ours-only tests).
- Product flag: the ours-side "UDAY Anant (Free) leads the best-performing
  list / zai rendered as a bare row" directive (BEST_PERFORMING_MODELS_ID in
  utils.ts) has no home in the tier-based upstream picker — surfacing Anant
  prominently is now a catalog/tier-ordering question, not UI code. Left for
  a product call.

### front/lib/model_constructors/test/endpoints/setups.ts (UU)

- Merged mechanically: union of ours' and upstream's import sets and registry
  entries. Final registry = **145 entries, exactly the key set of the
  concurrently-resolved `stream/index.ts`** (verified by script; that file was
  being modified by the stream packet session while this packet ran — its
  current worktree state was treated as authoritative).
- Dropped 3 ours entries absent from the final registry (dropped by the stream
  packet): `AnthropicClaudeFableFiveEuropeAgentPlatformStream`,
  `MoonshotAiKimiK2Dot5GlobalFireworksStream`, `MoonshotAiKimiK2Dot6GlobalFireworksStream`
  (+ their 6 imports). Their endpoint/test files still exist unregistered —
  the stream packet's call.
- RESTORED `front/lib/model_constructors/test/endpoints/
  z_ai_glm_five_dot_two_global_fireworks.test.ts` from BASE: the mechanical
  pass deleted it (ours==script(base) ⇒ rm) but the endpoint SURVIVED in the
  final registry and setups.ts needs its Setup export. Restored copy rebranded
  `DUST_MANAGED_FIREWORKS_API_KEY` → `UDAY_MANAGED_FIREWORKS_API_KEY` (the
  naming the other 7 fireworks tests use).
- 584 lines, 292 imports, brace-balanced; every Setup/Stream symbol used has
  an import and vice versa (script-checked, zero orphans).

### sdks/js/src/types.ts (UU)

- Base = UPSTREAM wholesale (+536 lines of new API surface, T3-rebranded —
  `UdayAppTypeSchema`/`vnd.uday.*` verified present).
- Our additions grafted back: 2 provider ids (`bedrock`, `z_ai`) into
  `ModelProviderIdSchema`; our 38 model ids into `KnownModelLLMId` (the 37 +
  bare `glm-5p3-flash`, kept because the SDK union is an intentionally loose
  superset per `sdk_drift.test.ts` — front ⊆ SDK, one-directional; note:
  `glm-5p3-flash` bare has no backing front model, only the fireworks-path
  id does); our 4 feature flags (`z_ai_byok_feature`,
  `prepaid_packs_razorpay`, `chat_credit_enforcement`,
  `web_session_tools`); ours' repo-URL form in the #26698 comment
  (`prossima-ai/Beta-App-ProssimaAI#26698`, not the T3 `uday-tt/uday`).
- No razorpay/consumption TYPE exports existed on ours' side — only the
  `prepaid_packs_razorpay` flag (verified: the ours-vs-base diff's only
  non-rebrand additions are the lines grafted above).

## Kept/dropped entry counts

| File | upstream kept | ours added | dropped |
|---|---|---|---|
| static_model_reasoning_efforts (new path) | 102 | 37 | 0 (old island file deleted) |
| model_tiers STATIC_MODEL_TIERS | 102 | 37 | 0 (old island file deleted) |
| token_pricing/global.ts CURRENT | 102 | 38 (37 + mistral-large-2402) | 0 |
| marketing token_pricing | — (file gone upstream) | — | file deleted; data carried by global.ts |
| models.ts fast list | 3 upstream + 2 ours-era | GLM47FLASH, NOVALITE lead | — |
| models.ts small list | 5 upstream picks | GLM47FLASH, NOVALITE lead + 4 ours-era | — |
| model_preferences PREFERRED_LARGE | 9 upstream | DEEPSEEK_CHAT lead + GPT5.5/Grok4.5/Grok3-mini | — |
| setups.ts registry | 94 upstream entries | 51 ours entries (107 ours kept − 3 dropped − overlap) | 3 ours endpoints |
| sdks types.ts | upstream wholesale | 2 provider ids + 38 model ids + 4 flags + 1 comment | 0 |

## UNRESOLVED / flags for the operator and other packets

1. **CROSS-PACKET COUPLING (must land together):** my maker-based
   `getWhitelistedProviders` requires `front/lib/assistant.ts` (UU, another
   packet) to adopt upstream's maker-based `isModelEnabled`
   (`isModelWhitelisted(whitelist, m)`). While assistant.ts is still the
   provider-based placeholder, the maker default whitelist (which excludes
   `bedrock`/`fireworks` as hosts) would fail every bedrock-hosted model.
   `front/types/assistant/models/models.ts` (UU) must resolve to
   upstream-ids ∪ our-37 — the three data tables' satisfies clauses key on
   exactly that 139-id set.
2. **Unserved-model entries retained:** gpt-6*/claude-5.5*/gemini-4/grok-4.7
   etc. stay in pricing/efforts/tiers/SDK because their ids remain in the
   model-id unions (compile-locked). Removing them is a deliberate
   cross-packet sweep (models.ts types + provider files + tables + SDK
   together) — not doable from this packet.
3. **dangerfile.ts (UU, another packet)** still references the deleted
   marketing snapshot files (`marketing/lib/api/assistant/token_pricing.ts`
   at lines 494/542 + the MARKETING_SNAPSHOT machinery). Upstream's dangerfile
   drops that machinery; that packet must take it or the danger job breaks.
4. **Stream registry drift:** 3 ours endpoints (Claude Fable 5 EU, Kimmi
   K2.5/K2.6 Fireworks) were dropped from `STREAM_ENDPOINTS` by the stream
   packet's in-flight resolution; their endpoint + test files remain on disk
   unregistered. If the stream packet re-adds them, setups.ts needs 3 entries
   back (the merge script's union output already covered them before the
   drop).
5. **Auto streams resolve to unservable models:** `used_model_configs.ts` /
   `enabled_models.ts` are same-as-upstream, so `auto` resolves to
   GPT-5.6-Luna etc. — unservable in this deployment until stream candidates
   are re-pointed at servable models (the tests pass because they assert
   code, not deployment servability). Same class as the known
   enabled≠servable gap.
6. **glm-5p3 reasoning shape:** ours said `high` only (old vocab); upstream's
   FIREWORKS glm-5p3 says low+high+maximal. Our zai-hosted entry kept
   ours' shape converted (`high` only). If z.ai actually accepts more stops,
   the entry should be widened with live evidence.
7. **ModelPicker UI verbatim upstream:** no brand text changed, no dust bytes
   introduced (scan-clean across all resolved files).

## Files touched by this packet

Deleted (7): `front/components/agent_builder/instructions/ModelSelectionSubmenu.tsx`
+ `.test.tsx`, `front/components/agent_builder/instructions/utils.ts`,
`front/components/assistant/conversation/input_bar/ModelPickerMoreModels.tsx`
+ `.test.tsx`, `front/lib/api/assistant/token_pricing/tiers.ts`,
`front/lib/api/assistant/token_pricing/static_model_reasoning_efforts.ts`,
`marketing/lib/api/assistant/token_pricing.ts` (8 total).
Edited (7): `front/types/assistant/models/static_model_reasoning_efforts.ts`,
`front/types/assistant/models/model_tiers.ts`,
`front/lib/api/assistant/token_pricing/global.ts`,
`front/lib/api/assistant/models.ts`, `front/lib/api/assistant/models.test.ts`,
`front/lib/api/assistant/model_preferences.ts`,
`front/lib/model_constructors/test/endpoints/setups.ts`,
`sdks/js/src/types.ts` (8 total).
Restored (1): `front/lib/model_constructors/test/endpoints/
z_ai_glm_five_dot_two_global_fireworks.test.ts` (from base, env var rebranded).
