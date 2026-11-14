import { defineSignal } from "@temporalio/workflow";

export const udayProjectSyncSignal = defineSignal<[void]>(
  "uday_project_sync_signal"
);
