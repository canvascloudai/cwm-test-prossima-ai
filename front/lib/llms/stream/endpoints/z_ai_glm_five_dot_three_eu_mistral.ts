import { WithUdayZAiGlm53Config } from "@app/lib/llms/providers/fireworks/models/glm_five_dot_three";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { ZAiGlmFiveDotThreeEuropeMistralStream } from "@app/lib/model_constructors/stream/endpoints/z_ai_glm_five_dot_three_eu_mistral";

export class UdayZAiGlmFiveDotThreeEuropeMistralStream extends WithUdayZAiGlm53Config(
  ZAiGlmFiveDotThreeEuropeMistralStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayZAiGlmFiveDotThreeEuropeMistralStream);
