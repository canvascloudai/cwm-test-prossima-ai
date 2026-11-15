import { WithUdayDeepSeekDeepSeekV41FlashConfig } from "@app/lib/llms/providers/fireworks/models/deepseek_v_four_dot_one_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { DeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream } from "@app/lib/model_constructors/stream/endpoints/deepseek_deepseek_v_four_dot_one_flash_global_fireworks";

export class UdayDeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream extends WithUdayDeepSeekDeepSeekV41FlashConfig(
  DeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(
  UdayDeepSeekDeepSeekVFourDotOneFlashGlobalFireworksStream
);
