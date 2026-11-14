/// <reference types="office-js" />

const UDAY_KEY_PREFIX = "uday:";

/**
 * Returns `<partitionKey>:uday:` when `Office.context.partitionKey` is set (Office on the web), and
 * `uday:` otherwise (desktop).
 * See https://learn.microsoft.com/en-us/office/dev/add-ins/develop/persisting-add-in-state-and-settings#browser-storage
 */
export function getOfficeKeyPrefix(): string {
  const partitionKey = Office.context?.partitionKey;
  return partitionKey ? `${partitionKey}:${UDAY_KEY_PREFIX}` : UDAY_KEY_PREFIX;
}
