import { WithUdayGptSixDotOneSolConfig } from "@app/lib/llms/providers/openai/models/gpt_six_dot_one_sol";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { PREMIUM_MODEL_ENDPOINT_FILTER } from "@app/lib/llms/utils/endpoint_filters";
import { OpenAIGptSixDotOneSolEuropeOpenAIResponsesStream } from "@app/lib/model_constructors/stream/endpoints/openai_gpt_six_dot_one_sol_eu_openai_responses";

export class UdayOpenAIGptSixDotOneSolEuropeOpenAIResponsesStream extends WithUdayGptSixDotOneSolConfig(
  OpenAIGptSixDotOneSolEuropeOpenAIResponsesStream
) {
  static readonly endpointFilter = PREMIUM_MODEL_ENDPOINT_FILTER;
}

defineUdayStreamEndpoint(UdayOpenAIGptSixDotOneSolEuropeOpenAIResponsesStream);
