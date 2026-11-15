import { WithUdayGoogleGeminiThreeDotEightFlashConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_3_8_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { GoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_3_8_flash_global_agent_platform";

export class UdayGoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream extends WithUdayGoogleGeminiThreeDotEightFlashConfig(
  GoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(
  UdayGoogleGeminiThreeDotEightFlashGlobalAgentPlatformStream
);
