import { WithUdayGoogleGeminiThreeDotFiveFlashConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_3_5_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { EU_AGENT_PLATFORM_ENDPOINT_FILTER } from "@app/lib/llms/utils/endpoint_filters";
import { GoogleGeminiThreeDotFiveFlashEuropeAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_3_5_flash_eu_agent_platform";

export class UdayGoogleGeminiThreeDotFiveFlashEuropeAgentPlatformStream extends WithUdayGoogleGeminiThreeDotFiveFlashConfig(
  GoogleGeminiThreeDotFiveFlashEuropeAgentPlatformStream
) {
  static readonly endpointFilter = EU_AGENT_PLATFORM_ENDPOINT_FILTER;
}

defineUdayStreamEndpoint(
  UdayGoogleGeminiThreeDotFiveFlashEuropeAgentPlatformStream
);
