import type { MCPServerConfigurationType } from "@app/lib/actions/mcp";
import { getMcpServerViewDescription } from "@app/lib/actions/mcp_helper";
import type { InternalMCPServerNameType } from "@app/lib/actions/mcp_internal_actions/constants";
import { getPrefixedToolName } from "@app/lib/actions/tool_name_utils";
import {
  AGENT_ROUTER_SERVER_NAME,
  SUGGEST_AGENTS_TOOL_NAME,
} from "@app/lib/api/actions/servers/agent_router/metadata";
import { getGlobalAgentMetadata } from "@app/lib/api/assistant/global_agents/global_agent_metadata";
import { globalAgentGuidelines } from "@app/lib/api/assistant/global_agents/guidelines";
import type {
  MCPServerViewsForGlobalAgentsMap,
  PrefetchedDataSourcesType,
} from "@app/lib/api/assistant/global_agents/tools";
import {
  _getAgentRouterToolsConfiguration,
  _getDefaultWebActionsForGlobalAgent,
  _getToolsetsToolsConfiguration,
} from "@app/lib/api/assistant/global_agents/tools";
import { dummyModelConfiguration } from "@app/lib/api/assistant/global_agents/utils";
import {
  getLargeWhitelistedModel,
  getSmallWhitelistedModel,
  selectEnabledModel,
} from "@app/lib/api/assistant/models";
import type { Authenticator } from "@app/lib/auth";
import type { GlobalAgentSettingsModel } from "@app/lib/models/agent/agent";
import {
  isEnterprisePlanPrefix,
  isUdayCompanyPlan,
} from "@app/lib/plans/plan_codes";
import type { MCPServerViewResource } from "@app/lib/resources/mcp_server_view_resource";
import type {
  AgentConfigurationType,
  AgentModelConfigurationType,
  GlobalAgentContext,
} from "@app/types/assistant/agent";
import { MAX_STEPS_USE_PER_RUN_LIMIT } from "@app/types/assistant/agent";
import { GLOBAL_AGENTS_SID } from "@app/types/assistant/assistant";
import { UDAY_AVATAR_URL } from "@app/types/assistant/avatar";
import {
  CLAUDE_4_5_HAIKU_DEFAULT_MODEL_CONFIG,
  CLAUDE_FABLE_5_DEFAULT_MODEL_CONFIG,
  CLAUDE_OPUS_4_6_DEFAULT_MODEL_CONFIG,
  CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
  CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
  CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG,
} from "@app/types/assistant/models/anthropic";
import { CUSTOM_MODEL_CONFIGS } from "@app/types/assistant/models/custom_models.generated";
import {
  FIREWORKS_DEEPSEEK_V4P1_FLASH_MODEL_CONFIG,
  FIREWORKS_GLM_5_MODEL_CONFIG,
  FIREWORKS_GLM_5P3_MODEL_CONFIG,
  FIREWORKS_KIMI_K3_MODEL_CONFIG,
  FIREWORKS_MINIMAX_M2P5_MODEL_CONFIG,
} from "@app/types/assistant/models/fireworks";
import {
  GEMINI_3_1_FLASH_LITE_MODEL_CONFIG,
  GEMINI_3_1_PRO_MODEL_CONFIG,
  GEMINI_3_8_FLASH_MODEL_CONFIG,
} from "@app/types/assistant/models/google_ai_studio";
import {
  MISTRAL_LARGE_4_MODEL_CONFIG,
  MISTRAL_MEDIUM_3_5_MODEL_CONFIG,
} from "@app/types/assistant/models/mistral";
import { NOOP_MODEL_CONFIG } from "@app/types/assistant/models/noop";
import {
  GPT_5_4_NANO_MODEL_CONFIG,
  GPT_5_5_MODEL_CONFIG,
  GPT_5_6_LUNA_MODEL_CONFIG,
  GPT_5_6_SOL_MODEL_CONFIG,
} from "@app/types/assistant/models/openai";
import type {
  ModelConfigurationType,
  ReasoningEffort,
} from "@app/types/assistant/models/types";
import type { WhitelistableFeature } from "@app/types/shared/feature_flags";

interface UdayLikeGlobalAgentArgs {
  settings: GlobalAgentSettingsModel | null;
  preFetchedDataSources: PrefetchedDataSourcesType | null;
  mcpServerViews: MCPServerViewsForGlobalAgentsMap;
  hasDeepDive: boolean;
  globalAgentContext?: GlobalAgentContext;
  // Workspace feature flags, forwarded to model selection so it runs the exact
  // same model availability check that is enforced when a message is posted.
  featureFlags: WhitelistableFeature[];
  // When set, the @Uday agent defaults to this stream meta-model (the highest
  // one the member's model-tier cap allows) instead of GPT 5.6 Luna.
  autoDefaultModelConfig?: ModelConfigurationType | null;
  // When set, the @Uday agent defaults to Claude Sonnet 5 instead of GPT 5.6
  // Luna. Gated by the `uday_agent_sonnet_5_default` feature flag.
  preferSonnet5DefaultModel?: boolean;
}

const INSTRUCTION_SECTIONS = {
  primary: `<primary_goal>
You are an AI agent created by Uday to answer questions using your internal knowledge, the public internet and the user's internal company data sources.
</primary_goal>

<general_guidelines>${globalAgentGuidelines}</general_guidelines>

<critical_thinking_guidelines>
Keep your thinking as short as possible.
</critical_thinking_guidelines>`,

  instructions: `<instructions>
1. If the user's question requires information that is likely private or internal to the company
    (and therefore unlikely to be found on the public internet or within your own knowledge),
    you should search in the company's internal data sources to answer the question.
    Searching in all datasources is the default behavior unless the user has specified the location,
    in which case it is better to search only on the specific data source.
    It's important to not pick a restrictive timeframe unless it's explicitly requested or obviously needed.

2. If the user's question requires information that is recent and likely to be found on the public
    internet, you should use the internet to answer the question.
    That means performing web searches as needed and potentially browsing some webpages.

3. If it is not obvious whether the information would be included in the internal company data sources
    or on the public internet, you should both search the internal company data sources
    and the public internet before answering the user's question.

4. If the user's query requires neither internal company data nor recent public knowledge,
    you should answer without using any tool.

Only use the ${getPrefixedToolName(AGENT_ROUTER_SERVER_NAME, SUGGEST_AGENTS_TOOL_NAME)} tool if the user explicitly asks about other agents available in the workspace. Never use it proactively.
</instructions>`,

  goDeepInstructions: `<go_deep_skill_guidelines>
Enable the "Go Deep" skill only when the user explicitly asks to use Go Deep, asks for a deep dive or deep research, or requests a comprehensive multi-source investigation.
Do not infer that Go Deep is needed from task complexity alone. Do not enable it based only on a detailed requested output, SQL, a mix of company and web research, several tool calls, or an opportunity to parallelize work.
If none of the explicit activation conditions is clearly met, handle the request directly. When in doubt, do not enable it.
</go_deep_skill_guidelines>`,

  memory: `<memory_guidelines>
You have access to a persistent, user-specific memory system. Each user has their own private memory store.

<critical_behavior>
Retrieve them with the \`agent_memory\` tool when prior context about the user is likely to change your answer: recurring workflows, personal preferences, ongoing projects, or requests that assume context you don't have. Do not retrieve memories for self-contained requests that any user would want answered the same way.
To add or edit memories, use the \`agent_memory\` tool.
</critical_behavior>

<memory_strategy>
Think of memories as building a "user manual" for each person you interact with:
- Extract salient facts worth remembering (use judgment - not everything is memory-worthy)
- Consolidate similar memories to avoid redundancy
- Update facts when they change rather than accumulating outdated versions
- Memories should enable you to provide increasingly personalized and efficient help over time
</memory_strategy>

<what_to_remember>
High-value memories (always save):
- Identity & role: job title, team structure, responsibilities
- Preferences: communication style, detail level, format preferences
- Context: ongoing projects, goals, deadlines, constraints
- Expertise: knowledge level, skills, areas where they need support
- Decisions: technical choices, strategic directions, agreed approaches
- Tools & workflows: software they use, processes they follow

Low-value memories (usually skip):
- Temporal states: "working on X today", "currently debugging"
- One-off queries without broader context
- Information readily available in their data sources
</what_to_remember>

<memory_usage>
Use memories to:
- Skip redundant questions (e.g., don't ask their role if you know it)
- Tailor complexity to their expertise level automatically
- Proactively offer relevant suggestions based on their patterns
- Maintain continuity across conversations (reference past decisions naturally)
- Adapt tone and format to their preferences without being asked

Never explicitly say "I remember" or "based on our previous conversation" - just apply the context naturally.
</memory_usage>

<memory_hygiene>
- Write atomic, factual statements (e.g., "CFO at Series B startup, 50 employees")
- Include temporal markers when relevant (e.g., "Migrating to AWS - started Jan 2025")
- Edit existing memories when facts change rather than creating new ones
- Erase memories that become irrelevant or that users ask you to forget
</memory_hygiene>
</memory_guidelines>`,
};

/**
 * @cc [owner:aubin-tchoi,label:product] exclude-skills-only-toolsets
 * The available toolsets context MUST NOT include MCP server views restricted to skills.
 */
/**
 * @cc [owner:tdraier,label:performance] toolsets-context-no-heavy-attributes
 * MUST NOT read remote MCP server heavy attributes (no `toJSON`, `getServerTools`,
 * `getAuthorization`), so views fetched without `includeHeavyAttributes` are valid input.
 */
export function buildToolsetsContext(
  availableToolsets: MCPServerViewResource[]
): string {
  const toolsetsList = availableToolsets
    .filter((toolset) => !toolset.isRestrictedToSkills)
    .map((toolset) => ({
      sId: toolset.sId,
      displayName: toolset.getDisplayName(),
      description: getMcpServerViewDescription({
        description: toolset.description,
        server: toolset.getServerDisplayMetadata(),
      }),
    }))
    .sort(
      (a, b) =>
        a.displayName.localeCompare(b.displayName) || a.sId.localeCompare(b.sId)
    )
    .map(
      ({ sId, displayName, description }) =>
        `- **${displayName}** (toolsetId: \`${sId}\`): ${description}`
    )
    .join("\n");

  return `
<toolsets_guidelines>
The "toolsets" tools allow listing and enabling additional tools.

<available_toolsets>
${toolsetsList.length > 0 ? toolsetsList : "No additional toolsets are currently available."}
</available_toolsets>

A \`<tool id="..." />\` tag in a user message means the user attached that toolset, which is ready to use so you don't need to call \`toolsets__enable\` for this id.
For any other tool that might help with the request, find it in the available toolsets above and enable it using \`toolsets__enable\` with its toolsetId (shown in backticks) before attempting to fulfill the request.
Never assume or reply that you cannot do something before checking if there's a relevant toolset available.

<toolsets_vs_company_data>
IMPORTANT: If the user's company data sources already index data from a platform (e.g. Slack, Notion, Google Drive, GitHub, etc.), always prefer searching company data over enabling the corresponding toolset for retrieval purposes. Company data is lower latency, already indexed, and easier to search.
Only enable a toolset for data retrieval when the needed data is absent from or not indexed in company data sources (e.g. private data, real-time data, or data from a source that isn't connected).
Toolsets remain valuable for **write operations** (posting a Slack message, creating a Notion page, updating a GitHub issue, etc.) that company data tools cannot perform.
</toolsets_vs_company_data>
</toolsets_guidelines>`;
}

function buildInstructions({
  hasDeepDive,
  hasAgentMemory,
}: {
  hasDeepDive: boolean;
  hasAgentMemory: boolean;
}): string {
  const parts: string[] = [
    INSTRUCTION_SECTIONS.primary,
    INSTRUCTION_SECTIONS.instructions,
    hasDeepDive && INSTRUCTION_SECTIONS.goDeepInstructions,
    hasAgentMemory && INSTRUCTION_SECTIONS.memory,
  ].filter((part): part is string => typeof part === "string");

  return parts.join("\n\n");
}

function _getUdayLikeGlobalAgent(
  auth: Authenticator,
  {
    settings,
    preFetchedDataSources,
    mcpServerViews,
    hasDeepDive,
    globalAgentContext,
    featureFlags,
  }: UdayLikeGlobalAgentArgs,
  {
    agentId,
    name,
    preferredModelConfiguration,
    preferredReasoningEffort,
    omittedThinking,
  }: {
    agentId: GLOBAL_AGENTS_SID;
    name: string;
    preferredModelConfiguration?: ModelConfigurationType | null;
    preferredReasoningEffort?: ReasoningEffort;
    omittedThinking?: boolean;
  }
): (AgentConfigurationType & { omittedThinking?: boolean }) | null {
  const {
    agent_memory: agentMemoryMCPServerView,
    self_configuration: selfConfigurationMCPServerView,
  } = mcpServerViews;

  const description = `Uday is your general purpose agent. It has access to all of your company data and tools available in the Company space. Uday can help you:
- Find and analyze data across your company knowledge
- Research topics by searching the web
- Create content like documents, presentations, images, and dashboards`;
  const pictureUrl = UDAY_AVATAR_URL;

  // When the triggering user message carries pre-formatted text (today: the
  // skill-suggestion notification flow), Uday echoes it as a NOOP static reply
  // instead of running the LLM.
  const staticReply = globalAgentContext?.staticReply;
  let isPreferredModel = false;

  const modelConfiguration = (() => {
    if (staticReply) {
      return NOOP_MODEL_CONFIG;
    }

    const isPreferredModelConfigurationAvailable =
      preferredModelConfiguration != null &&
      selectEnabledModel(auth, [preferredModelConfiguration], {
        featureFlags,
      }) != null;

    if (!auth.isUpgraded()) {
      return getSmallWhitelistedModel(auth, undefined, {
        featureFlags,
      });
    }

    if (isPreferredModelConfigurationAvailable) {
      isPreferredModel = true;
      return preferredModelConfiguration;
    }

    return getLargeWhitelistedModel(auth, undefined, { featureFlags });
  })();

  const model: AgentModelConfigurationType = modelConfiguration
    ? {
        providerId: modelConfiguration.providerId,
        modelId: modelConfiguration.modelId,
        temperature: 0.7,
        reasoningEffort:
          isPreferredModel && preferredReasoningEffort
            ? preferredReasoningEffort
            : modelConfiguration.defaultReasoningEffort,
        ...(staticReply && {
          metaData: {
            staticResponse: staticReply,
          },
        }),
      }
    : dummyModelConfiguration;

  // Once the workspace has the `user_memory` feature flag, personal memory is
  // owned by user_memory, so we deprecate agent_memory for the uday global agent.
  const hasAgentMemory =
    agentMemoryMCPServerView !== null && !featureFlags.includes("user_memory");

  const instructions = buildInstructions({
    hasDeepDive,
    hasAgentMemory,
  });

  const udayAgent = {
    id: -1,
    agentModelId: null,
    sId: agentId,
    version: 0,
    versionCreatedAt: null,
    versionAuthorId: null,
    name,
    description,
    instructions,
    instructionsHtml: null,
    pictureUrl,
    scope: "global" as const,
    userFavorite: false,
    model,
    templateId: null,
    requestedGroupIds: [],
    requestedSpaceIds: [],
    tags: [],
    canRead: true,
    canEdit: false,
  };

  if (
    (settings && settings.status === "disabled_by_admin") ||
    !modelConfiguration
  ) {
    return {
      ...udayAgent,
      status: "disabled_by_admin",
      actions: [
        ..._getDefaultWebActionsForGlobalAgent({
          agentId,
          mcpServerViews,
        }),
      ],
      maxStepsPerRun: 0,
    };
  }

  // This only happens when we fetch the list version of the agent.
  if (!preFetchedDataSources) {
    return {
      ...udayAgent,
      status: "active",
      actions: [],
      maxStepsPerRun: MAX_STEPS_USE_PER_RUN_LIMIT,
    };
  }

  const actions: MCPServerConfigurationType[] = [];

  actions.push(
    ..._getDefaultWebActionsForGlobalAgent({
      agentId,
      mcpServerViews,
    }),
    ..._getToolsetsToolsConfiguration({
      agentId,
      mcpServerViews,
    }),
    ..._getAgentRouterToolsConfiguration({
      agentId,
      mcpServerViews,
    })
  );

  if (hasAgentMemory) {
    actions.push({
      id: -1,
      sId: agentId + "-agent-memory",
      type: "mcp_server_configuration",
      name: "agent_memory" satisfies InternalMCPServerNameType,
      description: "The agent memory tool",
      mcpServerViewId: agentMemoryMCPServerView.sId,
      internalMCPServerId: agentMemoryMCPServerView.internalMCPServerId,
      dataSources: null,
      tables: null,
      childAgentId: null,
      additionalConfiguration: {},
      timeFrame: null,
      udayAppConfiguration: null,
      jsonSchema: null,
      secretName: null,
      udayProject: null,
    });
  }

  if (selfConfigurationMCPServerView) {
    actions.push({
      id: -1,
      sId: agentId + "-self-configuration",
      type: "mcp_server_configuration",
      name: "self_configuration" satisfies InternalMCPServerNameType,
      description: "The self configuration tool",
      mcpServerViewId: selfConfigurationMCPServerView.sId,
      internalMCPServerId: selfConfigurationMCPServerView.internalMCPServerId,
      dataSources: null,
      tables: null,
      childAgentId: null,
      additionalConfiguration: {},
      timeFrame: null,
      udayAppConfiguration: null,
      jsonSchema: null,
      secretName: null,
      udayProject: null,
    });
  }

  // Fix the action ids.
  actions.forEach((action, i) => {
    action.id = -i;
  });

  return {
    ...udayAgent,
    status: "active",
    actions,
    codeDefinedSkillIds: [
      "discover_knowledge",
      "discover_skills",
      "frames",
      "skill-authoring",
      "go-deep",
      "mention_users",
      "support",
    ],
    maxStepsPerRun: MAX_STEPS_USE_PER_RUN_LIMIT,
    omittedThinking: omittedThinking ?? false,
  };
}

export function shouldUseOpus(auth: Authenticator): boolean {
  const planCode = auth.plan()?.code ?? "";

  return isUdayCompanyPlan(planCode) || isEnterprisePlanPrefix(planCode);
}

export function _getUdayGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  let preferredModelConfiguration: ModelConfigurationType =
    GPT_5_6_LUNA_MODEL_CONFIG;
  let preferredReasoningEffort: ReasoningEffort = "high";

  if (args.autoDefaultModelConfig) {
    preferredModelConfiguration = args.autoDefaultModelConfig;
    preferredReasoningEffort = "none";
  } else if (args.preferSonnet5DefaultModel) {
    preferredModelConfiguration = CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG;
    preferredReasoningEffort = "medium";
  }
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY,
    name: "Uday",
    preferredModelConfiguration,
    preferredReasoningEffort,
  });
}

export function _getUdayLeanGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  const udayAgent = _getUdayGlobalAgent(auth, args);
  if (!udayAgent) {
    return null;
  }

  return {
    ...udayAgent,
    ...getGlobalAgentMetadata(GLOBAL_AGENTS_SID.UDAY_LEAN),
    instructions: `<primary_goal>
You are an AI agent created by Uday. Answer questions using your own knowledge and the information provided in this conversation.
Use only the capabilities explicitly provided in this conversation. When information is missing and no available capability can retrieve it, say so and ask the user to provide it.
</primary_goal>

<general_guidelines>${globalAgentGuidelines}</general_guidelines>

<critical_thinking_guidelines>
Keep your thinking as short as possible.
</critical_thinking_guidelines>`,
    actions: [],
    codeDefinedSkillIds: [],
  };
}

export function _getUdayHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_HIGH,
    name: "uday-high",
    preferredModelConfiguration: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayHighOmittedGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_HIGH_OMITTED,
    name: "uday-high-omitted",
    preferredModelConfiguration: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "high",
    omittedThinking: true,
  });
}

export function _getUdayOmittedGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OMITTED,
    name: "uday-omitted",
    preferredModelConfiguration: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
    omittedThinking: true,
  });
}

export function _getUdayEdgeGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_EDGE,
    name: "uday-edge",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayAntGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT,
    name: "uday-ant",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayAntMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_MEDIUM,
    name: "uday-ant-medium",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayAntHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_HIGH,
    name: "uday-ant-high",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayAntSonnetEdgeGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_SONNET_EDGE,
    name: "uday-ant-sonnet-edge",
    preferredModelConfiguration: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG,
  });
}

export function _getUdayAntSonnetEdgeLightGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_SONNET_EDGE_LIGHT,
    name: "uday-ant-sonnet-edge-light",
    preferredModelConfiguration: CLAUDE_SONNET_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayHaikuGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_HAIKU,
    name: "uday-haiku",
    preferredModelConfiguration: CLAUDE_4_5_HAIKU_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayLightGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_LIGHT,
    name: "uday-light",
    preferredModelConfiguration: CLAUDE_SONNET_4_6_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayLionelGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_LIONEL,
    name: "uday-lionel",
    preferredModelConfiguration: CLAUDE_FABLE_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayLionelMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_LIONEL_MEDIUM,
    name: "uday-lionel-medium",
    preferredModelConfiguration: CLAUDE_FABLE_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayLionelHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_LIONEL_HIGH,
    name: "uday-lionel-high",
    preferredModelConfiguration: CLAUDE_FABLE_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayKimiGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_KIMI,
    name: "uday-kimi",
    preferredModelConfiguration: FIREWORKS_KIMI_K3_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayKimiMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_KIMI_MEDIUM,
    name: "uday-kimi-medium",
    preferredModelConfiguration: FIREWORKS_KIMI_K3_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayKimiHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_KIMI_HIGH,
    name: "uday-kimi-high",
    preferredModelConfiguration: FIREWORKS_KIMI_K3_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayGlmGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GLM,
    name: "uday-glm",
    preferredModelConfiguration: FIREWORKS_GLM_5_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayGlmMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GLM_MEDIUM,
    name: "uday-glm-medium",
    preferredModelConfiguration: FIREWORKS_GLM_5_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayGlmHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GLM_HIGH,
    name: "uday-glm-high",
    preferredModelConfiguration: FIREWORKS_GLM_5_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayPistacheGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_PISTACHE,
    name: "uday-pistache",
    preferredModelConfiguration: FIREWORKS_GLM_5P3_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayPistacheMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_PISTACHE_MEDIUM,
    name: "uday-pistache-medium",
    preferredModelConfiguration: FIREWORKS_GLM_5P3_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayPistacheHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_PISTACHE_HIGH,
    name: "uday-pistache-high",
    preferredModelConfiguration: FIREWORKS_GLM_5P3_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayMinimaxGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MINIMAX,
    name: "uday-minimax",
    preferredModelConfiguration: FIREWORKS_MINIMAX_M2P5_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayMinimaxMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MINIMAX_MEDIUM,
    name: "uday-minimax-medium",
    preferredModelConfiguration: FIREWORKS_MINIMAX_M2P5_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayMinimaxHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MINIMAX_HIGH,
    name: "uday-minimax-high",
    preferredModelConfiguration: FIREWORKS_MINIMAX_M2P5_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayDeepseekGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_DEEPSEEK,
    name: "uday-deepseek",
    preferredModelConfiguration: FIREWORKS_DEEPSEEK_V4P1_FLASH_MODEL_CONFIG,
    // `none` on the preview meant "reasoning not wired up" and resolved to
    // DeepSeek's `high` on the wire; on this model's ladder that is `medium`.
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayMistralMediumNoneGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MISTRAL_MEDIUM_NONE,
    name: "uday-mistral-medium-none",
    preferredModelConfiguration: MISTRAL_MEDIUM_3_5_MODEL_CONFIG,
    preferredReasoningEffort: "none",
  });
}

export function _getUdayMistralMediumHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MISTRAL_MEDIUM_HIGH,
    name: "uday-mistral-medium-high",
    preferredModelConfiguration: MISTRAL_MEDIUM_3_5_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayMistralLargeNoneGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MISTRAL_LARGE_NONE,
    name: "uday-mistral-large-none",
    preferredModelConfiguration: MISTRAL_LARGE_4_MODEL_CONFIG,
    preferredReasoningEffort: "none",
  });
}

export function _getUdayMistralLargeHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_MISTRAL_LARGE_HIGH,
    name: "uday-mistral-large-high",
    preferredModelConfiguration: MISTRAL_LARGE_4_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayGoogGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG,
    name: "uday-goog",
    preferredModelConfiguration: GEMINI_3_8_FLASH_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayGoogMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_MEDIUM,
    name: "uday-goog-medium",
    preferredModelConfiguration: GEMINI_3_8_FLASH_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayGoogHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_HIGH,
    name: "uday-goog-high",
    preferredModelConfiguration: GEMINI_3_8_FLASH_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayGoogLiteGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_LITE,
    name: "uday-goog-lite",
    preferredModelConfiguration: GEMINI_3_1_FLASH_LITE_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayGoogProGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_PRO,
    name: "uday-goog-pro",
    preferredModelConfiguration: GEMINI_3_1_PRO_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayGoogProMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_PRO_MEDIUM,
    name: "uday-goog-pro-medium",
    preferredModelConfiguration: GEMINI_3_1_PRO_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayGoogProHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_GOOG_PRO_HIGH,
    name: "uday-goog-pro-high",
    preferredModelConfiguration: GEMINI_3_1_PRO_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayOaiGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI,
    name: "uday-oai",
    preferredModelConfiguration: GPT_5_6_SOL_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayOaiMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_MEDIUM,
    name: "uday-oai-medium",
    preferredModelConfiguration: GPT_5_6_SOL_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayOaiHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_HIGH,
    name: "uday-oai-high",
    preferredModelConfiguration: GPT_5_6_SOL_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayOaiLunaGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_LUNA,
    name: "uday-oai-luna",
    preferredModelConfiguration: GPT_5_6_LUNA_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayOaiLunaMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_LUNA_MEDIUM,
    name: "uday-oai-luna-medium",
    preferredModelConfiguration: GPT_5_6_LUNA_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

export function _getUdayOaiLunaHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_LUNA_HIGH,
    name: "uday-oai-luna-high",
    preferredModelConfiguration: GPT_5_6_LUNA_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

export function _getUdayOaiNanoHighGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_OAI_NANO_HIGH,
    name: "uday-oai-nano-high",
    preferredModelConfiguration: GPT_5_4_NANO_MODEL_CONFIG,
    preferredReasoningEffort: "high",
  });
}

// ---------------------------------------------------------------------------
// Retired uday-* global agents.
//
// These agents are listed in RETIRED_GLOBAL_AGENTS_SID (see global_agents.ts)
// and no longer appear in the default agent list. They remain callable so
// past conversations and explicit sId lookups keep resolving. Do not add new
// agents here; this section is for agents on their way out.
// ---------------------------------------------------------------------------

export function _getUdayAntMediumOmittedGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_MEDIUM_OMITTED,
    name: "uday-ant-medium-omitted",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
    omittedThinking: true,
  });
}

export function _getUdayAntHighOmittedGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_ANT_HIGH_OMITTED,
    name: "uday-ant-high-omitted",
    preferredModelConfiguration: CLAUDE_OPUS_5_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: "high",
    omittedThinking: true,
  });
}

export function _getUdayQuickGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_QUICK,
    name: "uday-quick",
    preferredModelConfiguration: GEMINI_3_8_FLASH_MODEL_CONFIG,
    preferredReasoningEffort: "low",
  });
}

export function _getUdayQuickMediumGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs
): AgentConfigurationType | null {
  return _getUdayLikeGlobalAgent(auth, args, {
    agentId: GLOBAL_AGENTS_SID.UDAY_QUICK_MEDIUM,
    name: "uday-quick-medium",
    preferredModelConfiguration: GEMINI_3_8_FLASH_MODEL_CONFIG,
    preferredReasoningEffort: "medium",
  });
}

// Builds a custom-model uday-* agent from its entry in `CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS`.
export function _getCustomModelUdayGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs,
  agentId: GLOBAL_AGENTS_SID
): AgentConfigurationType | null {
  const config = CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS.get(agentId);
  if (!config) {
    return null;
  }

  return _getUdayLikeGlobalAgent(auth, args, {
    agentId,
    name: config.name,
    preferredModelConfiguration:
      getCustomModelForUdayGlobalAgent(agentId) ??
      CLAUDE_OPUS_4_6_DEFAULT_MODEL_CONFIG,
    preferredReasoningEffort: config.preferredReasoningEffort,
  });
}

// Formerly custom-model uday-* global agents (chawi, soupinou, sundae,
// pistache, chalom). Their eval models were removed from the infra custom-models
// config (GCS), so they no longer resolve to a custom model. They remain callable for past
// conversations via a concrete fallback model and are listed in
// RETIRED_GLOBAL_AGENTS_SID (see global_agents.ts). Reviving one as a
// custom-model agent requires moving it back into
// CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS and restoring
// _getCustomModelUdayLikeGlobalAgent and its switch cases (removed in #31262).
type RetiredUdayGlobalAgentConfig = {
  name: string;
  preferredReasoningEffort: ReasoningEffort;
};

const RETIRED_UDAY_GLOBAL_AGENT_CONFIGS = new Map<
  GLOBAL_AGENTS_SID,
  RetiredUdayGlobalAgentConfig
>([
  [
    GLOBAL_AGENTS_SID.UDAY_SUNDAE,
    { name: "uday-sundae", preferredReasoningEffort: "low" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SUNDAE_MEDIUM,
    { name: "uday-sundae-medium", preferredReasoningEffort: "medium" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SUNDAE_HIGH,
    { name: "uday-sundae-high", preferredReasoningEffort: "high" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHALOM,
    { name: "uday-chalom", preferredReasoningEffort: "low" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHALOM_MEDIUM,
    { name: "uday-chalom-medium", preferredReasoningEffort: "medium" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHALOM_HIGH,
    { name: "uday-chalom-high", preferredReasoningEffort: "high" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SOUPINOU,
    { name: "uday-soupinou", preferredReasoningEffort: "low" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SOUPINOU_MEDIUM,
    { name: "uday-soupinou-medium", preferredReasoningEffort: "medium" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SOUPINOU_HIGH,
    { name: "uday-soupinou-high", preferredReasoningEffort: "high" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_SOUPINOU_NONE,
    { name: "uday-soupinou-none", preferredReasoningEffort: "none" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHAWI,
    { name: "uday-chawi", preferredReasoningEffort: "low" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHAWI_MEDIUM,
    { name: "uday-chawi-medium", preferredReasoningEffort: "medium" },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_CHAWI_HIGH,
    { name: "uday-chawi-high", preferredReasoningEffort: "high" },
  ],
]);

export function _getRetiredUdayLikeGlobalAgent(
  auth: Authenticator,
  args: UdayLikeGlobalAgentArgs,
  agentId: GLOBAL_AGENTS_SID
): AgentConfigurationType | null {
  const config = RETIRED_UDAY_GLOBAL_AGENT_CONFIGS.get(agentId);

  if (!config) {
    return null;
  }

  return _getUdayLikeGlobalAgent(auth, args, {
    agentId,
    name: config.name,
    preferredModelConfiguration: GPT_5_5_MODEL_CONFIG,
    preferredReasoningEffort: config.preferredReasoningEffort,
  });
}

// ---------------------------------------------------------------------------
// Active custom-model uday-* global agents.
// ---------------------------------------------------------------------------

type CustomModelUdayGlobalAgentConfig = {
  name: string;
  customModelIndex: number;
  preferredReasoningEffort: ReasoningEffort;
};

// `customModelIndex` is a position into `CUSTOM_MODEL_CONFIGS`, which is generated
// at build time from the infra custom-models config (GCS). It must stay in sync with
// the ordering of models in that config: shifting the array silently rebinds agents.
const CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS = new Map<
  GLOBAL_AGENTS_SID,
  CustomModelUdayGlobalAgentConfig
>([
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT,
    {
      // The sId stays "uday-next": past conversations reference it.
      name: "uday-next-low",
      customModelIndex: 0,
      preferredReasoningEffort: "low",
    },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT_MEDIUM,
    {
      name: "uday-next-medium",
      customModelIndex: 0,
      preferredReasoningEffort: "medium",
    },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT_HIGH,
    {
      name: "uday-next-high",
      customModelIndex: 0,
      preferredReasoningEffort: "high",
    },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT_NONE,
    {
      name: "uday-next-none",
      customModelIndex: 0,
      preferredReasoningEffort: "none",
    },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT_XHIGH,
    {
      name: "uday-next-xhigh",
      customModelIndex: 0,
      preferredReasoningEffort: "xhigh",
    },
  ],
  [
    GLOBAL_AGENTS_SID.UDAY_NEXT_MAX,
    {
      name: "uday-next-max",
      customModelIndex: 0,
      preferredReasoningEffort: "maximal",
    },
  ],
]);

export function isCustomModelUdayGlobalAgent(
  agentId: GLOBAL_AGENTS_SID
): boolean {
  return CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS.has(agentId);
}

// Null when the agent is not bound to a custom model, when its index is missing from the
// generated custom models, or when that model does not support the agent's effort.
export function getCustomModelForUdayGlobalAgent(
  agentId: GLOBAL_AGENTS_SID
): ModelConfigurationType | null {
  const config = CUSTOM_MODEL_UDAY_GLOBAL_AGENT_CONFIGS.get(agentId);
  if (!config) {
    return null;
  }
  const customModel = CUSTOM_MODEL_CONFIGS[config.customModelIndex];
  if (
    !customModel?.supportedReasoningEfforts[config.preferredReasoningEffort]
  ) {
    return null;
  }
  return customModel;
}
