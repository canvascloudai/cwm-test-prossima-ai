/**
 * The app logger (CODING_RULES [GEN8]): all logging goes through pino — never
 * console.log.
 */
import pino from "pino";

import { getConfig } from "./config.js";

export const logger = pino({ level: getConfig().logLevel });

export function getLogger(name: string): pino.Logger {
  return logger.child({ name });
}
