import { WithUdayGoogleGeminiThreeDotSixFlashConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_3_6_flash";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { EU_AGENT_PLATFORM_ENDPOINT_FILTER } from "@app/lib/llms/utils/endpoint_filters";
import { GoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_3_6_flash_eu_agent_platform";

export class UdayGoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream extends WithUdayGoogleGeminiThreeDotSixFlashConfig(
  GoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream
) {
  static readonly endpointFilter = EU_AGENT_PLATFORM_ENDPOINT_FILTER;
}

defineUdayStreamEndpoint(
  UdayGoogleGeminiThreeDotSixFlashEuropeAgentPlatformStream
);
