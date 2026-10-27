import { getConfig } from "./config.js";
import { buildApp } from "./http/app.js";
import { logger } from "./logger.js";

async function main(): Promise<void> {
  const config = getConfig();
  const app = buildApp(config);

  const shutdown = async (): Promise<void> => {
    await app.close();
  };
  process.on("SIGTERM", () => {
    void shutdown();
  });
  process.on("SIGINT", () => {
    void shutdown();
  });

  await app.listen({ port: config.port, host: config.host });
  logger.info({ port: config.port, host: config.host }, "prag app listening");
}

void main();
