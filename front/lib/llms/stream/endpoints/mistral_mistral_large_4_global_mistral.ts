import { WithUdayMistralLarge4Config } from "@app/lib/llms/providers/mistral/models/mistral_large_4";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { MistralMistralLarge4GlobalMistralStream } from "@app/lib/model_constructors/stream/endpoints/mistral_mistral_large_4_global_mistral";

export class UdayMistralMistralLarge4GlobalMistralStream extends WithUdayMistralLarge4Config(
  MistralMistralLarge4GlobalMistralStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayMistralMistralLarge4GlobalMistralStream);
