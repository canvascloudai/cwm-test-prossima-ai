import { destroyConversation } from "@app/lib/api/assistant/conversation/destroy";
import { Authenticator } from "@app/lib/auth";
import type { ExternalUser } from "@app/lib/iam/provider";
import { AgentDataSourceConfigurationModel } from "@app/lib/models/agent/actions/data_sources";
import {
  AgentChildAgentConfigurationModel,
  AgentMCPServerConfigurationModel,
} from "@app/lib/models/agent/actions/mcp";
import { MCPServerConnectionModel } from "@app/lib/models/agent/actions/mcp_server_connection";
import { AgentTablesQueryConfigurationTableModel } from "@app/lib/models/agent/actions/tables_query";
import { AgentConfigurationModel } from "@app/lib/models/agent/agent";
import { AgentSkillModel } from "@app/lib/models/agent/agent_skill";
import { AgentSuggestionModel } from "@app/lib/models/agent/agent_suggestion";
import { GroupAgentModel } from "@app/lib/models/agent/group_agent";
import { TagAgentModel } from "@app/lib/models/agent/tag_agent";
import { AgentUserRelationResource } from "@app/lib/resources/agent_user_relation_resource";
import { ConversationResource } from "@app/lib/resources/conversation_resource";
import { GroupResource } from "@app/lib/resources/group_resource";
import { OnboardingTaskResource } from "@app/lib/resources/onboarding_task_resource";
import { SpaceResource } from "@app/lib/resources/space_resource";
import { AgentMemoryModel } from "@app/lib/resources/storage/models/agent_memories";
import {
  LabsTranscriptsConfigurationModel,
  LabsTranscriptsHistoryModel,
} from "@app/lib/resources/storage/models/labs_transcripts";
import {
  UserMetadataModel,
  UserToolApprovalModel,
} from "@app/lib/resources/storage/models/user";
import type { UserResource } from "@app/lib/resources/user_resource";
import { guessFirstAndLastNameFromFullName } from "@app/lib/user";
import logger from "@app/logger/logger";
import { ONBOARDING_PROFILE_PENDING_METADATA_KEY } from "@app/types/onboarding";
import type { ModelId } from "@app/types/shared/model_id";
import type { Result } from "@app/types/shared/result";
import { Err, Ok } from "@app/types/shared/result";
import { normalizeError } from "@app/types/shared/utils/error_utils";
import type { SpaceKind } from "@app/types/space";
import { UNIQUE_SPACE_KINDS } from "@app/types/space";
import type { LightWorkspaceType } from "@app/types/user";
import { escape } from "html-escaper";
import { Op } from "sequelize";

/**
 * Demo user support: a dedicated user account, marked with a workspace-scoped
 * metadata key, whose workspace is factory-reset on every login so the account
 * always lands on the full first-time onboarding experience (welcome form,
 * personalized onboarding conversation, empty workspace root).
 *
 * The marker is scoped to (user, workspace): the reset only runs when the
 * login targets the marked workspace, so a demo user can safely be a member
 * of other workspaces.
 */
export const DEMO_USER_METADATA_KEY = "demo_user";

// The workspace-default space kinds a factory reset preserves (global,
// system, conversations). Typed as a Set over the full SpaceKind union so
// membership checks on any space kind type-check.
const DEFAULT_SPACE_KINDS: ReadonlySet<SpaceKind> = new Set(UNIQUE_SPACE_KINDS);

export async function isDemoUser(
  user: UserResource,
  workspaceModelId: ModelId
): Promise<boolean> {
  const metadata = await user.getMetadata(
    DEMO_USER_METADATA_KEY,
    workspaceModelId
  );
  return metadata?.value === "true";
}

export async function markDemoUser(
  user: UserResource,
  workspaceModelId: ModelId
): Promise<void> {
  await user.setMetadata(DEMO_USER_METADATA_KEY, "true", workspaceModelId);
}

export async function unmarkDemoUser(
  user: UserResource,
  workspaceModelId: ModelId
): Promise<void> {
  await user.deleteMetadata({
    key: DEMO_USER_METADATA_KEY,
    workspaceId: workspaceModelId,
  });
}

export interface DemoUserResetSummary {
  workspaceId: string;
  userId: string;
  conversationsDeleted: number;
  agentsDeleted: number;
  spacesDeleted: number;
  connectionsDeleted: number;
  errors: string[];
}

/**
 * Reset the demo user's workspace to its factory state. Each step is
 * independent: a failure is collected in the summary and logged, and the
 * remaining steps still run (a partially reset demo workspace beats a login
 * blocked on cleanup).
 *
 * After a successful reset the platform's own first-login machinery takes
 * over: `lastLoginAt` is null so `performLogin` redirects to /welcome and
 * re-arms the pending profile onboarding marker, and the workspace is back to
 * sole member + zero conversations so the personalized onboarding conversation
 * is created again.
 */
export async function resetDemoUserToFactory({
  user,
  workspace,
  externalUser,
}: {
  user: UserResource;
  workspace: LightWorkspaceType;
  // Identity-provider user from the login session, used to restore the name
  // fields like a genuine first login would prefill them.
  externalUser?: ExternalUser | null;
}): Promise<Result<DemoUserResetSummary, Error>> {
  const summary: DemoUserResetSummary = {
    workspaceId: workspace.sId,
    userId: user.sId,
    conversationsDeleted: 0,
    agentsDeleted: 0,
    spacesDeleted: 0,
    connectionsDeleted: 0,
    errors: [],
  };

  let auth: Authenticator;
  try {
    auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
  } catch (e) {
    return new Err(normalizeError(e));
  }

  // Conversations: destroy everything in the demo workspace. Demo workspaces
  // hold at most a few dozen conversations; sequential destroys keep resource
  // cleanup (files, sandbox policies) correct.
  try {
    const conversations = await ConversationResource.listAll(auth, {
      includeDeleted: true,
      dangerouslySkipPermissionFiltering: true,
    });
    for (const conversation of conversations) {
      const destroyRes = await destroyConversation(auth, { conversation });
      if (destroyRes.isErr()) {
        summary.errors.push(
          `conversation ${conversation.sId}: ${destroyRes.error.message}`
        );
      } else {
        summary.conversationsDeleted++;
      }
    }
  } catch (e) {
    summary.errors.push(`conversations: ${normalizeError(e).message}`);
  }

  // Agents: delete every agent authored by the demo user (the global/system
  // agents have no author in the workspace and are untouched). Bounded by the
  // number of agents built during demos (small).
  try {
    const agents = await AgentConfigurationModel.findAll({
      where: { workspaceId: workspace.id, authorId: user.id },
    });
    for (const agent of agents) {
      await deleteAgentForDemoReset(auth, agent);
      summary.agentsDeleted++;
    }
    if (agents.length > 0) {
      await AgentUserRelationResource.deleteForAgents(
        agents.map((a) => a.sId),
        { workspaceId: workspace.id }
      );
    }
  } catch (e) {
    summary.errors.push(`agents: ${normalizeError(e).message}`);
  }

  // Spaces: keep the workspace defaults (global, system, conversations),
  // hard-delete everything created during demos (regular, project).
  try {
    const spaces = await SpaceResource.listWorkspaceSpaces(auth, {
      includeProjectSpaces: true,
    });
    for (const space of spaces) {
      if (!DEFAULT_SPACE_KINDS.has(space.kind)) {
        const deleteRes = await space.delete(auth, { hardDelete: true });
        if (deleteRes.isErr()) {
          summary.errors.push(`space ${space.sId}: ${deleteRes.error.message}`);
        } else {
          summary.spacesDeleted++;
        }
      }
    }
  } catch (e) {
    summary.errors.push(`spaces: ${normalizeError(e).message}`);
  }

  // Connections: the demo workspace is dedicated, so both workspace and
  // personal tool connections are all demo residue.
  try {
    summary.connectionsDeleted = await MCPServerConnectionModel.destroy({
      where: { workspaceId: workspace.id },
    });
  } catch (e) {
    summary.errors.push(`connections: ${normalizeError(e).message}`);
  }

  // User-scoped state: wipe all metadata (onboarding selections, favorite
  // platforms, notification and navigation preferences) except the demo
  // marker itself, which must survive to re-arm the next reset.
  try {
    const marker = await user.getMetadata(DEMO_USER_METADATA_KEY, workspace.id);
    await UserMetadataModel.destroy({
      where: {
        userId: user.id,
        ...(marker ? { id: { [Op.ne]: marker.id } } : {}),
      },
    });
    await UserToolApprovalModel.destroy({
      where: { userId: user.id, workspaceId: workspace.id },
    });
    await OnboardingTaskResource.deleteAllForUser(auth, user.toJSON());
    // Labs transcripts: histories reference the configuration, not the user.
    const labConfigurations = await LabsTranscriptsConfigurationModel.findAll({
      where: { userId: user.id, workspaceId: workspace.id },
      attributes: ["id"],
    });
    if (labConfigurations.length > 0) {
      await LabsTranscriptsHistoryModel.destroy({
        where: {
          configurationId: { [Op.in]: labConfigurations.map((c) => c.id) },
        },
      });
      await LabsTranscriptsConfigurationModel.destroy({
        where: { userId: user.id, workspaceId: workspace.id },
      });
    }
  } catch (e) {
    summary.errors.push(`user state: ${normalizeError(e).message}`);
  }

  // Re-arm the first-login state: null lastLoginAt (performLogin computes
  // first-login from it) and restore the name from the identity provider,
  // like a genuine signup would prefill them.
  try {
    const { firstName, lastName } = idpName(externalUser);
    await user.resetFirstLoginState({
      firstName: escapeName(firstName),
      lastName: escapeName(lastName),
    });
    await user.setMetadata(ONBOARDING_PROFILE_PENDING_METADATA_KEY, "true");
  } catch (e) {
    summary.errors.push(`first-login re-arm: ${normalizeError(e).message}`);
  }

  if (summary.errors.length > 0) {
    logger.error(
      { workspaceId: workspace.sId, userId: user.sId, summary },
      "Demo user reset completed with errors."
    );
  } else {
    logger.info(
      { workspaceId: workspace.sId, userId: user.sId, summary },
      "Demo user reset completed."
    );
  }

  return new Ok(summary);
}

/**
 * Runs the factory reset if (and only if) the user is marked as a demo user
 * for the target workspace. Returns whether a reset ran, so the login flow
 * can force the first-login path.
 */
export async function maybeResetDemoUserToFactory({
  user,
  workspace,
  externalUser,
}: {
  user: UserResource;
  workspace: LightWorkspaceType;
  externalUser?: ExternalUser | null;
}): Promise<boolean> {
  let demo: boolean;
  try {
    demo = await isDemoUser(user, workspace.id);
  } catch (e) {
    logger.error(
      {
        workspaceId: workspace.sId,
        userId: user.sId,
        err: normalizeError(e),
      },
      "Failed to check demo user marker; skipping reset."
    );
    return false;
  }
  if (!demo) {
    return false;
  }

  const resetRes = await resetDemoUserToFactory({
    user,
    workspace,
    externalUser,
  });
  if (resetRes.isErr()) {
    logger.error(
      {
        workspaceId: workspace.sId,
        userId: user.sId,
        err: resetRes.error,
      },
      "Demo user reset failed; continuing login without forcing first-login."
    );
    return false;
  }
  return true;
}

// Hard-delete an agent configuration and its dependencies for the demo reset.
// Mirrors the reviewed sequence of scripts/delete_agents_by_author.ts, plus
// the GroupAgent join rows covered by unsafeHardDeleteAgentConfiguration.
async function deleteAgentForDemoReset(
  auth: Authenticator,
  agent: AgentConfigurationModel
): Promise<void> {
  const workspaceId = auth.getNonNullableWorkspace().id;

  // 1. MCP server configurations and their children.
  const mcpServerConfigurations =
    await AgentMCPServerConfigurationModel.findAll({
      where: { agentConfigurationId: agent.id, workspaceId },
    });
  if (mcpServerConfigurations.length > 0) {
    const mcpIds = mcpServerConfigurations.map((r) => r.id);
    await AgentDataSourceConfigurationModel.destroy({
      where: { mcpServerConfigurationId: { [Op.in]: mcpIds } },
    });
    await AgentTablesQueryConfigurationTableModel.destroy({
      where: { mcpServerConfigurationId: { [Op.in]: mcpIds } },
    });
    await AgentChildAgentConfigurationModel.destroy({
      where: {
        mcpServerConfigurationId: { [Op.in]: mcpIds.map((id) => `${id}`) },
        workspaceId,
      },
    });
    await AgentMCPServerConfigurationModel.destroy({
      where: { agentConfigurationId: agent.id, workspaceId },
    });
  }

  // 2. Tag, group join, skill, memory, suggestion rows.
  await TagAgentModel.destroy({
    where: { agentConfigurationId: agent.id, workspaceId },
  });
  await GroupAgentModel.destroy({
    where: { agentConfigurationId: agent.id, workspaceId },
  });
  await AgentSkillModel.destroy({
    where: { agentConfigurationId: agent.id, workspaceId },
  });
  await AgentMemoryModel.destroy({
    where: { agentConfigurationId: agent.sId, workspaceId },
  });
  await AgentSuggestionModel.destroy({
    where: { agentConfigurationId: agent.id, workspaceId },
  });

  // 3. Editor group (dangling groups would linger otherwise).
  const group = await GroupResource.fetchByAgentConfiguration({
    auth,
    agentConfiguration: agent,
    isDeletionFlow: true,
  });
  if (group) {
    await group.delete(auth);
  }

  // 4. The agent configuration itself.
  await agent.destroy();
}

// Derives the (firstName, lastName) pair from the identity-provider user the
// same way the login sync (iam/users.ts createOrUpdateUser) does, so a reset
// prefills the welcome form exactly like a genuine first login: both name
// parts when present, otherwise a split of the full name, otherwise empty.
function idpName(externalUser?: ExternalUser | null): {
  firstName: string;
  lastName: string;
} {
  if (externalUser?.given_name && externalUser?.family_name) {
    return {
      firstName: externalUser.given_name,
      lastName: externalUser.family_name,
    };
  }
  if (externalUser?.name) {
    const { firstName, lastName } = guessFirstAndLastNameFromFullName(
      externalUser.name
    );
    return { firstName, lastName: lastName ?? "" };
  }
  return { firstName: "", lastName: "" };
}

// Same escaping as the login user sync (iam/users.ts) so names restored from
// the identity provider round-trip identically to a genuine first login.
function escapeName(value: string | undefined): string {
  return escape((value ?? "").trim());
}
