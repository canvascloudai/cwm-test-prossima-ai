import type { FastifyInstance } from "fastify";

import { getConfig } from "../../config.js";

export function registerHealthzRoute(app: FastifyInstance): void {
  app.get("/healthz", async () => {
    const config = getConfig();
    return { status: "ok", app: "prag", version: config.appVersion };
  });
}
