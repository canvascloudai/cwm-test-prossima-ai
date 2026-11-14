import { WithUdayGptSixSolConfig } from "@app/lib/llms/providers/openai/models/gpt_six_sol";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { PREMIUM_MODEL_ENDPOINT_FILTER } from "@app/lib/llms/utils/endpoint_filters";
import { OpenAIGptSixSolGlobalOpenAIResponsesStream } from "@app/lib/model_constructors/stream/endpoints/openai_gpt_six_sol_global_openai_responses";

export class UdayOpenAIGptSixSolGlobalOpenAIResponsesStream extends WithUdayGptSixSolConfig(
  OpenAIGptSixSolGlobalOpenAIResponsesStream
) {
  static readonly endpointFilter = PREMIUM_MODEL_ENDPOINT_FILTER;
}

defineUdayStreamEndpoint(UdayOpenAIGptSixSolGlobalOpenAIResponsesStream);
