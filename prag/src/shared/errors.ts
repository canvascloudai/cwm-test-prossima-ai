/**
 * CODING_RULES [ERR2]: never cast a caught value with `err as Error` — JS allows
 * throwing anything, so the cast may be invalid and hide errors from the logs.
 * normalizeError checks the caught value and always returns a valid Error.
 *
 * Mirrors the monorepo original (front/types/shared/utils/error_utils.ts):
 * errors render through errorToString, which walks the `cause` chain as
 * `message\n- Cause: <cause>`. Two hardenings the standalone mirror adds:
 * a depth bound on the cause walk (cycles can't spin forever) and
 * non-serializable thrown values degrade to a fixed message instead of
 * throwing from JSON.stringify.
 */

// Bound the cause walk; real chains are < 5 deep.
const MAX_CAUSE_DEPTH = 10;

export function errorToString(
  error: unknown,
  depth = 0,
  visited = new WeakSet<Error>()
): string {
  if (error instanceof Error) {
    visited.add(error);
    const causeValue = "cause" in error ? error.cause : undefined;
    const cause =
      causeValue !== undefined &&
      depth < MAX_CAUSE_DEPTH &&
      !(causeValue instanceof Error && visited.has(causeValue))
        ? `\n- Cause: ${errorToString(causeValue, depth + 1, visited)}`
        : null;
    return `${error.message}${cause ?? ""}`;
  }
  try {
    return typeof error === "string" ? error : JSON.stringify(error);
  } catch {
    return "Non-serializable thrown value";
  }
}

export function normalizeError(err: unknown): Error {
  return new Error(errorToString(err));
}
