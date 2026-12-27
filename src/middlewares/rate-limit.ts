import { rateLimiter } from "hono-rate-limiter";
import { env } from "../config/env.js";
import { clientIp } from "../lib/client-info.js";
import { TooManyRequestsError } from "../lib/errors.js";
import type { AppEnv } from "../lib/router.js";

const WINDOW_MS = 15 * 60 * 1000;

/**
 * Counts only failed attempts. The store is in memory, so the limit is per process:
 * use a shared store (e.g. Redis) when running several instances or on serverless.
 */
export function authRateLimit() {
  return rateLimiter<AppEnv>({
    windowMs: WINDOW_MS,
    limit: env.LOGIN_RATE_LIMIT_MAX,
    standardHeaders: "draft-7",
    skipSuccessfulRequests: true,
    keyGenerator: clientIp,
    handler: () => {
      throw new TooManyRequestsError("Too many failed attempts, try again later");
    },
  });
}
