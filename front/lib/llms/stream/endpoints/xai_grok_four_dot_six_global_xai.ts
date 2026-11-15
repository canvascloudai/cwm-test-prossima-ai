import { WithUdayGrok46Config } from "@app/lib/llms/providers/xai/models/grok_four_dot_six";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { XaiGrokFourDotSixGlobalXaiStream } from "@app/lib/model_constructors/stream/endpoints/xai_grok_four_dot_six_global_xai";

export class UdayXaiGrokFourDotSixGlobalXaiStream extends WithUdayGrok46Config(
  XaiGrokFourDotSixGlobalXaiStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayXaiGrokFourDotSixGlobalXaiStream);
