import { WithUdayClaudeFableFiveDotOneConfig } from "@app/lib/llms/providers/anthropic/models/claude_fable_five_dot_one";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { AnthropicClaudeFableFiveDotOneGlobalAnthropicStream } from "@app/lib/model_constructors/stream/endpoints/anthropic_claude_fable_five_dot_one_global_anthropic";

export class UdayAnthropicClaudeFableFiveDotOneGlobalAnthropicStream extends WithUdayClaudeFableFiveDotOneConfig(
  AnthropicClaudeFableFiveDotOneGlobalAnthropicStream
) {
  // Gating is inherited from Fable 5: the family stays behind the same flag.
  static readonly endpointFilter = {
    featureFlags: { contains: "claude_fable_5_feature" as const },
  };
}

defineUdayStreamEndpoint(
  UdayAnthropicClaudeFableFiveDotOneGlobalAnthropicStream
);
