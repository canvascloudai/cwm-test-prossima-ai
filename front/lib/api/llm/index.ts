import { getWhitelistedProviders } from "@app/lib/api/assistant/models";
import config from "@app/lib/api/config";
import type { LLM } from "@app/lib/api/llm/llm";
import {
  BatchEndpointTransition,
  NoopStreamTransition,
  StreamEndpointTransition,
} from "@app/lib/api/llm/transitionLLM";
import type { LLMParameters } from "@app/lib/api/llm/types/options";
import { config as multiRegionsConfig } from "@app/lib/api/regions/config";
import type { Authenticator } from "@app/lib/auth";
import type { UdayBatchEndpointConstructor } from "@app/lib/llms/batch/uday_batch_endpoint";
import type { UdayStreamEndpointConstructor } from "@app/lib/llms/stream/uday_stream_endpoint";
import type {
  EndpointConfig,
  ValueFilter,
  Where,
} from "@app/lib/llms/types/filter";
import { FIREWORKS_MODEL_PREFIX } from "@app/lib/model_constructors/providers/fireworks/constants";
import {
  AGENT_PLATFORM_HOST,
  GOOGLE_AI_STUDIO_HOST,
} from "@app/lib/model_constructors/types/hosts";
import type { Lab } from "@app/lib/model_constructors/types/labs";
import type { Model } from "@app/lib/model_constructors/types/models";
import { isModel, NOOP_MODEL } from "@app/lib/model_constructors/types/models";
import type { Region } from "@app/lib/model_constructors/types/regions";
import { EUROPE } from "@app/lib/model_constructors/types/regions";
import { CUSTOM_MODEL_IDS } from "@app/types/assistant/models/custom_models.generated";
import { SUPPORTED_MODEL_CONFIGS } from "@app/types/assistant/models/models";
import type {
  ModelIdType,
  WhitelistableModelMakerIdType,
} from "@app/types/assistant/models/types";
import type { LLMCredentialsType } from "@app/types/provider_credential";
import compact from "lodash/compact";

// EAP (Early Access Program) models are served through a dedicated Anthropic
// workspace key (ANTHROPIC_EAP_API_KEY) rather than the workspace's
// Uday-managed / BYOK credentials.
//
// Invariant: the env key must be set before any model opts into `useEapKey`
// (see deploy plan). We throw rather than degrade to "unsupported" so the
// misconfiguration is loud instead of silently falling back to the standard key.
function withEapAnthropicKey(
  modelId: ModelIdType,
  credentials: LLMCredentialsType
): LLMCredentialsType {
  // Reaching this with BYOK credentials means an EAP endpoint escaped
  // `getWorkspaceFilter`; the EAP key is Uday's, so fail loudly instead of
  // billing Uday's Anthropic org for a BYOK workspace.
  if (credentials.UDAY_BYOK === "true") {
    throw new Error(
      `Model ${modelId} requires the Uday-owned EAP Anthropic key and must not be reachable by a BYOK workspace.`
    );
  }

  const eapApiKey = config.getAnthropicEapApiKey();
  if (!eapApiKey) {
    throw new Error(
      `ANTHROPIC_EAP_API_KEY is not configured but model ${modelId} requires the EAP Anthropic key.`
    );
  }
  return { ...credentials, ANTHROPIC_API_KEY: eapApiKey };
}

const EAP_MODELS = compact(
  SUPPORTED_MODEL_CONFIGS.filter(({ useEapKey }) => useEapKey).map(
    ({ modelId }) => legacyModelIdToModel(modelId)
  )
);

// Custom models are test models that run on Uday's keys, whichever one they use.
const BYOK_EXCLUDED_MODELS: Model[] = [...EAP_MODELS, ...CUSTOM_MODEL_IDS];

function getRegionFilter(auth: Authenticator): ValueFilter<Region> | undefined {
  const udayRegion = multiRegionsConfig.getCurrentRegion();

  const regionalModelsOnly = auth.getNonNullableWorkspace().regionalModelsOnly;
  // The regional-models endpoint restriction exists for the EU deployment
  // (regionalModelsOnly workspaces served by EUROPE-registry endpoints only).
  // Every other region — the AWS single-region deployment included — is
  // unrestricted, exactly as us-central1 always was.
  if (udayRegion !== "europe-west1" || !regionalModelsOnly) {
    return undefined;
  }

  return { eq: EUROPE };
}

function getWhitelistedMakerIds(
  auth: Authenticator
): WhitelistableModelMakerIdType[] {
  // Overlay semantics (Uday BYOK): no BYOK-providers-only intersection —
  // `getWhitelistedProviders` already applies the overlay (stored customer
  // keys OR a staged platform-managed key), so platform models
  // (bedrock/z_ai/...) stay routable on BYOK workspaces.
  return [...getWhitelistedProviders(auth)];
}

const MAKER_ID_TO_LAB: Record<WhitelistableModelMakerIdType, Lab | null> = {
  openai: "openai",
  anthropic: "anthropic",
  mistral: "mistral",
  google_ai_studio: "google",
  deepseek: "deepseek",
  xai: "xai",
  noop: "noop",
  auto: null,
  auto_fast: null,
  auto_complex: null,
  zai: "z_ai",
  // The z_ai lab is shared by the direct Z.ai endpoints (this provider) and
  // the Fireworks-hosted GLM-5.2 endpoint, so whitelisting either maker id
  // surfaces both.
  z_ai: "z_ai",
  moonshot: "moonshot_ai",
  // No MiniMax endpoint exists.
  minimax: null,
  thinking_machines: "thinking_machines",
  // This fork attributes every Bedrock-hosted endpoint (the whole LiteLLM
  // Bedrock fleet) to the single `bedrock` lab rather than per-maker labs,
  // so the `amazon` maker id is the whitelist key for that fleet.
  amazon: "bedrock",
  // No endpoint carries a qwen or nvidia lab today (Qwen-on-Bedrock models
  // are `bedrock`-lab, surfaced via `amazon`).
  qwen: null,
  nvidia: null,
  google: "google",
};

/**
 * @cc [owner:pmilliotte,label:security;product] endpoints-gated-on-lab-only
 * The whitelist MUST select endpoints by `lab` alone: an endpoint's `host` MUST
 * NOT grant or deny it. GLM-5.3 is gated on Z.ai both on Fireworks and on
 * Mistral in the EU.
 */
function getLabFilter(
  makerIds: WhitelistableModelMakerIdType[]
): Where<EndpointConfig> {
  return {
    lab: { in: compact(makerIds.map((id) => MAKER_ID_TO_LAB[id])) },
  };
}

// Temporary helper while we have both systems
/**
 * @cc [owner:pmilliotte,label:security;product] byok-never-routes-to-uday-hosted-inference
 * A workspace on a BYOK plan (`plan.isByok`) must only reach endpoints served by the model lab's
 * own API, using the credentials the workspace provided. Endpoints hosted on Uday's infrastructure
 * — `agent-platform` (Vertex, keyed by `AGENT_PLATFORM_PROJECT_ID`) today — must be filtered out
 * here, not merely made unreachable by an endpoint's `endpointFilter`: plan and feature-flag
 * conditions can change, the BYOK guarantee cannot.
 *
 * Any new Uday-hosted `Host` value must be added to that exclusion, and every model reachable by a
 * BYOK workspace must keep at least one lab-hosted endpoint.
 */
/**
 * @cc [owner:pmilliotte,label:security;product] eap-models-are-never-byok-reachable
 * A model whose config carries `useEapKey` is served from Uday's own Anthropic EAP organization, on
 * Uday's key. This filter must leave a BYOK workspace no endpoint for such a model, and must derive
 * the exclusion from `useEapKey` itself so a newly flagged model is covered without a second edit.
 * `isModelAvailable` must reject it too, so it never reaches the model picker.
 *
 * The `UDAY_BYOK` check in `withEapAnthropicKey` is a backstop, not the guarantee: it turns a leak
 * into an error instead of a request billed to Uday's Anthropic organization.
 */
/**
 * @cc [owner:pmilliotte,label:security;product] custom-models-are-never-byok-reachable
 * A custom model (generated from the infra custom-models config) must leave a BYOK workspace no
 * endpoint, whether or not it carries `useEapKey`: it is a test model served on Uday's keys.
 * `isModelAvailable` must reject it too.
 */
export function getWorkspaceFilter(auth: Authenticator): Where<EndpointConfig> {
  const byok = auth.getNonNullablePlan().isByok;
  const makerIds = getWhitelistedMakerIds(auth);

  return {
    ...getLabFilter(makerIds),
    region: getRegionFilter(auth),
    // Conversely we route all non-byok gemini requests to agent platform.
    ...(byok
      ? {
          not: {
            or: [
              { host: { eq: AGENT_PLATFORM_HOST } },
              { model: { in: BYOK_EXCLUDED_MODELS } },
            ],
          },
        }
      : { not: { host: { eq: GOOGLE_AI_STUDIO_HOST } } }),
  };
}

// Maps a legacy `ModelIdType` (Fireworks ids still carry the
// `accounts/fireworks/models/` prefix) to the bare `Model` id the router keys
// endpoints by. Returns null for unknown ids.
export function legacyModelIdToModel(modelId: string): Model | null {
  const bare = modelId.startsWith(FIREWORKS_MODEL_PREFIX)
    ? modelId.slice(FIREWORKS_MODEL_PREFIX.length)
    : modelId;

  return isModel(bare) ? bare : null;
}

export function getStreamLLM(
  auth: Authenticator,
  llmParameters: LLMParameters<UdayStreamEndpointConstructor>
): LLM<UdayStreamEndpointConstructor> | null {
  const endpoint = llmParameters.modelInfo.endpoint;

  // The noop model needs a dedicated transition to preserve its static-response
  // and simulated-credit behaviors, which the generic transition drops.
  if (endpoint.model === NOOP_MODEL) {
    return new NoopStreamTransition(auth, llmParameters, endpoint);
  }

  const modelConfig = llmParameters.modelInfo.endpoint.modelConfig;
  const credentials = modelConfig?.useEapKey
    ? withEapAnthropicKey(modelConfig.modelId, llmParameters.credentials)
    : llmParameters.credentials;

  return new StreamEndpointTransition(
    auth,
    { ...llmParameters, credentials },
    endpoint
  );
}

export async function getBatchLLM(
  auth: Authenticator,
  llmParameters: LLMParameters<UdayBatchEndpointConstructor>
): Promise<LLM | null> {
  const endpoint = llmParameters.modelInfo.endpoint;

  return new BatchEndpointTransition(auth, llmParameters, endpoint);
}
