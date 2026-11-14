import { WithUdayGoogleGeminiThreeDotSevenFlashConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_3_7_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { GoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_3_7_flash_global_agent_platform";

export class UdayGoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream extends WithUdayGoogleGeminiThreeDotSevenFlashConfig(
  GoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(
  UdayGoogleGeminiThreeDotSevenFlashGlobalAgentPlatformStream
);
