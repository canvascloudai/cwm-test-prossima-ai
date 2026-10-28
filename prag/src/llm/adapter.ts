import { z } from "zod";

import { normalizeError } from "../shared/errors.js";
import { Ok, Err, type Result } from "../shared/result.js";

/**
 * Provider-agnostic LLM adapter (ticket #348): OpenAI-compatible
 * /chat/completions with strict JSON-schema structured output. Rides any
 * serving endpoint that speaks the schema — the LiteLLM proxy in production,
 * any OpenAI-compatible server in dev. No vendor SDK; request timeouts are
 * config-driven. Resilience (retries, confidence routing) lands in T14.
 */

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
};

export type LlmErrorType = "not_configured" | "request_failed" | "bad_output";

export type LlmError = {
  type: LlmErrorType;
  message: string;
};

export class LlmRequestError extends Error {
  constructor(
    public readonly errorType: LlmErrorType,
    message: string
  ) {
    super(message);
    this.name = "LlmRequestError";
  }
}

const ChatResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable(),
        }),
      })
    )
    .min(1),
});
type ChatResponse = z.infer<typeof ChatResponseSchema>;

/** Strips optional markdown fences some models wrap JSON in. */
function stripJsonFences(text: string): string {
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(text.trim());
  return fenced?.[1] ?? text.trim();
}

export type StructuredRequest<T> = {
  system: string;
  user: string;
  /** Zod object schema; converted to a strict JSON schema for the request
   * and used to validate the model's output. */
  schema: z.ZodType<T>;
  schemaName: string;
};

export async function completeStructured<T>(
  config: LlmConfig,
  request: StructuredRequest<T>
): Promise<Result<T, LlmError>> {
  if (config.baseUrl === "" || config.apiKey === "" || config.model === "") {
    return new Err({
      type: "not_configured",
      message:
        "LLM adapter not configured — set LLM_BASE_URL, LLM_API_KEY and LLM_MODEL",
    });
  }

  const jsonSchema = z.toJSONSchema(request.schema, {
    target: "draft-2020-12",
  });
  const body = {
    model: config.model,
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.user },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: request.schemaName,
        strict: true,
        schema: jsonSchema,
      },
    },
  };

  let response: Response;
  try {
    response = await fetch(
      `${config.baseUrl.replace(/\/$/, "")}/chat/completions`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(config.timeoutMs),
      }
    );
  } catch (err) {
    return new Err({
      type: "request_failed",
      message: `LLM request failed: ${normalizeError(err).message}`,
    });
  }

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    return new Err({
      type: "request_failed",
      message: `LLM request returned ${String(response.status)}: ${detail}`,
    });
  }

  const raw: unknown = await response.json();
  const chat = ChatResponseSchema.safeParse(raw);
  if (!chat.success) {
    return new Err({
      type: "bad_output",
      message: `LLM response shape invalid: ${fromIssue(chat.error)}`,
    });
  }
  const content = chat.data.choices[0]?.message.content ?? "";
  const parsed = request.schema.safeParse(JSON.parse(stripJsonFences(content)));
  if (!parsed.success) {
    return new Err({
      type: "bad_output",
      message: `LLM output failed schema validation: ${fromIssue(parsed.error)}`,
    });
  }
  return new Ok(parsed.data);
}

function fromIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "unknown validation failure";
}

/** Test seam: parse a canned completion through the same schema path the
 * adapter uses, without a server. */
export function parseStructuredOutput<T>(
  schema: z.ZodType<T>,
  content: string
): Result<T, LlmError> {
  let value: unknown;
  try {
    value = JSON.parse(stripJsonFences(content));
  } catch (err) {
    return new Err({
      type: "bad_output",
      message: `LLM output was not JSON: ${normalizeError(err).message}`,
    });
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return new Err({
      type: "bad_output",
      message: `LLM output failed schema validation: ${fromIssue(parsed.error)}`,
    });
  }
  return new Ok(parsed.data);
}

export type { ChatResponse };
