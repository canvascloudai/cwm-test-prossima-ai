/**
 * Datadog instrumentation for conversation pruning. The pruning code itself only produces
 * ConversationPruningStats as plain data. This module derives the metrics from that data and is
 * the only file here that talks to StatsD, so the decision logic stays free of I/O and tests can
 * assert on data instead of mocking a metrics client.
 */

import type { ConversationPruningStats } from "@app/lib/api/assistant/conversation_rendering/window_types";
import type {
  ModelIdType,
  ModelProviderIdType,
} from "@app/types/assistant/models/types";

export type { ConversationPruningStats } from "@app/lib/api/assistant/conversation_rendering/window_types";

type ConversationRenderingOutcome = "fits" | "pruned";

type ConversationRenderingMetrics = {
  outcome: ConversationRenderingOutcome;
  // True when the rendered context remains above the proactive pruning budget. This can happen
  // because the remaining tool results are pending, less than one pruning checkpoint is eligible,
  // or non-tool history alone exceeds the budget.
  saturated: boolean;
  overBudget: boolean;
  tokensOverBudget: number;
  prunedTokens: number;
};

export function computeConversationRenderingMetrics(
  stats: ConversationPruningStats
): ConversationRenderingMetrics {
  const prunedTokens = stats.totalTokensBefore - stats.totalTokensAfterPruning;
  const tokensOverBudget = Math.max(
    stats.totalTokensAfterPruning - stats.budgetForInteractions,
    0
  );

  return {
    outcome: prunedTokens > 0 ? "pruned" : "fits",
    saturated: stats.totalTokensAfterPruning > stats.pruningBudget,
    overBudget: tokensOverBudget > 0,
    tokensOverBudget,
    prunedTokens,
  };
}

// renderConversationForModel has several callers with different budgets (the agent loop, Uday
// app history injection, reinforcement batches, operator scripts). Mixing them into one series
// would skew the outcome and saturation distributions, so emission is opt-in: callers that want
// their renders measured pass a caller name, everyone else emits nothing.
export type ConversationRenderingMetricsCaller = "agent_loop";

export function emitConversationRenderingMetrics(_args: {
  stats: ConversationPruningStats;
  caller: ConversationRenderingMetricsCaller;
  providerId: ModelProviderIdType;
  modelId: ModelIdType;
  contextSize: number;
  tokensUsed: number;
}): void {
  // Metrics-only sink: StatsD was removed from this stack (dd-391 purge), so
  // emission no-ops. The signature is kept so callers (conversation_window_core)
  // and the metrics computation (computeConversationRenderingMetrics, still
  // exercised by tests) stay unchanged.
}

// Failed renders never reach the success emission above. This counter pairs with the renders
// counter the way llm_error.count pairs with llm_success.count.
export function emitConversationRenderingError({
  kind,
  caller,
  providerId,
  modelId,
}: {
  kind: "context_overflow" | "no_messages";
  caller: ConversationRenderingMetricsCaller;
  providerId: ModelProviderIdType;
  modelId: ModelIdType;
}): void {
}
