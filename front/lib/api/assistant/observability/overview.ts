import type { opensearchtypes as estypes } from "@opensearch-project/opensearch";
import { ElasticsearchError } from "@app/lib/api/elasticsearch";
import { bucketsToArray } from "@app/lib/api/elasticsearch";
import { searchAnalytics } from "@app/lib/api/elasticsearch";
import { AGENT_MESSAGE_STATUSES_TO_TRACK } from "@app/types/assistant/conversation";
import { buildAgentAnalyticsBaseQuery } from "@app/lib/api/assistant/observability/utils";
import { resolveConsumptionPeriod } from "@app/lib/api/analytics/consumption/period";
import {
  AGENT_MESSAGE_ID_FIELD,
  buildConsumptionScopeQuery,
  CARDINALITY_PRECISION_THRESHOLD,
  CONSUMPTION_DIMENSION_FIELDS,
  CONVERSATION_ID_FIELD,
} from "@app/lib/api/analytics/consumption/scope";
import { searchConsumptionAnalytics } from "@app/lib/api/elasticsearch";
import type { Authenticator } from "@app/lib/auth";
import type { Result } from "@app/types/shared/result";
import { Err, Ok } from "@app/types/shared/result";
import type { estypes } from "@elastic/elasticsearch";

export type AgentOverview = {
  activeUsers: number;
  conversationCount: number;
  messageCount: number;
};

type OverviewAggs = {
  active_users?: { value?: number };
  conversations?: { value?: number };
  total_messages?: { value?: number };
};

export async function fetchAgentOverview(
  auth: Authenticator,
  {
    agentId,
    days,
    version,
  }: {
    agentId: string;
    days: number;
    version?: string;
  }
): Promise<Result<AgentOverview, Error>> {
  const period = await resolveConsumptionPeriod(auth, { kind: "days", days });

  const extraFilters: estypes.QueryDslQueryContainer[] = [];
  if (version) {
    extraFilters.push({ term: { "agent.version": version } });
  }

  const query = buildConsumptionScopeQuery({
    auth,
    startDate: period.startDate,
    endDate: period.endDate,
    filter: { agents: [agentId] },
    extraFilters,
  });

  const aggregations: Record<string, estypes.AggregationsAggregationContainer> =
    {
      active_users: {
        cardinality: {
          field: CONSUMPTION_DIMENSION_FIELDS.user,
          precision_threshold: CARDINALITY_PRECISION_THRESHOLD,
        },
      },
      conversations: {
        cardinality: {
          field: CONVERSATION_ID_FIELD,
          precision_threshold: CARDINALITY_PRECISION_THRESHOLD,
        },
      },
      total_messages: {
        cardinality: {
          field: AGENT_MESSAGE_ID_FIELD,
          precision_threshold: CARDINALITY_PRECISION_THRESHOLD,
        },
      },
    };

  const result = await searchConsumptionAnalytics<never, OverviewAggs>(query, {
    aggregations,
    size: 0,
  });

  if (result.isErr()) {
    return new Err(new Error(result.error.message));
  }

  const aggs = result.value.aggregations;

  return new Ok({
    activeUsers: Math.round(aggs?.active_users?.value ?? 0),
    conversationCount: Math.round(aggs?.conversations?.value ?? 0),
    messageCount: Math.round(aggs?.total_messages?.value ?? 0),
  });
}

export type AgentCostStats = {
  totalCostCredits: number | null;
  avgCostCredits: number | null;
  medianCostCredits: number | null;
};

const EMPTY_COST_STATS: AgentCostStats = {
  totalCostCredits: null,
  avgCostCredits: null,
  medianCostCredits: null,
};

type KeyedTDigestPercentiles = Omit<
  estypes.AggregationsTDigestPercentilesAggregate,
  "values"
> & {
  values: Record<string, number | null>;
};

type CostAgentBucket = {
  key: string;
  total_cost?: estypes.AggregationsValueAggregate;
  avg_cost?: estypes.AggregationsValueAggregate;
  median_cost?: KeyedTDigestPercentiles;
};

type AgentCostStatsAggs = {
  by_agent?: estypes.AggregationsMultiBucketAggregate<CostAgentBucket>;
};

export async function fetchAgentCostStats(
  auth: Authenticator,
  {
    agentIds,
    days,
    startDate,
    endDate,
    version,
  }: {
    agentIds: string[];
    days?: number;
    startDate?: string;
    endDate?: string;
    version?: string;
  }
): Promise<Result<Map<string, AgentCostStats>, ElasticsearchError>> {
  if (agentIds.length === 0) {
    return new Ok(new Map());
  }

  const baseQuery = buildAgentAnalyticsBaseQuery({
    workspaceId: auth.getNonNullableWorkspace().sId,
    agentIds,
    days,
    startDate,
    endDate,
    version,
  });

  const query: estypes.QueryDslQueryContainer = {
    bool: {
      filter: [
        baseQuery,
        // Mirror the billed scope: failed messages carry a non-zero
        // `cost.full_awu` in the index but are never billed by Metronome.
        { terms: { status: AGENT_MESSAGE_STATUSES_TO_TRACK } },
        { range: { "cost.full_awu": { gt: 0 } } },
      ],
    },
  };

  const result = await searchAnalytics<never, AgentCostStatsAggs>(query, {
    aggregations: {
      by_agent: {
        terms: { field: "agent_id", size: agentIds.length },
        aggs: {
          total_cost: { sum: { field: "cost.full_awu" } },
          avg_cost: { avg: { field: "cost.full_awu" } },
          median_cost: {
            percentiles: { field: "cost.full_awu", percents: [50] },
          },
        },
      },
    },
    size: 0,
  });

  if (result.isErr()) {
    return result;
  }

  const buckets = bucketsToArray<CostAgentBucket>(
    result.value.aggregations?.by_agent?.buckets
  );

  return new Ok(
    new Map(
      buckets.map((bucket) => [
        String(bucket.key),
        {
          totalCostCredits: bucket.total_cost?.value ?? null,
          avgCostCredits: bucket.avg_cost?.value ?? null,
          medianCostCredits: bucket.median_cost?.values?.["50.0"] ?? null,
        },
      ])
    )
  );
}

export function getAgentCostStats(
  map: Map<string, AgentCostStats>,
  agentId: string
): AgentCostStats {
  return map.get(agentId) ?? EMPTY_COST_STATS;
}
