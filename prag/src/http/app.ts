import Fastify from "fastify";
import type { FastifyInstance } from "fastify";

import type { PragConfig } from "../config.js";
import { registerHealthzRoute } from "./routes/healthz.js";

export function buildApp(config: PragConfig): FastifyInstance {
  const app = Fastify({ logger: { level: config.logLevel } });
  registerHealthzRoute(app);
  return app;
}
