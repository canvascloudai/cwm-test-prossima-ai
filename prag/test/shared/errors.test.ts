import { describe, expect, it } from "vitest";

import { normalizeError } from "../../src/shared/errors.js";

describe("normalizeError", () => {
  it("returns Error instances untouched", () => {
    const err = new Error("boom");
    expect(normalizeError(err)).toBe(err);
  });

  it("wraps thrown strings", () => {
    expect(normalizeError("boom").message).toBe("boom");
  });

  it("wraps thrown objects as JSON", () => {
    expect(normalizeError({ code: 42 }).message).toBe('{"code":42}');
  });

  it("survives non-serializable thrown values", () => {
    const circular: Record<string, unknown> = {};
    circular["self"] = circular;
    expect(normalizeError(circular).message).toBe(
      "Non-serializable thrown value"
    );
  });
});
