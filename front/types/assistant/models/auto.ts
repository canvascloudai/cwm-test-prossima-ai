import type { WhitelistableFeature } from "../../shared/feature_flags";
import {
  CLAUDE_FABLE_5_MODEL_ID,
  CLAUDE_OPUS_5_MODEL_ID,
  CLAUDE_SONNET_4_6_MODEL_ID,
  CLAUDE_SONNET_5_MODEL_ID,
} from "./anthropic";
import { GLM47FLASH_MODEL_ID, GLM5_MODEL_ID, NOVALITE_MODEL_ID } from "./bedrock";
import { DEEPSEEK_CHAT_MODEL_ID } from "./deepseek";
import { SIMULATED_FAILURE_MODEL_ID } from "./simulated_failure_model";
import type {
  ModelProviderIdType,
  ReasoningEffort,
  StaticModelConfigurationType,
} from "./types";
import { ZAI_GLM_5P3_MODEL_ID } from "./zai";

// Auto-routing meta-models: sentinels that never name a concrete model but are
// resolved to one at message-send time by walking an ordered candidate pool (a
// "stream") and picking the first candidate available to the workspace.
export const AUTO_MODEL_ID = "auto" as const;
export const AUTO_FAST_MODEL_ID = "auto_fast" as const;
export const AUTO_COMPLEX_MODEL_ID = "auto_complex" as const;

export const MODEL_STREAM_IDS = [
  AUTO_MODEL_ID,
  AUTO_FAST_MODEL_ID,
  AUTO_COMPLEX_MODEL_ID,
] as const;
export type ModelStreamIdType = (typeof MODEL_STREAM_IDS)[number];

export function isModelStreamId(modelId: string): modelId is ModelStreamIdType {
  return MODEL_STREAM_IDS.includes(modelId as ModelStreamIdType);
}

// One candidate of a stream: a concrete model + the reasoning effort to run it
// at. Ordered by preference — the router picks the first candidate available to
// the workspace. Efforts default to each model's own default; they are only
// overridden when a stream deliberately wants a different effort (e.g. `low`
// for the Basic stream, `high` for the Premium stream).
export interface ModelStreamCandidate {
  providerId: ModelProviderIdType;
  modelId: string;
  reasoningEffort: ReasoningEffort;
  // When set, the candidate is only considered for workspaces with this flag.
  featureFlag?: WhitelistableFeature;
}

// SERVABLE-ONLY CANDIDATES: this deployment serves models through the LiteLLM
// proxy (deepseek-chat, the Bedrock lab catalog), the managed Z.ai key
// (glm-5p3) and the Z.ai-via-Fireworks rail (glm-5p2), plus the nine Claude
// models fronted by LiteLLM. Upstream's ladders name direct OpenAI / Google /
// xAI / Mistral endpoints that have no credentials here, so every candidate
// below must be reachable through one of our rails.
export const MODEL_STREAMS: Record<ModelStreamIdType, ModelStreamCandidate[]> =
  {
    // Plain `auto` spans the whole preferred catalog at each model's default
    // reasoning effort. The last candidate (Sonnet 4.6 at `low`) is the
    // Basic-tier floor so tier-capped users still resolve within the stream.
    [AUTO_MODEL_ID]: [
      // Controlled-failure rail, mirroring upstream's ladder seam: the
      // candidate carries no flag of its own because the model config is
      // already gated by `simulated_failure_model_feature`
      // (availableIfOneOf), so only flagged workspaces can ever resolve it —
      // everyone else falls through to the first servable candidate below.
      {
        providerId: "openai",
        modelId: SIMULATED_FAILURE_MODEL_ID,
        reasoningEffort: "high",
      },
      {
        providerId: "anthropic",
        modelId: CLAUDE_SONNET_5_MODEL_ID,
        reasoningEffort: "medium",
      },
      {
        providerId: "deepseek",
        modelId: DEEPSEEK_CHAT_MODEL_ID,
        reasoningEffort: "none",
      },
      {
        providerId: "bedrock",
        modelId: GLM5_MODEL_ID,
        reasoningEffort: "none",
      },
      {
        providerId: "z_ai",
        modelId: ZAI_GLM_5P3_MODEL_ID,
        reasoningEffort: "high",
      },
      {
        providerId: "anthropic",
        modelId: CLAUDE_SONNET_4_6_MODEL_ID,
        reasoningEffort: "low",
      },
    ],
    [AUTO_FAST_MODEL_ID]: [
      {
        providerId: "bedrock",
        modelId: GLM47FLASH_MODEL_ID,
        reasoningEffort: "none",
      },
      {
        providerId: "bedrock",
        modelId: NOVALITE_MODEL_ID,
        reasoningEffort: "none",
      },
      {
        providerId: "deepseek",
        modelId: DEEPSEEK_CHAT_MODEL_ID,
        reasoningEffort: "none",
      },
    ],
    [AUTO_COMPLEX_MODEL_ID]: [
      {
        providerId: "anthropic",
        modelId: CLAUDE_OPUS_5_MODEL_ID,
        reasoningEffort: "medium",
      },
      {
        providerId: "anthropic",
        modelId: CLAUDE_FABLE_5_MODEL_ID,
        reasoningEffort: "high",
      },
      {
        providerId: "z_ai",
        modelId: ZAI_GLM_5P3_MODEL_ID,
        reasoningEffort: "high",
      },
      // Basic-tier floor
      {
        providerId: "deepseek",
        modelId: DEEPSEEK_CHAT_MODEL_ID,
        reasoningEffort: "none",
      },
    ],
  };

// All fields other than the ids are placeholders to satisfy
// StaticModelConfigurationType: a meta-model is dynamically routed to a real
// model before it is ever used to run a completion.
function makeMetaModelConfig(
  id: ModelStreamIdType,
  { displayName, description }: { displayName: string; description: string }
): StaticModelConfigurationType {
  return {
    providerId: id,
    modelId: id,
    displayName,
    description,
    shortDescription: description,
    contextSize: 1_000_000,
    recommendedTopK: 64,
    recommendedExhaustiveTopK: 64,
    largeModel: true,
    isLegacy: false,
    isLatest: true,
    generationTokensCount: 64_000,
    supportsVision: false,
    supportedReasoningEfforts: {
      none: true,
      minimal: false,
      low: false,
      medium: false,
      high: false,
      xhigh: false,
      maximal: false,
    },
    defaultReasoningEffort: "none",
    supportsResponseFormat: false,
    tokenizer: { type: "tiktoken", base: "o200k_base" },
    regionalAvailability: {
      "us-central1": true,
      "ap-southeast-2": true,
      "europe-west1": true,
    },
  };
}

export const AUTO_MODEL_CONFIG: StaticModelConfigurationType =
  makeMetaModelConfig(AUTO_MODEL_ID, {
    displayName: "Standard",
    description: "Best for most",
  });

export const AUTO_FAST_MODEL_CONFIG: StaticModelConfigurationType =
  makeMetaModelConfig(AUTO_FAST_MODEL_ID, {
    displayName: "Basic",
    description: "Quick, low cost",
  });

export const AUTO_COMPLEX_MODEL_CONFIG: StaticModelConfigurationType =
  makeMetaModelConfig(AUTO_COMPLEX_MODEL_ID, {
    displayName: "Premium",
    description: "Slower, most capable",
  });
