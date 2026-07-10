import type { Context } from "hono";

type ValidationTarget = "json" | "query" | "param";

/**
 * Reads data already checked by the route's OpenAPI request schema
 * (validated via the app's defaultHook, see src/lib/create-app.ts).
 * The cast is confined to this one place because controllers take a
 * plain Context, not the route's inferred env.
 */
export function getValidated<T>(c: Context, target: ValidationTarget): T {
  return c.req.valid(target as never) as T;
}
