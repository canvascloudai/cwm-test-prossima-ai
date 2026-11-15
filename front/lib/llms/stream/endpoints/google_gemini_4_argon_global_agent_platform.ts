import { WithUdayGoogleGeminiFourArgonConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_4_argon";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { GoogleGeminiFourArgonGlobalAgentPlatformStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_4_argon_global_agent_platform";

export class UdayGoogleGeminiFourArgonGlobalAgentPlatformStream extends WithUdayGoogleGeminiFourArgonConfig(
  GoogleGeminiFourArgonGlobalAgentPlatformStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayGoogleGeminiFourArgonGlobalAgentPlatformStream);
