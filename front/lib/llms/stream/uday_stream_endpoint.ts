import type { UdayStreamEndpointConfiguration } from "@app/lib/llms/stream/types/configuration";
import type { StreamEndpoint } from "@app/lib/model_constructors/stream/endpoint";
import type { Credentials } from "@app/lib/model_constructors/types/credentials";
import type { InputConfig } from "@app/lib/model_constructors/types/input/configuration";

// Like `StreamEndpointConstructor`, but with `UdayStreamEndpointConfiguration`.
export type UdayStreamEndpointConstructor<
  I = unknown,
  O = unknown,
  C extends InputConfig = InputConfig,
> = (new (
  credentials: Credentials
) => StreamEndpoint<I, O>) &
  UdayStreamEndpointConfiguration<C>;

// Infers `C` from the class's `configSchema` so `defaultReasoningEffort` is
// checked against the endpoint's supported efforts. Returns the class unchanged.
export function defineUdayStreamEndpoint<I, O, C extends InputConfig>(
  endpoint: UdayStreamEndpointConstructor<I, O, C>
): UdayStreamEndpointConstructor<I, O, C> {
  return endpoint;
}
