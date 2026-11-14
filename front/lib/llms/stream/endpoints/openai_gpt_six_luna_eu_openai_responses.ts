import { WithUdayGptSixLunaConfig } from "@app/lib/llms/providers/openai/models/gpt_six_luna";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { OpenAIGptSixLunaEuropeOpenAIResponsesStream } from "@app/lib/model_constructors/stream/endpoints/openai_gpt_six_luna_eu_openai_responses";

export class UdayOpenAIGptSixLunaEuropeOpenAIResponsesStream extends WithUdayGptSixLunaConfig(
  OpenAIGptSixLunaEuropeOpenAIResponsesStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayOpenAIGptSixLunaEuropeOpenAIResponsesStream);
