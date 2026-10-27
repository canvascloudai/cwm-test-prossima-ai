/**
 * CODING_RULES [ERR2]: never cast a caught value with `err as Error` — JS allows
 * throwing anything, so the cast may be invalid and hide errors from the logs.
 * normalizeError checks the caught value and always returns a valid Error.
 */
export function normalizeError(err: unknown): Error {
  if (err instanceof Error) {
    return err;
  }
  try {
    return new Error(typeof err === "string" ? err : JSON.stringify(err));
  } catch {
    return new Error("Non-serializable thrown value");
  }
}
