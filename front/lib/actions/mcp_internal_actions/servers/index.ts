import type { InternalMCPServerNameType } from "@app/lib/actions/mcp_internal_actions/constants";
import { ADVANCED_SEARCH_SWITCH } from "@app/lib/actions/mcp_internal_actions/constants";
import type { ToolContext } from "@app/lib/actions/types";
import {
  isLightServerSideMCPToolConfiguration,
  isServerSideMCPServerConfiguration,
} from "@app/lib/actions/types/guards";
import { default as activationRecommendationsServer } from "@app/lib/api/actions/servers/activation_recommendations";
import { default as agentMemoryServer } from "@app/lib/api/actions/servers/agent_memory";
import { default as agentRouterServer } from "@app/lib/api/actions/servers/agent_router";
import { default as agentSidekickAgentStateServer } from "@app/lib/api/actions/servers/agent_sidekick_agent_state";
import { default as agentSidekickContextServer } from "@app/lib/api/actions/servers/agent_sidekick_context";
import { default as agentTemplatesServer } from "@app/lib/api/actions/servers/agent_templates";
import { default as ashbyServer } from "@app/lib/api/actions/servers/ashby";
import { default as askUserQuestionServer } from "@app/lib/api/actions/servers/ask_user_question";
import { default as clariCopilotServer } from "@app/lib/api/actions/servers/clari_copilot";
import { default as commonUtilitiesServer } from "@app/lib/api/actions/servers/common_utilities";
import { default as confluenceServer } from "@app/lib/api/actions/servers/confluence";
import { default as conversationFilesServer } from "@app/lib/api/actions/servers/conversation_files";
import { default as dataSourcesFileSystemServer } from "@app/lib/api/actions/servers/data_sources_file_system";
import { default as dataWarehousesServer } from "@app/lib/api/actions/servers/data_warehouses";
import { default as databricksServer } from "@app/lib/api/actions/servers/databricks";
import { default as exaServer } from "@app/lib/api/actions/servers/exa";
import { default as extractDataServer } from "@app/lib/api/actions/servers/extract_data";
import { default as fathomServer } from "@app/lib/api/actions/servers/fathom";
import { default as fileGenerationServer } from "@app/lib/api/actions/servers/file_generation";
import { default as filesServer } from "@app/lib/api/actions/servers/files";
import { default as freshserviceServer } from "@app/lib/api/actions/servers/freshservice";
import { default as frontServer } from "@app/lib/api/actions/servers/front";
import { default as githubServer } from "@app/lib/api/actions/servers/github";
import { default as gmailServer } from "@app/lib/api/actions/servers/gmail";
import { default as gongServer } from "@app/lib/api/actions/servers/gong";
import { default as calendarServer } from "@app/lib/api/actions/servers/google_calendar";
import { default as driveServer } from "@app/lib/api/actions/servers/google_drive";
import { default as sheetsServer } from "@app/lib/api/actions/servers/google_sheets";
import { default as httpClientServer } from "@app/lib/api/actions/servers/http_client";
import { default as hubspotServer } from "@app/lib/api/actions/servers/hubspot";
import { default as imageGenerationServer } from "@app/lib/api/actions/servers/image_generation";
import { default as includeDataServer } from "@app/lib/api/actions/servers/include_data";
import { default as interactiveContentServer } from "@app/lib/api/actions/servers/interactive_content";
import { default as jiraServer } from "@app/lib/api/actions/servers/jira";
import { default as jitTestingServer } from "@app/lib/api/actions/servers/jit_testing";
import { default as lumaServer } from "@app/lib/api/actions/servers/luma";
import { default as microsoftDriveServer } from "@app/lib/api/actions/servers/microsoft_drive";
import { default as microsoftExcelServer } from "@app/lib/api/actions/servers/microsoft_excel";
import { default as microsoftTeamsServer } from "@app/lib/api/actions/servers/microsoft_teams";
import { default as missingActionCatcherServer } from "@app/lib/api/actions/servers/missing_action_catcher";
import { default as mondayServer } from "@app/lib/api/actions/servers/monday";
import { default as notionServer } from "@app/lib/api/actions/servers/notion";
import { default as openaiUsageServer } from "@app/lib/api/actions/servers/openai_usage";
import { default as outlookCalendarServer } from "@app/lib/api/actions/servers/outlook/calendar_server";
import { default as outlookMailServer } from "@app/lib/api/actions/servers/outlook/mail_server";
import { default as planModeServer } from "@app/lib/api/actions/servers/plan_mode";
import { default as podManagerServer } from "@app/lib/api/actions/servers/pod_manager";
import { default as podTasksServer } from "@app/lib/api/actions/servers/pod_tasks";
import { default as pokeServer } from "@app/lib/api/actions/servers/poke";
import { default as primitiveTypesDebuggerServer } from "@app/lib/api/actions/servers/primitive_types_debugger";
import { default as productboardServer } from "@app/lib/api/actions/servers/productboard";
import { default as tablesQueryServerV2 } from "@app/lib/api/actions/servers/query_tables_v2";
import { default as runAgentServer } from "@app/lib/api/actions/servers/run_agent";
import { default as udayAppServer } from "@app/lib/api/actions/servers/run_uday_app";
import { default as salesforceServer } from "@app/lib/api/actions/servers/salesforce";
import { default as salesloftServer } from "@app/lib/api/actions/servers/salesloft";
import { default as sandboxServer } from "@app/lib/api/actions/servers/sandbox";
import { default as sandboxFunctionsServer } from "@app/lib/api/actions/servers/sandbox_functions";
import { default as schedulesManagementServer } from "@app/lib/api/actions/servers/schedules_management";
import { default as searchServer } from "@app/lib/api/actions/servers/search";
import { default as servicenowServer } from "@app/lib/api/actions/servers/servicenow";
import { default as skillAuthoringServer } from "@app/lib/api/actions/servers/skill_authoring";
import { default as skillManagementServer } from "@app/lib/api/actions/servers/skill_management";
import { default as slabServer } from "@app/lib/api/actions/servers/slab";
import { default as slackBotServer } from "@app/lib/api/actions/servers/slack_bot";
import { default as slackServer } from "@app/lib/api/actions/servers/slack_personal";
import { default as snowflakeServer } from "@app/lib/api/actions/servers/snowflake";
import { default as soundStudio } from "@app/lib/api/actions/servers/sound_studio";
import { default as speechGenerator } from "@app/lib/api/actions/servers/speech_generator";
import { default as statuspageServer } from "@app/lib/api/actions/servers/statuspage";
import { default as toolsetsServer } from "@app/lib/api/actions/servers/toolsets";
import { default as ukgReadyServer } from "@app/lib/api/actions/servers/ukg_ready";
import { default as userAnalyticsServer } from "@app/lib/api/actions/servers/user_analytics";
import { default as userMentionsServer } from "@app/lib/api/actions/servers/user_mentions";
import { default as valtownServer } from "@app/lib/api/actions/servers/val_town";
import { default as vantaServer } from "@app/lib/api/actions/servers/vanta";
import { default as wakeupsServer } from "@app/lib/api/actions/servers/wakeups";
import { default as webSearchBrowseServer } from "@app/lib/api/actions/servers/web_search_browse";
import { default as webSessionServer } from "@app/lib/api/actions/servers/web_session";
import { default as whatsappServer } from "@app/lib/api/actions/servers/whatsapp";
import { default as workdayServer } from "@app/lib/api/actions/servers/workday";
import { default as workspaceAnalyticsServer } from "@app/lib/api/actions/servers/workspace_analytics";
import { default as zendeskServer } from "@app/lib/api/actions/servers/zendesk";
import type { Authenticator } from "@app/lib/auth";
import { assertNever } from "@app/types/shared/utils/assert_never";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

/**
 * Check if we are in advanced search mode,
 * relying on a magic value stored in the additionalConfiguration.
 */
function isAdvancedSearchMode(toolContext?: ToolContext) {
  return (
    (toolContext?.runContext &&
      isLightServerSideMCPToolConfiguration(
        toolContext.runContext.toolConfiguration
      ) &&
      toolContext.runContext.toolConfiguration.additionalConfiguration[
        ADVANCED_SEARCH_SWITCH
      ] === true) ||
    (toolContext?.listToolsContext &&
      isServerSideMCPServerConfiguration(
        toolContext.listToolsContext.agentActionConfiguration
      ) &&
      toolContext.listToolsContext.agentActionConfiguration
        .additionalConfiguration[ADVANCED_SEARCH_SWITCH] === true)
  );
}
/**
 * Each server is imported on demand: a static import here loads all of them,
 * and their vendor SDKs, into every front-api boot. `googleapis`, `mathjs` and
 * the ElevenLabs SDK alone accounted for ~6,000 modules of startup work for
 * tools that most requests never touch.
 */
export async function getInternalMCPServer(
  auth: Authenticator,
  {
    internalMCPServerName,
    mcpServerId,
  }: {
    internalMCPServerName: InternalMCPServerNameType;
    mcpServerId: string;
  },
  toolContext?: ToolContext
): Promise<McpServer> {
  switch (internalMCPServerName) {
    case "github":
      return (await import("@app/lib/api/actions/servers/github")).default(
        auth,
        toolContext
      );
    case "ashby":
      return (await import("@app/lib/api/actions/servers/ashby")).default(
        auth,
        toolContext
      );
    case "clari_copilot":
      return (
        await import("@app/lib/api/actions/servers/clari_copilot")
      ).default(auth, toolContext);
    case "hubspot":
      return (await import("@app/lib/api/actions/servers/hubspot")).default(
        auth,
        toolContext
      );
    case "image_generation":
      return (
        await import("@app/lib/api/actions/servers/image_generation")
      ).default(auth, toolContext);
    case "speech_generator":
      return (
        await import("@app/lib/api/actions/servers/speech_generator")
      ).default(auth, toolContext);
    case "sound_studio":
      return (
        await import("@app/lib/api/actions/servers/sound_studio")
      ).default(auth, toolContext);
    case "interactive_content":
      return (
        await import("@app/lib/api/actions/servers/interactive_content")
      ).default(auth, toolContext);
    case "query_tables_v2":
      return (
        await import("@app/lib/api/actions/servers/query_tables_v2")
      ).default(auth, toolContext);
    case "common_utilities":
      return (
        await import("@app/lib/api/actions/servers/common_utilities")
      ).default(auth, toolContext);
    case "web_search_&_browse":
      return (
        await import("@app/lib/api/actions/servers/web_search_browse")
      ).default(auth, toolContext);
    case "search":
      // If we are in advanced search mode, we use the data_sources_file_system server instead.
      if (isAdvancedSearchMode(toolContext)) {
        return (
          await import("@app/lib/api/actions/servers/data_sources_file_system")
        ).default(auth, toolContext);
      }
      return (await import("@app/lib/api/actions/servers/search")).default(
        auth,
        toolContext
      );
    case "missing_action_catcher":
      return (
        await import("@app/lib/api/actions/servers/missing_action_catcher")
      ).default(auth, toolContext);
    case "notion":
      return (await import("@app/lib/api/actions/servers/notion")).default(
        auth,
        toolContext
      );
    case "include_data":
      return (
        await import("@app/lib/api/actions/servers/include_data")
      ).default(auth, toolContext);
    case "run_agent":
      return (await import("@app/lib/api/actions/servers/run_agent")).default(
        auth,
        toolContext
      );
    case "agent_delegation":
      return (
        await import("@app/lib/api/actions/servers/agent_delegation")
      ).default(auth, toolContext);
    case "run_uday_app":
      return (
        await import("@app/lib/api/actions/servers/run_uday_app")
      ).default(auth, toolContext);
    case "agent_router":
      return (
        await import("@app/lib/api/actions/servers/agent_router")
      ).default(auth, toolContext);
    case "extract_data":
      return (
        await import("@app/lib/api/actions/servers/extract_data")
      ).default(auth, toolContext);
    case "salesforce":
      return (await import("@app/lib/api/actions/servers/salesforce")).default(
        auth,
        toolContext
      );
    case "salesloft":
      return (await import("@app/lib/api/actions/servers/salesloft")).default(
        auth,
        toolContext
      );
    case "slab":
      return (await import("@app/lib/api/actions/servers/slab")).default(
        auth,
        toolContext
      );
    case "snowflake":
      return (await import("@app/lib/api/actions/servers/snowflake")).default(
        auth,
        toolContext
      );
    case "gmail":
      return (await import("@app/lib/api/actions/servers/gmail")).default(
        auth,
        toolContext
      );
    case "gong":
      return (await import("@app/lib/api/actions/servers/gong")).default(
        auth,
        toolContext
      );
    case "google_calendar":
      return (
        await import("@app/lib/api/actions/servers/google_calendar")
      ).default(auth, toolContext);
    case "google_drive":
      return (
        await import("@app/lib/api/actions/servers/google_drive")
      ).default(auth, toolContext);
    case "google_sheets":
      return (
        await import("@app/lib/api/actions/servers/google_sheets")
      ).default(auth, toolContext);
    case "data_sources_file_system":
      return (
        await import("@app/lib/api/actions/servers/data_sources_file_system")
      ).default(auth, toolContext);
    case "conversation_files":
      return (
        await import("@app/lib/api/actions/servers/conversation_files")
      ).default(auth, toolContext);
    case "cursor_cloud_agents":
      return (
        await import("@app/lib/api/actions/servers/cursor_cloud_agents")
      ).default(auth, toolContext);
    case "documents":
      return (await import("@app/lib/api/actions/servers/documents")).default(
        auth,
        toolContext
      );
    case "files":
      return (await import("@app/lib/api/actions/servers/files")).default(
        auth,
        toolContext
      );
    case "servicenow":
      return (await import("@app/lib/api/actions/servers/servicenow")).default(
        auth,
        toolContext
      );
    case "shopify":
      return (await import("@app/lib/api/actions/servers/shopify")).default(
        auth,
        toolContext
      );
    case "jira":
      return (await import("@app/lib/api/actions/servers/jira")).default(
        auth,
        toolContext
      );
    case "luma":
      return (await import("@app/lib/api/actions/servers/luma")).default(
        auth,
        toolContext
      );
    case "microsoft_drive":
      return (
        await import("@app/lib/api/actions/servers/microsoft_drive")
      ).default(auth, toolContext);
    case "microsoft_excel":
      return (
        await import("@app/lib/api/actions/servers/microsoft_excel")
      ).default(auth, toolContext);
    case "microsoft_teams":
      return (
        await import("@app/lib/api/actions/servers/microsoft_teams")
      ).default(auth, toolContext);
    case "monday":
      return (await import("@app/lib/api/actions/servers/monday")).default(
        auth,
        toolContext
      );
    case "slack":
      return (
        await import("@app/lib/api/actions/servers/slack_personal")
      ).default(auth, mcpServerId, toolContext);
    case "slack_bot":
      return (await import("@app/lib/api/actions/servers/slack_bot")).default(
        auth,
        mcpServerId,
        toolContext
      );
    case "agent_memory":
      return (
        await import("@app/lib/api/actions/servers/agent_memory")
      ).default(auth, toolContext);
    case "confluence":
      return (await import("@app/lib/api/actions/servers/confluence")).default(
        auth,
        toolContext
      );
    case "outlook":
      return (
        await import("@app/lib/api/actions/servers/outlook/mail_server")
      ).default(auth, toolContext);
    case "outlook_calendar":
      return (
        await import("@app/lib/api/actions/servers/outlook/calendar_server")
      ).default(auth, toolContext);
    case "building_agents_and_skills":
      return (
        await import("@app/lib/api/actions/servers/building_agents_and_skills")
      ).default(auth, toolContext);
    case "agent_sidekick_agent_state":
      return (
        await import("@app/lib/api/actions/servers/agent_sidekick_agent_state")
      ).default(auth, toolContext);
    case "agent_sidekick_context":
      return (
        await import("@app/lib/api/actions/servers/agent_sidekick_context")
      ).default(auth, toolContext);
    case "agent_templates":
      return (
        await import("@app/lib/api/actions/servers/agent_templates")
      ).default(auth, toolContext);
    case "exa_people_and_company":
      return (await import("@app/lib/api/actions/servers/exa")).default(
        auth,
        toolContext
      );
    case "fathom":
      return (await import("@app/lib/api/actions/servers/fathom")).default(
        auth,
        toolContext
      );
    case "freshservice":
      return (
        await import("@app/lib/api/actions/servers/freshservice")
      ).default(auth, toolContext);
    case "data_warehouses":
      return (
        await import("@app/lib/api/actions/servers/data_warehouses")
      ).default(auth, toolContext);
    case "toolsets":
      return (await import("@app/lib/api/actions/servers/toolsets")).default(
        auth,
        toolContext
      );
    case "val_town":
      return (await import("@app/lib/api/actions/servers/val_town")).default(
        auth,
        toolContext
      );
    case "vanta":
      return (await import("@app/lib/api/actions/servers/vanta")).default(
        auth,
        toolContext
      );
    case "http_client":
      return (await import("@app/lib/api/actions/servers/http_client")).default(
        auth,
        toolContext
      );
    case "web_session":
      return (await import("@app/lib/api/actions/servers/web_session")).default(
        auth,
        toolContext
      );
      return webSessionServer(auth, toolContext);
    case "whatsapp":
      return whatsappServer(auth, toolContext);
    case "front":
      return (await import("@app/lib/api/actions/servers/front")).default(
        auth,
        toolContext
      );
    case "zendesk":
      return (await import("@app/lib/api/actions/servers/zendesk")).default(
        auth,
        toolContext
      );
    case "workspace_analytics":
      return (
        await import("@app/lib/api/actions/servers/workspace_analytics")
      ).default(auth, toolContext);
    case "skill_management":
      return (
        await import("@app/lib/api/actions/servers/skill_management")
      ).default(auth, toolContext);
    case "skill_authoring":
      return (
        await import("@app/lib/api/actions/servers/skill_authoring")
      ).default(auth, toolContext);
    case "triggers_management":
      return (
        await import("@app/lib/api/actions/servers/triggers_management")
      ).default(auth, toolContext);
    case "productboard":
      return (
        await import("@app/lib/api/actions/servers/productboard")
      ).default(auth, toolContext);
    case "pod_manager":
      return (await import("@app/lib/api/actions/servers/pod_manager")).default(
        auth,
        toolContext
      );
    case "pod_tasks":
      return (await import("@app/lib/api/actions/servers/pod_tasks")).default(
        auth,
        toolContext
      );
    case "poke":
      return (await import("@app/lib/api/actions/servers/poke")).default(
        auth,
        toolContext
      );
    case "ask_user_question":
      return (
        await import("@app/lib/api/actions/servers/ask_user_question")
      ).default(auth, toolContext);
    case "ukg_ready":
      return (await import("@app/lib/api/actions/servers/ukg_ready")).default(
        auth,
        toolContext
      );
    case "user_mentions":
      return (
        await import("@app/lib/api/actions/servers/user_mentions")
      ).default(auth, toolContext);
    case "statuspage":
      return (await import("@app/lib/api/actions/servers/statuspage")).default(
        auth,
        toolContext
      );
    case "sandbox":
      return (await import("@app/lib/api/actions/servers/sandbox")).default(
        auth,
        toolContext
      );
    case "wakeups":
      return (await import("@app/lib/api/actions/servers/wakeups")).default(
        auth,
        toolContext
      );
    case "plan_mode":
      return (await import("@app/lib/api/actions/servers/plan_mode")).default(
        auth,
        toolContext
      );
    case "self_configuration":
      return (
        await import("@app/lib/api/actions/servers/self_configuration")
      ).default(auth, toolContext);
    case "user_analytics":
      return (
        await import("@app/lib/api/actions/servers/user_analytics")
      ).default(auth, toolContext);
    case "workspace_management":
      return (
        await import("@app/lib/api/actions/servers/workspace_management")
      ).default(auth, toolContext);
    case "user_memory":
      return (await import("@app/lib/api/actions/servers/user_memory")).default(
        auth,
        toolContext
      );
    case "activation_recommendations":
      return (
        await import("@app/lib/api/actions/servers/activation_recommendations")
      ).default(auth, toolContext);
    default:
      assertNever(internalMCPServerName);
  }
}
