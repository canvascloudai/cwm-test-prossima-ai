import { WithUdayZAiGlm53Config } from "@app/lib/llms/providers/fireworks/models/glm_five_dot_three";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { ZAiGlmFiveDotThreeGlobalFireworksStream } from "@app/lib/model_constructors/stream/endpoints/z_ai_glm_five_dot_three_global_fireworks";

export class UdayZAiGlmFiveDotThreeGlobalFireworksStream extends WithUdayZAiGlm53Config(
  ZAiGlmFiveDotThreeGlobalFireworksStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayZAiGlmFiveDotThreeGlobalFireworksStream);
