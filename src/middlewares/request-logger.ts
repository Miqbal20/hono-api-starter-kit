import { createMiddleware } from "hono/factory";
import { logger } from "../lib/logger.js";
import type { AppEnv } from "../lib/router.js";

export const requestLogger = createMiddleware<AppEnv>(async (c, next) => {
  const start = Date.now();
  await next();

  logger.info(
    {
      requestId: c.var.requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    },
    "request completed",
  );
});
