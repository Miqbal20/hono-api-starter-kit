import type { Context } from "hono";
import { env } from "../config/env.js";
import type { AppEnv } from "./router.js";

export interface RequestInfo {
  ip: string;
  requestId: string;
}

interface ConnectionSource {
  requestIP?: (request: Request) => { address: string } | null;
}

export function clientIp(c: Context<AppEnv>): string {
  if (env.TRUST_PROXY) {
    // The last entry is the one appended by our own proxy; earlier ones are client-controlled.
    const forwarded = c.req.header("X-Forwarded-For")?.split(",").at(-1)?.trim();
    if (forwarded) return forwarded;
  }
  // Bun passes its server as `env`; it is absent under `app.request()` and other adapters.
  const server = c.env as ConnectionSource | undefined;
  return server?.requestIP?.(c.req.raw)?.address ?? "unknown";
}

export function requestInfo(c: Context<AppEnv>): RequestInfo {
  return { ip: clientIp(c), requestId: c.var.requestId };
}
