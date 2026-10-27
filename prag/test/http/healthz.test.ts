import { afterAll, describe, expect, it } from "vitest";

import { buildApp } from "../../src/http/app.js";
import { loadConfig } from "../../src/config.js";

const app = buildApp(loadConfig({ NODE_ENV: "test" }));

afterAll(async () => {
  await app.close();
});

describe("GET /healthz", () => {
  it("returns 200 with app metadata", async () => {
    const res = await app.inject({ method: "GET", url: "/healthz" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { status: string; app: string; version: string };
    expect(body.status).toBe("ok");
    expect(body.app).toBe("prag");
    expect(body.version.length).toBeGreaterThan(0);
  });
});
