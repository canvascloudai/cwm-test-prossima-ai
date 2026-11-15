/**
 * Shared LLM attempt telemetry types. Structured logs are built from the same
 * normalized values so their dimensions cannot drift.
 */
import type { LLMErrorType } from "@app/lib/api/llm/types/errors";
import type { ServiceTier } from "@app/lib/model_constructors/types/input/configuration";
import type { ErrorSource } from "@app/lib/model_constructors/types/output/events";
import type { ReasoningEffort } from "@app/types/assistant/models/types";

export type LLMTelemetrySurface = "stream" | "batch";
export type LLMAttemptOutcome = "success" | "error" | "success_without_usage";

export type LLMAttemptOutcomeTelemetry =
  | {
      outcome: "error";
      errorType: LLMErrorType | "flex_unavailable";
      errorSource: ErrorSource;
    }
  | {
      outcome: Exclude<LLMAttemptOutcome, "error">;
    };

export function llmAttemptLogFields({
  durationMs,
  timeToFirstEventMs,
  timeToFirstTokenMs,
  requestedReasoningEffort,
  serviceTier,
  surface,
}: {
  durationMs?: number;
  timeToFirstEventMs?: number;
  timeToFirstTokenMs?: number;
  requestedReasoningEffort: ReasoningEffort | null;
  serviceTier?: ServiceTier;
  surface: LLMTelemetrySurface;
}): {
  durationMs?: number;
  timeToFirstEventMs?: number;
  timeToFirstTokenMs?: number;
  requestedReasoningEffort: ReasoningEffort | null;
  serviceTier?: ServiceTier;
  surface: LLMTelemetrySurface;
} {
  return {
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(timeToFirstEventMs !== undefined ? { timeToFirstEventMs } : {}),
    ...(timeToFirstTokenMs !== undefined ? { timeToFirstTokenMs } : {}),
    requestedReasoningEffort,
    ...(serviceTier !== undefined ? { serviceTier } : {}),
    surface,
  };
}
