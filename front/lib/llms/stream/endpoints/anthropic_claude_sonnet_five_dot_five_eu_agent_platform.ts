import { WithUdayClaudeSonnetFiveDotFiveConfig } from "@app/lib/llms/providers/anthropic/models/claude_sonnet_five_dot_five";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { EU_AGENT_PLATFORM_ENDPOINT_FILTER } from "@app/lib/llms/utils/endpoint_filters";
import { AnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/anthropic_claude_sonnet_five_dot_five_eu_agent_platform";

export class UdayAnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream extends WithUdayClaudeSonnetFiveDotFiveConfig(
  AnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream
) {
  static readonly endpointFilter = EU_AGENT_PLATFORM_ENDPOINT_FILTER;
}

defineUdayStreamEndpoint(
  UdayAnthropicClaudeSonnetFiveDotFiveEuropeAgentPlatformStream
);
