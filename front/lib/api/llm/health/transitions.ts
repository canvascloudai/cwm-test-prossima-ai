import { healthLogger } from "@app/lib/api/llm/health/logger";
import type { ModelHealthWindowType } from "@app/lib/api/llm/health/types";
import type { DegradedModelEndpointType } from "@app/lib/model_constructors/types/degradations";

export type ModelHealthTransitionType =
  | "degraded"
  | "recovered"
  | "probe_failed";

/** Logs each breaker state transition. */
export function logModelHealthTransition({
  endpoint,
  transition,
  window,
  degradedForMs,
  expiresAt,
}: {
  endpoint: DegradedModelEndpointType;
  transition: ModelHealthTransitionType;
  window?: ModelHealthWindowType;
  degradedForMs?: number;
  expiresAt?: Date;
}): void {
  const { modelId, providerId, host } = endpoint;

  healthLogger.info(
    {
      modelId,
      providerId,
      // `host` is reserved by our log infrastructure, so the endpoint's host
      // goes out under a name of our own.
      modelHost: host,
      transition,
      ...(expiresAt
        ? { degradationLeaseExpiresAt: expiresAt.toISOString() }
        : {}),
      ...(window
        ? {
            attempts: window.attempts,
            providerErrors: window.providerErrors,
            errorRatio:
              window.attempts > 0
                ? window.providerErrors / window.attempts
                : null,
          }
        : {}),
      ...(degradedForMs !== undefined ? { degradedForMs } : {}),
    },
    "Model health transition"
  );
}
