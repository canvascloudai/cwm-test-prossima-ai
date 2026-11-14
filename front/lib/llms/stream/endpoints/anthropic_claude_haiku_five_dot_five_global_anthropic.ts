import { WithUdayClaudeHaikuFiveDotFiveConfig } from "@app/lib/llms/providers/anthropic/models/claude_haiku_five_dot_five";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { AnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream } from "@app/lib/model_constructors/stream/endpoints/anthropic_claude_haiku_five_dot_five_global_anthropic";

export class UdayAnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream extends WithUdayClaudeHaikuFiveDotFiveConfig(
  AnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(
  UdayAnthropicClaudeHaikuFiveDotFiveGlobalAnthropicStream
);
