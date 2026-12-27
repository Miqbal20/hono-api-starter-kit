import pino from "pino";
import { env } from "../config/env.js";

function destinations() {
  if (!env.LOG_FILE) return process.stdout;
  // Each stream repeats the level: multistream otherwise defaults to "info".
  const level = env.LOG_LEVEL === "silent" ? "fatal" : env.LOG_LEVEL;
  return pino.multistream([
    { level, stream: process.stdout },
    { level, stream: pino.destination({ dest: env.LOG_FILE, mkdir: true, sync: true }) },
  ]);
}

export const logger = pino(
  {
    level: env.LOG_LEVEL,
    base: { service: "hono-boilerplate-template" },
    redact: ["password", "token", "refreshToken", "authorization", "*.password", "*.token", "*.refreshToken"],
  },
  destinations(),
);
