import { WithUdayGrok47Config } from "@app/lib/llms/providers/xai/models/grok_four_dot_seven";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { XaiGrokFourDotSevenGlobalXaiStream } from "@app/lib/model_constructors/stream/endpoints/xai_grok_four_dot_seven_global_xai";

export class UdayXaiGrokFourDotSevenGlobalXaiStream extends WithUdayGrok47Config(
  XaiGrokFourDotSevenGlobalXaiStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayXaiGrokFourDotSevenGlobalXaiStream);
