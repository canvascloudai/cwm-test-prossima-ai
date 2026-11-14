import { WithUdayGptSixLunaConfig } from "@app/lib/llms/providers/openai/models/gpt_six_luna";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { OpenAIGptSixLunaGlobalOpenAIResponsesStream } from "@app/lib/model_constructors/stream/endpoints/openai_gpt_six_luna_global_openai_responses";

export class UdayOpenAIGptSixLunaGlobalOpenAIResponsesStream extends WithUdayGptSixLunaConfig(
  OpenAIGptSixLunaGlobalOpenAIResponsesStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayOpenAIGptSixLunaGlobalOpenAIResponsesStream);
