import { WithUdayClaudeSonnetFiveDotFiveConfig } from "@app/lib/llms/providers/anthropic/models/claude_sonnet_five_dot_five";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { AnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream } from "@app/lib/model_constructors/stream/endpoints/anthropic_claude_sonnet_five_dot_five_global_anthropic";

export class UdayAnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream extends WithUdayClaudeSonnetFiveDotFiveConfig(
  AnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(
  UdayAnthropicClaudeSonnetFiveDotFiveGlobalAnthropicStream
);
