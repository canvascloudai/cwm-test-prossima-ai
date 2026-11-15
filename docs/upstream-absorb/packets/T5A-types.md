# UA-T5 packet A — MODEL TYPES / DEFINITIONS (#448)

Resolution of the 17 TAKE-OURS placeholders (base 64ceec08 vs upstream a23e5bef54
= dust-tt @ 2026-10-16, rebranded). Resolution policy: upstream structure +
servable-only model entries + our fork's deltas (StaticModelConfigurationType,
ap-southeast-2 region, our providers/models/flags) translated into upstream's
shapes. A CONCURRENT packet (tiers/pricing/picker) is landing complementary
edits in this worktree; see "Coordination" below.

## Per-file resolutions

| File | Resolution |
| --- | --- |
| `front/types/assistant/models/types.ts` | Upstream's new type system (7-key ReasoningEffortSupport, fair_use_downgrade, WhitelistableModelMakerIdType, unavailableIfOneOf, creditPricedPlan, per-message effort; CUSTOM_THINKING/fallbackModels dropped upstream) + OUR `StaticModelConfigurationType` and `RegionType` import re-added (37 usages in bedrock.ts/zai.ts). |
| `front/types/assistant/models/providers.ts` | Upstream + whitelistable-maker machinery kept; `bedrock`/`z_ai` added to MODEL_PROVIDER_IDS and BYOK (deepseek, z_ai); display names ours (Bedrock, UDAY Anant (Free), Uday); makers = upstream {zai, moonshot, minimax, thinking_machines} + ours {amazon, qwen, nvidia, google}; WhitelistableModelMakerId excludes fireworks (upstream) AND bedrock (host-only, mirrors the fireworks rationale — every bedrock config sets an explicit modelMaker). |
| `front/types/assistant/models/models.ts` | Upstream skeleton. STATIC_MODEL_IDS = upstream's 102 + OUR 37 (36 bedrock + glm-5p3) = 139 — verified 1:1 against STATIC_MODEL_TIERS, STATIC_MODEL_SUPPORTED_REASONING_EFFORTS and KnownModelLLMId (139/139/139). SUPPORTED_MODEL_CONFIGS = SERVABLE-ONLY, 51 entries: 9 Claude (LiteLLM endpoints exist in-tree), mistral-large-latest (LiteLLM), deepseek-chat, GLM-5.2 (Z.ai/Fireworks rail), GLM-5.3 (managed z_ai key), all 36 bedrock, simulated-failure/noop/auto×3, + CUSTOM spread. All upstream OpenAI/Google/xAI/direct-Mistral/retired configs DROPPED FROM THE CATALOG ONLY (33 upstream catalog entries removed) — their exports remain (dozens of in-tree importers: migrations, llms providers, global agents, pricing). ModelIdCodec (ioTs) dropped with upstream (zero importers). |
| `front/types/assistant/models/anthropic.ts` | Upstream file (new Claude 5.5/Fable 5.1 era configs, new effort vocab, supportsPerMessageReasoningEffort) + mechanical ours-transform: all configs `StaticModelConfigurationType`, every regionalAvailability gains `ap-southeast-2` — true for the 9 LiteLLM-served models (Opus 5/4.8/4.7/4.6, Sonnet 5/4.6/4.5, Haiku 4.5, Fable 5), false for the other 13 (incl. 5.5-generation: no endpoint here). |
| `front/types/assistant/models/openai.ts` | Upstream + transform; 0 servable — all 29 configs ap-southeast-2 false (no OpenAI credential in this deployment; ids/configs kept for compile + stored runs). |
| `front/types/assistant/models/fireworks.ts` | Upstream + transform; servable = FIREWORKS_GLM_5P2 only (our live Z.ai GLM-5.2 rail; upstream had retired it from the picker — its config export survived upstream, reused as-is). Rest ap-southeast-2 false. |
| `front/types/assistant/models/google_ai_studio.ts` | Upstream + transform; 0 servable (no Google credential), 14 configs ap-southeast-2 false. |
| `front/types/assistant/models/xai.ts` | Upstream + transform; 0 servable, 10 configs ap-southeast-2 false. |
| `front/types/assistant/models/mistral.ts` | Upstream (incl. mistral-large-4) + transform; servable = mistral-large-latest (LiteLLM endpoint `mistral_mistral_large_global_litellm`); 5 others false. |
| `front/types/assistant/models/auto.ts` | Upstream's stream architecture (MODEL_STREAMS, candidate featureFlag field, tier-named display names) but CANDIDATES REWRITTEN SERVABLE-ONLY — upstream's ladders are 100% unservable here (GPT-6/Sonnet 5.5/Gemini/Mistral-small/Grok), the exact class of the 2026-10-13 schedule-generation outage. New ladders: Standard = Sonnet 5 medium → deepseek-chat → GLM-5 → glm-5p3 → Sonnet 4.6 low (floor); Basic = GLM-4.7 Flash → Nova Lite → deepseek-chat (the two proven 2026-10-13 fast leads first); Premium = Opus 5 → Fable 5 → glm-5p3 → deepseek-chat floor. Meta-models StaticModelConfigurationType + ap-southeast-2 true (ours). Efforts verified against each config's supportedReasoningEfforts. |
| `front/types/shared/feature_flags.ts` | Upstream's 82 flags incl. new stage taxonomy (uday_only/ask_owner/self_serve replaces rolling_out/on_demand) + lingui/locals/cells-era flags; re-added OUR 5: disable_computer_feature, z_ai_byok_feature, web_session_tools, chat_credit_enforcement, prepaid_packs_razorpay (stages mapped on_demand→self_serve; owner "prossima-ops"); re-added our isComputerFeatureEnabled + DISABLE_COMPUTER_FEATURE with the DISABLE_SANDBOX_TOOLS env kill-switch (7 in-tree importers; EnvironmentConfig import restored). |
| `front/lib/model_constructors/types/models.ts` | Upstream registry (GPT-6/Gemini 3.7-3.8/Argon/Mistral-Large-4/GLM-5P3(+FLASH)/Inkling/SimulatedFailure + CUSTOM_MODEL_IDS spread) + OUR consts kept (DEEPSEEK_CHAT, GLM_5P2 — referenced by our provider mixins — CLAUDE_SONNET_4_5_20250929, and the 36-entry bedrock block). KIMI_K2P6 and ORDERED_LARGE_MODELS dropped with upstream (grep: zero importers). |
| `front/components/providers/types.ts` | Upstream (USED_MODEL_CONFIGS re-export moved to `types/assistant/models/used_model_configs`; UdayLogoSquare metas) + our bedrock/z_ai logo entries (provider_logos.tsx file kept for Bedrock/Amazon/Qwen/Nvidia letter logos) + our maker cases (amazon/qwen/nvidia/google); "zai" keeps OUR operator directive (UdayLogo, not upstream ZaiLogo). |
| `front/components/providers/model_configs.ts` | DELETED — upstream replaced this hand-list with `front/types/assistant/models/used_model_configs.ts`; ours had zero remaining importers after the re-export flip. |
| `marketing/types/assistant/models/{models,types,providers}.ts` | DELETED (3 files) — upstream deleted the whole marketing snapshot dir; repo-wide grep shows no importer (only `front/dangerfile.ts` string-list references, see Open items). Matches the concurrent packet's deletion of `marketing/lib/api/assistant/token_pricing.ts`. |
| Out-of-set: `front/types/assistant/models/bedrock.ts`, `zai.ts` | Policy 3 translation: all 37 `supportedReasoningEfforts` blocks migrated 4-key→7-key (light→low; minimal/xhigh/maximal added as false; no `light: true` existed so no semantic change; prose "ultra-light" untouched). Regional blocks already carried ap-southeast-2. |
| Out-of-set: `front/types/assistant/models/used_model_configs.ts` | Union completed: upstream's used list + our fork's models that fell out of the new catalog and were absent upstream (GEMINI_3_1_FLASH_LITE, GEMINI_3_5_FLASH, GEMINI_3_6_FLASH, FIREWORKS_DEEPSEEK_V4_PRO, FIREWORKS_KIMI_K2P6, GROK_4_5) so stored agents pinned to them still resolve for display. |

## Verification (node-free; no node_modules in this worktree)

- Exhaustiveness 139/139/139: STATIC_MODEL_IDS ↔ STATIC_MODEL_TIERS ↔
  STATIC_MODEL_SUPPORTED_REASONING_EFFORTS ↔ sdks KnownModelLLMId.
- Import graph: every symbol imported by my 16 touched files resolves to an
  export (scripted check); unused-import check clean.
- Effort consistency: all 37 bedrock/zai configs ↔ concurrent packet's mirror
  entries match exactly (none mismatches).
- Brace/paren balance identical to upstream's originals (3 false positives
  were regex literals in upstream's own text).
- Zero `dust/Dust/DUST` bytes introduced (rebrand intact; all display strings
  verified rebranded).
- Brace-level syntax only; tsgo NOT run (no node_modules — the packet runner
  must execute the front typecheck after all packets land).

## Coordination (concurrent packet in this worktree)

A sibling packet is actively editing model_tiers.ts, static_model_reasoning_efforts.ts,
token_pricing/*, lib/api/assistant/models.ts, llm/stream indexes and the model-picker
UI. Their tier/effort mirror additions (37 ids, new 7-key vocabulary) and this
packet's STATIC_MODEL_IDS/catalog were built to the same contract and verify
1:1. No file was edited by both sides.

## Open items (operator / cross-packet)

1. **sdks/js must re-add `"disable_computer_feature"`** to
   `WhitelistableFeaturesSchema` (sdks/js/src/types.ts) — the SDK file currently
   lacks it (the ours-side merge dropped it) while front re-adds the flag;
   `feature_flags_sdk_parity.ts` makes front⊆SDK a tsgo error until then. The
   other 4 custom flags are already in the SDK union.
2. **`front/dangerfile.ts` still carries the marketing-snapshot watch block**
   (MARKETING_SNAPSHOT_FILES lists the 3 deleted marketing files +
   marketing/lib/api/assistant/token_pricing.ts, deleted by the sibling
   packet). Upstream's dangerfile dropped the block; whoever owns dangerfile.ts
   should follow.
3. **sparkle**: `components/providers/types.ts` imports
   `ThinkingMachinesLogo` from @uday-tt/sparkle (upstream's export, line 118 of
   upstream's `sparkle/src/logo/platforms/index.ts`); the worktree sparkle
   index currently lacks it (AA-packet files). Needs the sparkle packet to take
   upstream's platforms index or the import will fail tsgo.
4. **Catalog is now deliberately 51 servable entries** (was ~90 in the
   placeholder merge). Any test asserting a specific unservable model's
   presence in SUPPORTED_MODEL_CONFIGS/enabled-models (upstream-era tests in
   lib/model_tiers, model picker, workspace_capabilities) may need the sibling
   packet's attention — the tier tests' catalog lookups (Sonnet 5, auto) are
   satisfied by design.
5. **UNRESOLVED (kept OURS in place): none** — no file met the
   "genuinely ambiguous" bar. The closest judgment calls, for operator
   review: (a) ap-southeast-2=false on ALL upstream-only configs (an
   alternative reading — keep upstream region rows and rely on catalog
   membership alone — was rejected as belt-and-braces beats single gate);
   (b) auto-stream ladders are my curation, not a mechanical merge — operator
   should sanity-check the Standard/Premium leads; (c) FIREWORKS glm-5p2 kept
   in-catalog marked isLegacy (upstream retired it because THEIR Fireworks host
   decommissioned it 2026-09-25; our GLM-5.2 rides Z.ai's compat endpoint, so
   it stays live here).
