import { WithUdayThinkingMachinesInklingConfig } from "@app/lib/llms/providers/fireworks/models/inkling";
import { defineUdayStreamEndpoint } from "@app/lib/llms/stream/uday_stream_endpoint";
import { ThinkingMachinesInklingGlobalFireworksStream } from "@app/lib/model_constructors/stream/endpoints/thinking_machines_inkling_global_fireworks";

export class UdayThinkingMachinesInklingGlobalFireworksStream extends WithUdayThinkingMachinesInklingConfig(
  ThinkingMachinesInklingGlobalFireworksStream
) {
  static readonly endpointFilter = {};
}

defineUdayStreamEndpoint(UdayThinkingMachinesInklingGlobalFireworksStream);
