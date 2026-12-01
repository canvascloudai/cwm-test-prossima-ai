// @vitest-environment node

// @vitest-environment node
import { rawOutputToEvents } from "@app/lib/model_constructors/sdk/openai_completions/converters/output/utils";
import type { EndpointMetadata } from "@app/lib/model_constructors/types/endpoint_metadata";
import { LITELLM_HOST } from "@app/lib/model_constructors/types/hosts";
import { BEDROCK_LAB } from "@app/lib/model_constructors/types/labs";
import { GLM47FLASH } from "@app/lib/model_constructors/types/models";
import type { ModelResponseEvent } from "@app/lib/model_constructors/types/output/events";
import { GLOBAL } from "@app/lib/model_constructors/types/regions";
import type { ChatCompletionChunk } from "openai/resources/chat/completions";
import { describe, expect, it } from "vitest";
import { convertToOldEvent } from "@app/lib/api/llm/transitionLLM";
import type { LLMClientMetadata } from "@app/lib/api/llm/types/options";
import { openaiStreamErrorToErrorEvent } from "@app/lib/model_constructors/sdk/openai_shared/stream_error";
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "openai";

const metadataBedrock: EndpointMetadata = {
  lab: BEDROCK_LAB,
  host: LITELLM_HOST,
  region: GLOBAL,
  model: GLM47FLASH,
};
// Minimal chat-completion chunk builder: one choice, OpenAI streaming shape.
function chunk(
  delta: ChatCompletionChunk["choices"][number]["delta"],
  finishReason: ChatCompletionChunk["choices"][number]["finish_reason"] = null,
  extra: Partial<ChatCompletionChunk> = {}
): ChatCompletionChunk {
  return {
    id: "chatcmpl-test",
    object: "chat.completion.chunk",
    created: 0,
    model: GLM47FLASH,
    choices: [{ index: 0, finish_reason: finishReason, delta }],
    ...extra,
  };
}
async function collect(
  chunks: ChatCompletionChunk[]
): Promise<ModelResponseEvent[]> {
  const events: ModelResponseEvent[] = [];
  async function* stream(): AsyncGenerator<ChatCompletionChunk> {
    yield* chunks;
  }
  for await (const event of rawOutputToEvents(stream(), metadataBedrock)) {
    events.push(event);
  }
  return events;
}
describe("rawOutputToEvents", () => {
  // Byte-captured from the live LiteLLM/Bedrock proxy 2026-11-18: a FORCED
  // tool call (tool_choice names the function) streams as tool_calls deltas
  // terminated by finish_reason "stop" — not "tool_calls". The schedule
  // generator (runMultiActionsAgent + forceToolCall) resolves to glm-4-7-flash
  // and its set_schedule call was silently dropped on this shape, surfacing as
  // "Unable to generate a schedule. Please try rephrasing." for every input.
  it("emits complete tool calls when the stream ends with finish_reason stop (forced tool call, LiteLLM/Bedrock shape)", async () => {
    const events = await collect([
      chunk({}),
      chunk({
        tool_calls: [
          {
            id: "tooluse_K8uEDUjNaawYKSW4od92QG",
            type: "function",
            index: 0,
            function: { name: "set_schedule", arguments: "" },
          },
        ],
      }),
      chunk({
        tool_calls: [
          {
            type: "function",
            index: 0,
            function: {
              arguments:
                '{"cron":"0 9 * * *","timezone":"Asia/Calcutta","type":"cron"}',
            },
          },
        ],
      }),
      chunk({}, "stop"),
      chunk({}),
      chunk({}, null, {
        usage: {
          prompt_tokens: 1450,
          completion_tokens: 23,
          total_tokens: 1473,
        },
      }),
    ]);
    const toolCall = events.find((e) => e.type === "tool_call");
    expect(toolCall).toBeDefined();
    expect(toolCall).toEqual({
      type: "tool_call",
      content: {
        id: "tooluse_K8uEDUjNaawYKSW4od92QG",
        name: "set_schedule",
        arguments: {
          cron: "0 9 * * *",
          timezone: "Asia/Calcutta",
          type: "cron",
        },
      },
      metadataBedrock,
    });
    // The call must also reach the aggregated contents (actions are read from
    // there downstream).
    const success = events.find((e) => e.type === "success");
    expect(success).toBeDefined();
    const aggregated =
      success?.type === "success" ? success.content.aggregated : [];
    expect(aggregated).toEqual([
      {
        type: "tool_call",
        content: {
          id: "tooluse_K8uEDUjNaawYKSW4od92QG",
          name: "set_schedule",
          arguments: {
            cron: "0 9 * * *",
            timezone: "Asia/Calcutta",
            type: "cron",
          },
        },
        metadataBedrock,
      },
    ]);
  });
  it("keeps text-only stop streams text-only", async () => {
    const events = await collect([
      chunk({ content: "Hello" }),
      chunk({}, "stop"),
    ]);
    expect(events.filter((e) => e.type === "tool_call")).toEqual([]);
    const text = events.find((e) => e.type === "text");
    expect(text).toBeDefined();
  });
  it("still drops incomplete tool calls on stop (no id or name)", async () => {
    // A truncated stream: argument deltas arrived but the id/name chunk never
    // did. Emitting a call without identity would corrupt action handling.
    const events = await collect([
      chunk({
        tool_calls: [
          {
            type: "function",
            index: 0,
            function: { arguments: '{"cron":"0 9' },
          },
        ],
      }),
      chunk({}, "stop"),
    ]);
    expect(events.filter((e) => e.type === "tool_call")).toEqual([]);
  });
  it("still emits tool calls on finish_reason tool_calls (regression lock)", async () => {
    const events = await collect([
      chunk({
        tool_calls: [
          {
            id: "tooluse_reg1",
            type: "function",
            index: 0,
            function: { name: "set_schedule", arguments: "{}" },
          },
        ],
      }),
      chunk({}, "tool_calls"),
    ]);
    expect(events.filter((e) => e.type === "tool_call")).toHaveLength(1);
  });
});

const metadata: EndpointMetadata = {
  lab: "z_ai",
  host: "fireworks",
  region: "global",
  model: "glm-5p3",
};
function streamErrorToErrorEvent(metadata: EndpointMetadata, error: unknown) {
  return openaiStreamErrorToErrorEvent(metadata, error, "Fireworks");
}
const llmMetadata: LLMClientMetadata = {
  clientId: "fireworks",
  inferenceProvider: "fireworks",
  modelId: "accounts/fireworks/models/glm-5p3",
};
describe("streamErrorToErrorEvent", () => {
  it.each([
    [400, "invalid_request_error", "uday"],
    [422, "invalid_request_error", "uday"],
    [401, "authentication_error", "uday"],
    [403, "permission_error", "uday"],
    [404, "not_found_error", "uday"],
    [429, "rate_limit_error", "uday"],
    [503, "overloaded_error", "provider"],
  ] as const)("maps HTTP %i to %s from %s", (status, expectedType, errorSource) => {
    const err = new APIError(status, {}, "http failure", undefined);
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe(expectedType);
    expect(result.content.errorSource).toBe(errorSource);
  });
  it("maps a generic 5xx status to server_error from the provider", () => {
    const err = new APIError(500, {}, "kaboom", undefined);
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("server_error");
    expect(result.content.errorSource).toBe("provider");
  });
  // A statusless SSE `APIError` can be a permanent request/model error, not only
  // a transient outage, so it stays a non-retryable unknown_error (attributed to
  // the provider) rather than becoming a retryable server_error.
  it("maps a generic statusless SSE APIError to a non-retryable unknown_error", () => {
    const err = new APIError(
      undefined,
      { message: "generation failed" },
      "generation failed",
      undefined
    );
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("unknown_error");
    expect(result.content.errorSource).toBe("provider");
    expect(convertToOldEvent(result, llmMetadata)).toMatchObject({
      type: "error",
      content: { type: "unknown_error", isRetryable: false },
    });
  });
  it("does not turn a statusless SSE payload with a permanent error code into a retryable server_error", () => {
    const err = new APIError(
      undefined,
      { code: "context_length_exceeded", message: "too many tokens" },
      "too many tokens",
      undefined
    );
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("unknown_error");
    expect(result.content.errorSource).toBe("provider");
    expect(convertToOldEvent(result, llmMetadata)).toMatchObject({
      type: "error",
      content: { type: "unknown_error", isRetryable: false },
    });
  });
  it("maps APIConnectionTimeoutError to a retryable timeout_error without blaming the provider", () => {
    const err = new APIConnectionTimeoutError({ message: "request timed out" });
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("timeout_error");
    expect(result.content.errorSource).toBe("unknown");
    expect(convertToOldEvent(result, llmMetadata)).toMatchObject({
      type: "error",
      content: { type: "timeout_error", isRetryable: true },
    });
  });
  it("maps an unrecognized 4xx status to a Uday invalid_request_error", () => {
    const err = new APIError(418, {}, "teapot", undefined);
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("invalid_request_error");
    expect(result.content.errorSource).toBe("uday");
  });
  it("maps APIConnectionError to a network_error without blaming the provider", () => {
    const err = new APIConnectionError({ message: "connection reset" });
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("network_error");
    expect(result.content.errorSource).toBe("unknown");
    expect(result.content.originalError).toBe(err);
  });
  it("does not attribute a client abort to the provider", () => {
    const result = streamErrorToErrorEvent(
      metadata,
      new APIUserAbortError({ message: "cancelled" })
    );
    expect(result.content.type).toBe("unknown_error");
    expect(result.content.errorSource).toBe("unknown");
  });
  it("maps an undici socket termination to a network_error without blaming the provider", () => {
    const err = new TypeError("terminated", {
      cause: Object.assign(new Error("other side closed"), {
        code: "UND_ERR_SOCKET",
      }),
    });
    const result = streamErrorToErrorEvent(metadata, err);
    expect(result.content.type).toBe("network_error");
    expect(result.content.errorSource).toBe("unknown");
    expect(result.content.message).toContain("UND_ERR_SOCKET");
  });
  it("serializes a Fireworks socket termination as a retryable network error", () => {
    const event = streamErrorToErrorEvent(
      metadata,
      new TypeError("terminated", {
        cause: Object.assign(new Error("other side closed"), {
          code: "UND_ERR_SOCKET",
        }),
      })
    );
    expect(convertToOldEvent(event, llmMetadata)).toMatchObject({
      type: "error",
      content: {
        type: "network_error",
        errorSource: "unknown",
        isRetryable: true,
      },
    });
  });
  it("serializes a client abort as a non-retryable unknown error", () => {
    const event = streamErrorToErrorEvent(
      metadata,
      new APIUserAbortError({ message: "cancelled" })
    );
    expect(convertToOldEvent(event, llmMetadata)).toMatchObject({
      type: "error",
      content: {
        type: "unknown_error",
        errorSource: "unknown",
        isRetryable: false,
      },
    });
  });
  it("does not attribute an arbitrary exception to the provider", () => {
    const result = streamErrorToErrorEvent(
      metadata,
      new SyntaxError("unexpected token")
    );
    expect(result.content.type).toBe("unknown_error");
    expect(result.content.errorSource).toBe("unknown");
  });
});
