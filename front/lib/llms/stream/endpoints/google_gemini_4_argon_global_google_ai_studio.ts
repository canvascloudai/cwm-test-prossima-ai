import { WithUdayGoogleGeminiFourArgonConfig } from "@app/lib/llms/providers/google_ai_studio/models/gemini_4_argon";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { GoogleGeminiFourArgonGlobalGoogleAiStudioStream } from "@app/lib/model_constructors/stream/endpoints/google_gemini_4_argon_global_google_ai_studio";

export class UdayGoogleGeminiFourArgonGlobalGoogleAiStudioStream extends WithUdayGoogleGeminiFourArgonConfig(
  GoogleGeminiFourArgonGlobalGoogleAiStudioStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayGoogleGeminiFourArgonGlobalGoogleAiStudioStream);
