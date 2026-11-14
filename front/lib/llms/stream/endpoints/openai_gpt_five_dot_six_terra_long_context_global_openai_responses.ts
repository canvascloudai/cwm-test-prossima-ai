import { WithUdayGptFiveDotSixTerraLongContextConfig } from "@app/lib/llms/providers/openai/models/gpt_five_dot_six_terra_long_context";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { OpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream } from "@app/lib/model_constructors/stream/endpoints/openai_gpt_five_dot_six_terra_long_context_global_openai_responses";

export class UdayOpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream extends WithUdayGptFiveDotSixTerraLongContextConfig(
  OpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream
) {
  static readonly endpointFilter = {
    featureFlags: { contains: "gpt_5_6_terra_long_context" as const },
  };
}

defineUdayStreamEndpoint(
  UdayOpenAIGptFiveDotSixTerraLongContextGlobalOpenAIResponsesStream
);
