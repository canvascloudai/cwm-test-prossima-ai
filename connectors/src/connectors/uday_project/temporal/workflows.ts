import type * as activities from "@connectors/connectors/uday_project/temporal/activities";
import { udayProjectSyncSignal } from "@connectors/connectors/uday_project/temporal/signals";
import type { ModelId } from "@connectors/types";
import {
  allHandlersFinished,
  condition,
  continueAsNew,
  proxyActivities,
  setHandler,
  sleep,
} from "@temporalio/workflow";

const {
  udayProjectConversationsFullSyncActivity,
  udayProjectConversationsIncrementalSyncActivity,
  udayProjectMountFilesFullSyncActivity,
  udayProjectMountFilesIncrementalSyncActivity,
  udayProjectSyncMetadataActivity,
  udayProjectMarkSyncedActivity,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "60 minutes",
});

/** Debounce window before running an on-demand incremental sync. */
const INCREMENTAL_SYNC_DEBOUNCE_MS = 30_000;
/** Cap debounce loops before continueAsNew to bound workflow history size. */
const MAX_DEBOUNCE_COUNT = 100;

/**
 * Generate workflow IDs for uday_project workflows
 */
export function udayProjectFullSyncWorkflowId(connectorId: ModelId): string {
  return `uday-project-full-sync-${connectorId}`;
}

export function udayProjectIncrementalSyncWorkflowId(
  connectorId: ModelId
): string {
  return `uday-project-incremental-sync-${connectorId}`;
}

export function udayProjectIncrementalSyncNowWorkflowId(
  connectorId: ModelId
): string {
  return `uday-project-incremental-sync-now-${connectorId}`;
}

type UdayProjectSyncActivity = (input: {
  connectorId: ModelId;
}) => Promise<{ skippedDueToWorkspaceApiAccess: boolean }>;

async function udayProjectSyncActivitiesCompleted(
  connectorId: ModelId,
  activities: ReadonlyArray<UdayProjectSyncActivity>
): Promise<boolean> {
  for (const activity of activities) {
    if ((await activity({ connectorId })).skippedDueToWorkspaceApiAccess) {
      return false;
    }
  }
  return true;
}

async function runUdayProjectIncrementalSync(
  connectorId: ModelId
): Promise<void> {
  if (
    await udayProjectSyncActivitiesCompleted(connectorId, [
      udayProjectConversationsIncrementalSyncActivity,
      udayProjectMountFilesIncrementalSyncActivity,
      udayProjectSyncMetadataActivity,
    ])
  ) {
    await udayProjectMarkSyncedActivity({ connectorId });
  }
}

/**
 * Full sync workflow for uday_project connector.
 * Syncs all conversations for a project from scratch.
 */
export async function udayProjectFullSyncWorkflow({
  connectorId,
}: {
  connectorId: ModelId;
}): Promise<void> {
  if (
    await udayProjectSyncActivitiesCompleted(connectorId, [
      udayProjectConversationsFullSyncActivity,
      udayProjectMountFilesFullSyncActivity,
      udayProjectSyncMetadataActivity,
    ])
  ) {
    await udayProjectMarkSyncedActivity({ connectorId });
  }
}

/**
 * Cron-driven incremental sync for uday_project (hourly catch-up / GC).
 */
export async function udayProjectIncrementalSyncWorkflow({
  connectorId,
}: {
  connectorId: ModelId;
}): Promise<void> {
  await runUdayProjectIncrementalSync(connectorId);
}

/**
 * On-demand incremental sync, coalesced via Temporal signals.
 * Front notifies on file/conversation changes; bursts debounce into one sync.
 */
export async function udayProjectIncrementalSyncNowWorkflow({
  connectorId,
}: {
  connectorId: ModelId;
}): Promise<void> {
  let signaled = false;
  let debounceCount = 0;

  setHandler(udayProjectSyncSignal, () => {
    signaled = true;
  });

  while (signaled && debounceCount < MAX_DEBOUNCE_COUNT) {
    signaled = false;
    await sleep(INCREMENTAL_SYNC_DEBOUNCE_MS);
    if (signaled) {
      debounceCount++;
      continue;
    }

    await runUdayProjectIncrementalSync(connectorId);
  }

  if (debounceCount >= MAX_DEBOUNCE_COUNT) {
    setHandler(udayProjectSyncSignal, undefined);
    await condition(allHandlersFinished);
    await continueAsNew({ connectorId });
  }

  // /!\ Any signal received outside of the while loop will be lost, so don't make any async
  // call here, which will allow the signal handler to be executed by the nodejs event loop. /!\
}
