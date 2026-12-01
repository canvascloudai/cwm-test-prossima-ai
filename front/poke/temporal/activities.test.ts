import { createConversation } from "@app/lib/api/assistant/conversation";
import { Authenticator } from "@app/lib/auth";
import {
	AgentConfigurationModel,
	AgentModel,
} from "@app/lib/models/agent/agent";
import { ActivationPodResource } from "@app/lib/resources/activation_pod_resource";
import { ActivationWorkAreaResource } from "@app/lib/resources/activation_work_area_resource";
import { DataSourceResource } from "@app/lib/resources/data_source_resource";
import { DataSourceViewResource } from "@app/lib/resources/data_source_view_resource";
import { SpaceResource } from "@app/lib/resources/space_resource";
import { WhatsAppConnectionModel } from "@app/lib/resources/storage/models/whatsapp_connection";
import { WhatsAppChatThreadResource } from "@app/lib/resources/whatsapp_chat_thread_resource";
import { WhatsAppNotificationResource } from "@app/lib/resources/whatsapp_notification_resource";
import { WhatsAppPhoneBindingResource } from "@app/lib/resources/whatsapp_phone_binding_resource";
import { WhatsAppSendLedgerResource } from "@app/lib/resources/whatsapp_send_ledger_resource";
import { WorkspaceResource } from "@app/lib/resources/workspace_resource";
import { addWhatsAppPhoneBinding } from "@app/lib/whatsapp/phone_bindings";
import {
	deleteAgentsActivity,
	deleteConversationsActivity,
	deleteSpacesActivity,
	deleteWorkspaceActivity,
} from "@app/poke/temporal/activities";
import { launchDeleteWorkspaceAgentSearchWorkflow } from "@app/temporal/es_indexation/client";
import { AgentConfigurationFactory } from "@app/tests/utils/AgentConfigurationFactory";
import { DataSourceViewFactory } from "@app/tests/utils/DataSourceViewFactory";
import { createResourceTest } from "@app/tests/utils/generic_resource_tests";
import { MembershipFactory } from "@app/tests/utils/MembershipFactory";
import { SpaceFactory } from "@app/tests/utils/SpaceFactory";
import { UserFactory } from "@app/tests/utils/UserFactory";
import { WorkspaceFactory } from "@app/tests/utils/WorkspaceFactory";
import { Err, Ok } from "@app/types/shared/result";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockScheduleMetronomeContractEnd } = vi.hoisted(() => ({
	mockScheduleMetronomeContractEnd: vi.fn(),
}));

vi.mock("@app/lib/metronome/client", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("@app/lib/metronome/client")>();
	return {
		...actual,
		scheduleMetronomeContractEnd: mockScheduleMetronomeContractEnd,
	};
});

vi.mock("@app/lib/api/data_sources", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("@app/lib/api/data_sources")>();
	return {
		...actual,
		hardDeleteDataSource: vi.fn(
			async (auth: Authenticator, dataSource: DataSourceResource) => {
				const result = await dataSource.delete(auth, { hardDelete: true });
				if (result.isErr()) {
					throw result.error;
				}
			},
		),
	};
});

describe("deleteAgentsActivity", () => {
	it("deletes agents together with their configurations", async () => {
		const { authenticator, workspace } = await createResourceTest({
			role: "admin",
		});
		const agent =
			await AgentConfigurationFactory.createTestAgent(authenticator);
		await AgentConfigurationFactory.updateTestAgent(authenticator, agent.sId);
		await deleteAgentsActivity({ workspaceId: workspace.sId });
		await expect(
			AgentModel.count({ where: { workspaceId: workspace.id } }),
		).resolves.toBe(0);
		await expect(
			AgentConfigurationModel.count({ where: { workspaceId: workspace.id } }),
		).resolves.toBe(0);
	});
	it("purges the workspace's agent search documents", async () => {
		const workspace = await WorkspaceFactory.byok();
		vi.mocked(launchDeleteWorkspaceAgentSearchWorkflow).mockClear();
		await deleteAgentsActivity({ workspaceId: workspace.sId });
		expect(
			launchDeleteWorkspaceAgentSearchWorkflow,
		).toHaveBeenCalledExactlyOnceWith({ workspaceId: workspace.sId });
	});
	it("fails the activity when the search purge cannot be launched", async () => {
		const workspace = await WorkspaceFactory.byok();
		const error = new Error("Temporal unavailable");
		vi.mocked(launchDeleteWorkspaceAgentSearchWorkflow).mockResolvedValueOnce(
			new Err(error),
		);
		await expect(
			deleteAgentsActivity({ workspaceId: workspace.sId }),
		).rejects.toThrow(error);
	});
});
vi.mock("@app/temporal/activation_scheduler/client", () => ({
	deleteActivationWorkspaceSchedule: vi.fn(async () => undefined),
}));
describe("deleteSpacesActivity", () => {
	it("deletes a data source shared with a later space", async () => {
		const workspace = await WorkspaceFactory.byok();
		const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
		const ownerSpace = await SpaceFactory.regular(workspace);
		const laterSpace = await SpaceFactory.regular(workspace);
		const defaultView = await DataSourceViewFactory.folder(
			workspace,
			ownerSpace,
		);

		const sharedView =
			await DataSourceViewResource.createViewInSpaceFromDataSource(
				auth,
				laterSpace,
				defaultView.dataSource,
				["node"],
			);
		expect(sharedView.isOk()).toBe(true);

		await deleteSpacesActivity({ workspaceId: workspace.sId });

		await expect(
			DataSourceResource.fetchById(auth, defaultView.dataSource.sId, {
				includeDeleted: true,
			}),
		).resolves.toBeNull();
		await expect(
			SpaceResource.fetchById(auth, ownerSpace.sId, { includeDeleted: true }),
		).resolves.toBeNull();
		await expect(
			SpaceResource.fetchById(auth, laterSpace.sId, { includeDeleted: true }),
		).resolves.toBeNull();
	});

	it("deletes the work areas of an activation pod before its space", async () => {
		const workspace = await WorkspaceFactory.byok();
		const user = await UserFactory.basic();
		await MembershipFactory.associate(workspace, user, { role: "admin" });
		const auth = await Authenticator.fromUserIdAndWorkspaceId(
			user.sId,
			workspace.sId,
		);

		const pod = await SpaceFactory.project(workspace, user.id);
		const activationPod = await ActivationPodResource.makeNew(auth, {
			pod,
			user,
		});
		await ActivationWorkAreaResource.makeNew(auth, {
			title: "Weekly reporting",
			description: "Automate the weekly report.",
			podId: activationPod.id,
		});

		await deleteSpacesActivity({ workspaceId: workspace.sId });

		await expect(
			SpaceResource.fetchById(auth, pod.sId, { includeDeleted: true }),
		).resolves.toBeNull();
		await expect(
			ActivationWorkAreaResource.listByActivationPods(auth, {
				activationPods: [activationPod],
			}),
		).resolves.toEqual([]);
	});
});

describe("deleteWorkspaceActivity", () => {
	beforeEach(() => {
		mockScheduleMetronomeContractEnd.mockReset();
		mockScheduleMetronomeContractEnd.mockResolvedValue(new Ok(undefined));
	});

	it("ends the Metronome contract of a regular workspace", async () => {
		const workspace = await WorkspaceFactory.metronome({
			metronomeCustomerId: "test-metronome-customer-id",
		});

		await deleteWorkspaceActivity({ workspaceId: workspace.sId });

		expect(mockScheduleMetronomeContractEnd).toHaveBeenCalledExactlyOnceWith({
			metronomeCustomerId: "test-metronome-customer-id",
			contractId: "test-metronome-contract-id",
		});
		await expect(
			WorkspaceResource.fetchById(workspace.sId),
		).resolves.toBeNull();
	});

	it("keeps the Metronome contract of a relocated workspace", async () => {
		const workspace = await WorkspaceFactory.metronome({
			metronomeCustomerId: "test-metronome-customer-id",
		});

		await deleteWorkspaceActivity({
			workspaceId: workspace.sId,
			workspaceHasBeenRelocated: true,
		});

		expect(mockScheduleMetronomeContractEnd).not.toHaveBeenCalled();
		await expect(
			WorkspaceResource.fetchById(workspace.sId),
		).resolves.toBeNull();
	});
});

describe("deleteWorkspaceActivity", () => {
	it("destroys the workspace's WhatsApp Connection rows — live and soft-deleted — before hard-deleting the workspace (RESTRICT FK)", async () => {
		const workspace = await WorkspaceFactory.byok();
		const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
		const workspaceId = auth.getNonNullableWorkspace().id;

		const live = await WhatsAppConnectionModel.create({
			workspaceId,
			wabaId: "102290129340398",
			phoneNumberId: "106540352301",
			oauthConnectionId: "con_whatsapp_delete_test",
			catalogState: [],
			deletedAt: null,
		});
		// A disconnect only soft-deletes: the row (and its RESTRICT FK reference)
		// survives until this activity removes it.
		await WhatsAppConnectionModel.create({
			workspaceId,
			wabaId: "102290129340398",
			phoneNumberId: "106540352302",
			oauthConnectionId: "con_whatsapp_delete_test_old",
			catalogState: [],
			deletedAt: new Date(),
		});

		await deleteWorkspaceActivity({ workspaceId: workspace.sId });

		await expect(
			WhatsAppConnectionModel.count({ where: { workspaceId } }),
		).resolves.toBe(0);
		await expect(
			WhatsAppConnectionModel.count({ where: { id: live.id } }),
		).resolves.toBe(0);
	});

	// Both tables reference workspaces with ON DELETE RESTRICT (ticket #461):
	// without the destroys in deleteWorkspaceActivity the workspace hard
	// delete fails on the foreign key.
	it("destroys the workspace's WhatsApp send-ledger and notification-queue rows before hard-deleting the workspace (RESTRICT FK)", async () => {
		const workspace = await WorkspaceFactory.byok();
		const auth = await Authenticator.internalAdminForWorkspace(workspace.sId);
		const workspaceModelId = auth.getNonNullableWorkspace().id;

		const recorded =
			await WhatsAppSendLedgerResource.recordAcceptedSendForWorkspaceModelId({
				workspaceModelId,
				wamid: "wamid_delete_test",
				kind: "task_assignment",
				templateName: "task_assigned",
				language: "en",
				bindingIdModelId: null,
				recipientPhone: "919876543210",
				dedupeKey: "task-assigned-delete-test",
			});
		expect(recorded.isOk()).toBe(true);
		const enqueued =
			await WhatsAppNotificationResource.enqueueForWorkspaceModelId(
				workspaceModelId,
				{
					kind: "reminder",
					dedupeKey: "reminder-delete-test",
					releaseAt: new Date(Date.now() + 60_000),
					payload: {},
				},
			);
		expect(enqueued.isOk() && enqueued.value.created).toBe(true);

		await deleteWorkspaceActivity({ workspaceId: workspace.sId });

		await expect(
			WhatsAppSendLedgerResource.listForWorkspaceModelId(workspaceModelId),
		).resolves.toEqual([]);
		await expect(
			WhatsAppNotificationResource.listForWorkspaceModelId(workspaceModelId),
		).resolves.toEqual([]);
	});

	// The chat threads reference the conversations with ON DELETE RESTRICT
	// (ticket #462). Conversations are the workspace hard-delete workflow's
	// FIRST step (deleteWorkspaceWorkflow), so the threads must go with their
	// conversation in destroyConversation — without that destroy, deleting the
	// conversations fails on the foreign key.
	it("destroys the workspace's WhatsApp chat threads with their conversations, ahead of the workspace hard delete (RESTRICT FK)", async () => {
		const workspace = await WorkspaceFactory.byok();

		const admin = await UserFactory.basic();
		await MembershipFactory.associate(workspace, admin, { role: "admin" });
		const adminAuth = await Authenticator.fromUserIdAndWorkspaceId(
			admin.sId,
			workspace.sId,
		);
		const member = await UserFactory.basic();
		await MembershipFactory.associate(workspace, member, { role: "user" });
		const memberAuth = await Authenticator.fromUserIdAndWorkspaceId(
			member.sId,
			workspace.sId,
		);

		const binding = await addWhatsAppPhoneBinding(adminAuth, {
			userId: member.sId,
			phoneNumber: "919876543210",
			consentSource: "admin_attestation",
		});
		expect(binding.isOk()).toBe(true);
		const bindingResource =
			await WhatsAppPhoneBindingResource.fetchByUserAndWorkspaceModelIds(
				memberAuth.getNonNullableWorkspace().id,
				member.id,
			);
		if (!bindingResource) {
			throw new Error("binding not found after creation");
		}
		const conversation = await createConversation(memberAuth, {
			title: null,
			visibility: "unlisted",
			spaceId: null,
		});
		const thread = await WhatsAppChatThreadResource.makeNew(memberAuth, {
			bindingModelId: bindingResource.id,
			userModelId: member.id,
			conversationModelId: conversation.id,
			agentConfigurationId: "agent_delete_test",
			lastInboundAt: new Date(Date.UTC(2026, 10, 23, 10, 0, 0)),
			lastInboundWamid: "wamid_delete_test",
		});
		expect(thread.isOk()).toBe(true);

		// deleteWorkspaceWorkflow's order: conversations first, the workspace
		// near the end.
		await deleteConversationsActivity({ workspaceId: workspace.sId });
		await deleteWorkspaceActivity({ workspaceId: workspace.sId });

		await expect(
			WhatsAppChatThreadResource.fetchByBindingModelId(
				memberAuth,
				bindingResource.id,
			),
		).resolves.toBeNull();
	});
});
