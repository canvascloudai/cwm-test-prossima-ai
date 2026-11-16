import { refreshDegradedModelIds } from "@app/lib/api/assistant/degraded_models";
import { pickPreferredLargeModel } from "@app/lib/api/assistant/model_preferences";
import {
  getFastestWhitelistedModel,
  getSmallWhitelistedModel,
  getWhitelistedProviders,
} from "@app/lib/api/assistant/models";
import { resolveModel } from "@app/lib/api/assistant/resolve_model";
import { SIMULATED_FAILURE_MODEL_ENDPOINT } from "@app/lib/api/llm/simulated_failure_model";
import { Authenticator } from "@app/lib/auth";
import { setWorkspaceMaxAllowedTierName } from "@app/lib/model_tiers/allowed_tiers";
import * as enabledModels from "@app/lib/model_tiers/enabled_models";
import { AgentResource } from "@app/lib/resources/agent_resource";
import { ModelDegradationResource } from "@app/lib/resources/model_degradation_resource";
import { ProviderCredentialResource } from "@app/lib/resources/provider_credential_resource";
import { FeatureFlagFactory } from "@app/tests/utils/FeatureFlagFactory";
import { GroupFactory } from "@app/tests/utils/GroupFactory";
import { ModelDegradationFactory } from "@app/tests/utils/ModelDegradationFactory";
import { WorkspaceFactory } from "@app/tests/utils/WorkspaceFactory";
import type { LightAgentConfigurationType } from "@app/types/assistant/agent";
import { GLOBAL_AGENTS_SID } from "@app/types/assistant/assistant";
import {
  CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
  CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG,
  CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG,
} from "@app/types/assistant/models/anthropic";
import { AUTO_MODEL_ID } from "@app/types/assistant/models/auto";
import { getTierForModel } from "@app/types/assistant/models/model_tiers";
import {
  GPT_5_4_MINI_MODEL_CONFIG,
  GPT_5_5_MODEL_CONFIG,
} from "@app/types/assistant/models/openai";
import { WHITELISTABLE_MODEL_MAKER_IDS } from "@app/types/assistant/models/providers";
import { SIMULATED_FAILURE_MODEL_CONFIG } from "@app/types/assistant/models/simulated_failure_model";
import type {
  ModelConfigurationType,
  ModelIdType,
  ModelProviderIdType,
  ReasoningEffort,
} from "@app/types/assistant/models/types";
import {
  GROK_4_5_MODEL_CONFIG,
  GROK_4_7_MODEL_CONFIG,
  GROK_4_MODEL_CONFIG,
} from "@app/types/assistant/models/xai";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@app/lib/resources/provider_credential_resource");

function mockCredentials(
  credentials: Array<{
    providerId: ModelProviderIdType;
    isHealthy: boolean;
  }>
) {
  const health = Object.fromEntries(
    credentials.map((c) => [c.providerId, c.isHealthy])
  ) as Partial<Record<ModelProviderIdType, boolean>>;

  vi.mocked(
    ProviderCredentialResource.fetchProvidersHealthByWorkspaceId
  ).mockResolvedValue(health);
}

describe("getWhitelistedProviders", () => {
  it("returns all makers including noop when whiteListedProviders is null", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(WHITELISTABLE_MODEL_MAKER_IDS));
  });

  it("returns only whitelisted makers plus noop", async () => {
    const workspace = await WorkspaceFactory.basic({
      whiteListedProviders: ["anthropic"],
    });
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["anthropic", "noop"]));
  });

  // Overlay semantics (ours): only healthy stored keys count as configured —
  // an invalid key cannot serve, so it must not surface the maker (the
  // platform floor may still surface makers whose serving key is staged).
  it("BYOK: only includes makers with healthy stored keys plus noop", async () => {
    const workspace = await WorkspaceFactory.byok();
    mockCredentials([
      { providerId: "openai", isHealthy: true },
      { providerId: "anthropic", isHealthy: false },
    ]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["openai", "noop"]));
  });

  it("BYOK: a healthy z_ai key surfaces the zai maker", async () => {
    const workspace = await WorkspaceFactory.byok();
    mockCredentials([{ providerId: "z_ai", isHealthy: true }]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["zai", "noop"]));
  });

  it("BYOK: an invalid (unhealthy) z_ai key does not count as configured", async () => {
    const workspace = await WorkspaceFactory.byok();
    mockCredentials([{ providerId: "z_ai", isHealthy: false }]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["noop"]));
  });

  it("BYOK + restricted whitelist: healthy key for non-whitelisted maker is ignored", async () => {
    const workspace = await WorkspaceFactory.byok({
      whiteListedProviders: ["anthropic"],
    });
    mockCredentials([
      { providerId: "openai", isHealthy: true },
      { providerId: "anthropic", isHealthy: true },
    ]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["anthropic", "noop"]));
  });

  it("BYOK + no keys and no staged platform keys: only noop is whitelisted", async () => {
    const workspace = await WorkspaceFactory.byok();
    mockCredentials([]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    expect(providers).toEqual(new Set(["noop"]));
  });

  // Staged-env test comes last in this describe:
  // EnvironmentConfig.getOptionalEnvVariable caches truthy values for the
  // worker's lifetime, so every later getWhitelistedProviders call would
  // also see the staged key.
  it("BYOK + no keys: platform-managed makers stay visible when their serving key is staged", async () => {
    vi.stubEnv("UDAY_MANAGED_LITELLM_API_KEY", "test-litellm-master-key");
    const workspace = await WorkspaceFactory.byok();
    mockCredentials([]);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const providers = getWhitelistedProviders(auth);
    // bedrock AND deepseek ride the LiteLLM proxy master key in this
    // deployment (deepseek-chat is served by the litellm-hosted endpoint,
    // not a direct UDAY_MANAGED_DEEPSEEK_API_KEY). The whitelist is
    // maker-based: the two managed hosts surface the makers of the models
    // they serve (GLM -> zai, Nova -> amazon, gpt-oss -> openai, ...) plus
    // deepseek itself — asserted by membership rather than full equality so
    // adding a hosted model cannot break this test.
    expect(providers).toContain("zai");
    expect(providers).toContain("amazon");
    expect(providers).toContain("deepseek");
    expect(providers).toContain("noop");
    // Makers with no staged serving path stay out. NOTE: mistral IS surfaced
    // here — the Bedrock lab catalog hosts Mistral models (Mistral 7B
    // Instruct, Magistral, Ministral, ...) on the same LiteLLM rail, so the
    // mistral MAKER rides the staged bedrock key; only direct-provider
    // makers without any hosted config stay out.
    expect(providers).not.toContain("anthropic");
    expect(providers).not.toContain("xai");
    expect(providers).not.toContain("google_ai_studio");
    expect(providers).not.toContain("thinking_machines");
  });
});

// `resolveModel` only reads the agent's `sId` and model: a code-defined resource carries exactly
// the configured model, without database rows.
function makeAgent(
  auth: Authenticator,
  options: {
    providerId: ModelProviderIdType;
    modelId: ModelIdType;
    reasoningEffort?: ReasoningEffort;
    sId?: string;
  }
): AgentResource {
  return AgentResource.fromGlobalAgent(auth, {
    ...makeAgentConfiguration(options),
    instructionsHtml: null,
    actions: [],
  });
}

function makeAgentConfiguration({
  providerId,
  modelId,
  reasoningEffort,
  sId = GLOBAL_AGENTS_SID.UDAY,
}: {
  providerId: ModelProviderIdType;
  modelId: ModelIdType;
  reasoningEffort?: ReasoningEffort;
  sId?: string;
}): LightAgentConfigurationType {
  return {
    id: 1,
    agentModelId: 1,
    versionCreatedAt: null,
    sId,
    version: 0,
    versionAuthorId: null,
    instructions: null,
    model: {
      providerId,
      modelId,
      temperature: 0,
      reasoningEffort,
    },
    status: "active",
    scope: "visible",
    userFavorite: false,
    name: "Test Agent",
    description: "Test Agent",
    pictureUrl: "",
    maxStepsPerRun: 8,
    tags: [],
    templateId: null,
    requestedGroupIds: [],
    requestedSpaceIds: [],
    canRead: true,
    canEdit: false,
  };
}

describe("resolveModel", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the user's enabled selection and marks resolution as user", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    // Servable adaptation: upstream's fixture pinned GPT-5.5 (openai), which
    // this deployment cannot serve (no OpenAI credential; the config is out
    // of the servable-only SUPPORTED_MODEL_CONFIGS), so the resolution would
    // fall through to the agent's model. Sonnet 5 rides the LiteLLM proxy and
    // resolves as a first-class user selection.
    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      selection: {
        providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      },
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(modelResolutionMethod).toBe("user");
    expect(resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.defaultReasoningEffort,
    });
  });

  it("uses the agent model when no selection is provided", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(modelResolutionMethod).toBe("agent");
    expect(resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort:
        CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.defaultReasoningEffort,
    });
  });

  it("honors a supported reasoning effort configured on the agent", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    // Servable adaptation of upstream's GPT-5.6 Luna `high` fixture: Sonnet 5
    // (LiteLLM-served) supports `high` and is in the servable catalog.
    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
        reasoningEffort: "high",
      }),
      featureFlags: [],
    });

    expect(modelResolutionMethod).toBe("agent");
    expect(resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort: "high",
    });
  });

  it("falls back to the model default for an unsupported agent effort", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    // Servable adaptation of upstream's GPT-5 `none` fixture: Sonnet 5 does
    // not support `minimal`, so the unsupported effort falls back to the
    // model's default.
    const { resolvedModel } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
        reasoningEffort: "minimal",
      }),
      featureFlags: [],
    });

    expect(resolvedModel.reasoningEffort).toBe(
      CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.defaultReasoningEffort
    );
  });

  it("falls back to the highest allowed effort when the model default is above the member's tiers", async () => {
    const workspace = await WorkspaceFactory.basic();
    await GroupFactory.defaults(workspace);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
    await setWorkspaceMaxAllowedTierName(auth, "balanced");

    // Servable adaptation: Sonnet 5 defaults to `high` (premium tier); under a
    // balanced cap the highest allowed effort is `medium` (balanced).
    const { resolvedModel } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(resolvedModel.reasoningEffort).toBe("medium");
  });

  it("honors a supported reasoning effort from the selection", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const { resolvedModel } = await resolveModel(auth, {
      selection: {
        providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
        reasoningEffort: "high",
      },
      agent: makeAgent(auth, {
        providerId: GPT_5_5_MODEL_CONFIG.providerId,
        modelId: GPT_5_5_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(resolvedModel.reasoningEffort).toBe("high");
  });

  it("falls back to the model default when the selection pins an unsupported reasoning effort", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    // Servable adaptation of upstream's GPT-5 `none` selection fixture: a
    // Sonnet 5 selection pinning `minimal` (unsupported) falls back to the
    // model's default.
    const { resolvedModel } = await resolveModel(auth, {
      selection: {
        providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
        reasoningEffort: "minimal",
      },
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(resolvedModel.reasoningEffort).toBe(
      CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.defaultReasoningEffort
    );
  });

  it("resolves an auto agent configuration to a concrete model", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const resolveStreamModelSpy = vi.spyOn(enabledModels, "resolveStreamModel");

    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: AUTO_MODEL_ID,
        modelId: AUTO_MODEL_ID,
      }),
      featureFlags: [],
    });

    // `auto` is a stream like `auto_fast` / `auto_complex`: it routes through
    // resolveStreamModel and resolves to its first available candidate. In
    // this deployment's servable-only ladder (MODEL_STREAMS in
    // types/assistant/models/auto.ts) that is Sonnet 5 at `medium` — upstream
    // expects GPT-5.6 Luna at `high`, but no OpenAI endpoint exists here (the
    // 2026-10-13 unservable-resolution outage class).
    expect(resolveStreamModelSpy).toHaveBeenCalledWith(
      expect.any(Array),
      AUTO_MODEL_ID,
      expect.any(Set),
      []
    );
    expect(modelResolutionMethod).toBe("auto");
    expect(resolvedModel.modelId).not.toBe(AUTO_MODEL_ID);
    expect(resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort: "medium",
    });
  });

  it("prefers the synthetic fallback model only for allowlisted workspaces", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
    await FeatureFlagFactory.basic(auth, "simulated_failure_model_feature");

    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: AUTO_MODEL_ID,
        modelId: AUTO_MODEL_ID,
      }),
      featureFlags: ["simulated_failure_model_feature"],
    });

    expect(modelResolutionMethod).toBe(AUTO_MODEL_ID);
    expect(resolvedModel).toEqual({
      providerId: SIMULATED_FAILURE_MODEL_CONFIG.providerId,
      modelId: SIMULATED_FAILURE_MODEL_CONFIG.modelId,
      reasoningEffort: "high",
    });
  });

  it("routes the auto stream around a degradation lease", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
    await FeatureFlagFactory.basic(auth, "simulated_failure_model_feature");
    await ModelDegradationFactory.degraded(SIMULATED_FAILURE_MODEL_ENDPOINT, {
      expiresAt: new Date(Date.now() + 20 * 60 * 1000),
    });
    await refreshDegradedModelIds();

    try {
      const resolved = await resolveModel(auth, {
        agent: makeAgent(auth, {
          providerId: AUTO_MODEL_ID,
          modelId: AUTO_MODEL_ID,
        }),
        featureFlags: ["simulated_failure_model_feature"],
      });
      expect(resolved.resolvedModel.modelId).toBe(
        CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId
      );
    } finally {
      await ModelDegradationResource.updateDegradedEndpoints([
        { ...SIMULATED_FAILURE_MODEL_ENDPOINT, degraded: false },
      ]);
      await refreshDegradedModelIds();
    }
  });

  it("resolves the sidekick's auto stream above the member's tier cap", async () => {
    const workspace = await WorkspaceFactory.basic();
    await GroupFactory.defaults(workspace);
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
    await setWorkspaceMaxAllowedTierName(auth, "cost_efficient");

    // A regular agent on `auto` stays within the workspace's Basic cap.
    const regular = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: AUTO_MODEL_ID,
        modelId: AUTO_MODEL_ID,
      }),
      featureFlags: [],
    });
    expect(
      getTierForModel(
        regular.resolvedModel.modelId,
        regular.resolvedModel.reasoningEffort
      )
    ).toBe("cost_efficient");

    // The sidekick ignores the cap and resolves to the stream's first
    // servable candidate (Sonnet 5 at `medium`, balanced — within the
    // sidekick's tier override; upstream expects GPT-5.6 Luna at `high`,
    // unservable here).
    const sidekick = await resolveModel(auth, {
      agent: makeAgent(auth, {
        providerId: AUTO_MODEL_ID,
        modelId: AUTO_MODEL_ID,
        sId: GLOBAL_AGENTS_SID.SIDEKICK,
      }),
      featureFlags: [],
    });
    expect(sidekick.modelResolutionMethod).toBe(AUTO_MODEL_ID);
    expect(sidekick.resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort: "medium",
    });
  });

  it("resolves an auto user selection to a concrete model", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const resolveStreamModelSpy = vi.spyOn(enabledModels, "resolveStreamModel");

    const { resolvedModel, modelResolutionMethod } = await resolveModel(auth, {
      selection: {
        providerId: AUTO_MODEL_ID,
        modelId: AUTO_MODEL_ID,
      },
      agent: makeAgent(auth, {
        providerId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.providerId,
        modelId: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG.modelId,
      }),
      featureFlags: [],
    });

    expect(resolveStreamModelSpy).toHaveBeenCalledWith(
      expect.any(Array),
      AUTO_MODEL_ID,
      expect.any(Set),
      []
    );
    expect(modelResolutionMethod).toBe("auto");
    expect(resolvedModel.modelId).not.toBe(AUTO_MODEL_ID);
    expect(resolvedModel).toEqual({
      providerId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.providerId,
      modelId: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG.modelId,
      reasoningEffort: "medium",
    });
  });
});

describe("getFastestWhitelistedModel / getSmallWhitelistedModel", () => {
  // The rationale for "servable" lives on ORDERED_FAST_MODEL_CONFIGS in
  // models.ts; here we only lock the seam: the resolved picks must come from
  // providers this deployment actually serves through the LiteLLM proxy.
  // (Failed live as "Unable to generate a schedule" for every schedule-form
  // input when the lists resolved to unstaged native providers.)
  const SERVABLE_PROVIDERS = new Set<ModelProviderIdType>([
    "bedrock",
    "deepseek",
  ]);

  it("resolves the fast pick to a servable provider", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const fast = getFastestWhitelistedModel(auth);
    if (!fast) {
      throw new Error("getFastestWhitelistedModel returned null");
    }
    expect(SERVABLE_PROVIDERS.has(fast.providerId)).toBe(true);
  });

  it("resolves the small pick to a servable provider", async () => {
    const workspace = await WorkspaceFactory.basic();
    const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);

    const small = getSmallWhitelistedModel(auth);
    if (!small) {
      throw new Error("getSmallWhitelistedModel returned null");
    }
    expect(SERVABLE_PROVIDERS.has(small.providerId)).toBe(true);
  });
});

describe("pickPreferredLargeModel", () => {
  it("prefers Grok 4.7 over previous Grok models", () => {
    const selected = pickPreferredLargeModel([
      GROK_4_MODEL_CONFIG,
      GROK_4_5_MODEL_CONFIG,
      GROK_4_7_MODEL_CONFIG,
    ]);

    expect(selected.modelId).toBe(GROK_4_7_MODEL_CONFIG.modelId);
  });

  it("picks the first model in the preferred order", () => {
    const selected = pickPreferredLargeModel([
      GPT_5_5_MODEL_CONFIG,
      CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG,
    ]);

    expect(selected.modelId).toBe(
      CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG.modelId
    );
  });

  it("falls back to any large model when no preferred model is available", () => {
    const selected = pickPreferredLargeModel([GPT_5_5_MODEL_CONFIG]);

    expect(selected.modelId).toBe(GPT_5_5_MODEL_CONFIG.modelId);
  });

  it("prefers Sonnet 5.5 as the cost-effective pick under a cost_efficient cap", () => {
    // Under a cost_efficient tier cap, Sonnet 5.5 (at low reasoning) remains
    // the preferred selectable model over other cost-effective options.
    const selected = pickPreferredLargeModel([
      GPT_5_4_MINI_MODEL_CONFIG,
      CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG,
    ]);

    expect(selected.modelId).toBe(
      CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG.modelId
    );
  });

  it("falls back to the hardcoded default when no models are available", () => {
    const models: ModelConfigurationType[] = [];
    const selected = pickPreferredLargeModel(models);

    expect(selected.modelId).toBe(
      CLAUDE_SONNET_5_5_DEFAULT_MODEL_CONFIG.modelId
    );
  });
});
