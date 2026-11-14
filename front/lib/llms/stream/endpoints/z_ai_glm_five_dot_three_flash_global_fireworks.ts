import { WithUdayZAiGlm53FlashConfig } from "@app/lib/llms/providers/fireworks/models/glm_five_dot_three_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { ZAiGlmFiveDotThreeFlashGlobalFireworksStream } from "@app/lib/model_constructors/stream/endpoints/z_ai_glm_five_dot_three_flash_global_fireworks";

export class UdayZAiGlmFiveDotThreeFlashGlobalFireworksStream extends WithUdayZAiGlm53FlashConfig(
  ZAiGlmFiveDotThreeFlashGlobalFireworksStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayZAiGlmFiveDotThreeFlashGlobalFireworksStream);
