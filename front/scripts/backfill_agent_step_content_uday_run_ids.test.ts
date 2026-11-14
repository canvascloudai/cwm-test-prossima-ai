import { AgentStepContentModel } from "@app/lib/models/agent/agent_step_content";
import { AgentMessageModel } from "@app/lib/models/agent/conversation";
import {
  getChronologicalRunsForAgentMessage,
  inferUdayRunIdForStepContent,
  listStepContentBatch,
} from "@app/scripts/backfill_agent_step_content_uday_run_ids";
import { AgentConfigurationFactory } from "@app/tests/utils/AgentConfigurationFactory";
import { ConversationFactory } from "@app/tests/utils/ConversationFactory";
import { createResourceTest } from "@app/tests/utils/generic_resource_tests";
import { describe, expect, it } from "vitest";

describe("inferUdayRunIdForStepContent", () => {
  const runs = [
    {
      udayRunId: "run-0",
      createdAt: new Date("2026-08-01T00:00:00.000Z"),
      runModelId: 10,
    },
    {
      udayRunId: "run-1",
      createdAt: new Date("2026-08-01T00:01:00.000Z"),
      runModelId: 11,
    },
    {
      udayRunId: "run-2",
      createdAt: new Date("2026-08-01T00:02:00.000Z"),
      runModelId: 12,
    },
  ];
  const runByUdayRunId = new Map(runs.map((run) => [run.udayRunId, run]));

  it("orders and deduplicates the message run ids", () => {
    expect(
      getChronologicalRunsForAgentMessage(
        ["run-2", "run-0", "run-1", "run-1"],
        runByUdayRunId
      )?.map((run) => run.udayRunId)
    ).toEqual(["run-0", "run-1", "run-2"]);
  });

  it("does not infer when an in-progress message references a run that is not persisted yet", () => {
    expect(
      getChronologicalRunsForAgentMessage(
        ["run-0", "run-not-persisted-yet"],
        runByUdayRunId
      )
    ).toBeNull();
  });

  it("matches the run at the content step within its timestamp bounds", () => {
    expect(
      inferUdayRunIdForStepContent(
        {
          step: 1,
          createdAt: new Date("2026-08-01T00:01:30.000Z"),
        },
        runs
      )
    ).toBe("run-1");
  });

  it("does not guess when the step and run chronology disagree", () => {
    expect(
      inferUdayRunIdForStepContent(
        {
          step: 1,
          createdAt: new Date("2026-08-01T00:00:30.000Z"),
        },
        runs
      )
    ).toBeNull();

    expect(
      inferUdayRunIdForStepContent(
        {
          step: 1,
          createdAt: new Date("2026-08-01T00:02:30.000Z"),
        },
        runs
      )
    ).toBeNull();

    expect(
      inferUdayRunIdForStepContent(
        {
          step: 3,
          createdAt: new Date("2026-08-01T00:03:30.000Z"),
        },
        runs
      )
    ).toBeNull();
  });
});

describe("listStepContentBatch", () => {
  it("advances a bounded scan past rows that are not backfill candidates", async () => {
    const { authenticator, workspace } = await createResourceTest({});
    const agent =
      await AgentConfigurationFactory.createTestAgent(authenticator);
    const conversation = await ConversationFactory.create(authenticator, {
      agentConfigurationId: agent.sId,
      messagesCreatedAt: [],
    });
    const agentMessage = await AgentMessageModel.create({
      agentConfigurationId: agent.sId,
      agentConfigurationVersion: agent.version,
      conversationId: conversation.id,
      runIds: ["run-0"],
      skipToolsValidation: true,
      status: "succeeded",
      workspaceId: workspace.id,
    });
    const fromDate = new Date("2026-08-01T00:00:00.000Z");
    const toDate = new Date("2026-08-02T00:00:00.000Z");
    const rows = await AgentStepContentModel.bulkCreate(
      [
        {
          createdAt: new Date("2026-07-31T23:59:00.000Z"),
          udayRunId: null,
        },
        {
          createdAt: new Date("2026-08-01T00:01:00.000Z"),
          udayRunId: "already-stamped",
        },
        {
          createdAt: new Date("2026-08-01T00:02:00.000Z"),
          udayRunId: null,
        },
        {
          createdAt: new Date("2026-08-02T00:00:00.000Z"),
          udayRunId: null,
        },
      ].map(({ createdAt, udayRunId }, index) => ({
        agentMessageId: agentMessage.id,
        createdAt,
        udayRunId,
        index,
        step: 0,
        type: "text_content" as const,
        value: { type: "text_content" as const, value: `content-${index}` },
        version: 0,
        workspaceId: workspace.id,
      })),
      { returning: true }
    );

    const firstBatch = await listStepContentBatch({
      afterCursor: null,
      batchSize: 2,
      fromDate,
      toDate,
      workspace,
    });

    expect(firstBatch.scannedCount).toBe(2);
    expect(firstBatch.candidates).toEqual([]);
    expect(firstBatch.nextCursor).toEqual({
      agentMessageModelId: agentMessage.id,
      step: 0,
      index: 1,
      version: 0,
    });

    const secondBatch = await listStepContentBatch({
      afterCursor: firstBatch.nextCursor,
      batchSize: 2,
      fromDate,
      toDate,
      workspace,
    });

    expect(secondBatch.scannedCount).toBe(2);
    expect(secondBatch.candidates.map((candidate) => candidate.id)).toEqual([
      rows[2].id,
    ]);
    expect(secondBatch.nextCursor).toEqual({
      agentMessageModelId: agentMessage.id,
      step: 0,
      index: 3,
      version: 0,
    });
  });
});
