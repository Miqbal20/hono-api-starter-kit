import { OpenAPIHono, createRoute, z, type RouteConfig } from "@hono/zod-openapi";
import type { Handler } from "hono";
import { ValidationError } from "../utils/errors.js";
import { requirePermission } from "../middlewares/auth.js";

export function createOpenAPIApp() {
  return new OpenAPIHono({
    defaultHook: (result) => {
      if (!result.success) {
        throw new ValidationError("Validation failed", z.flattenError(result.error).fieldErrors);
      }
    },
  });
}

export const BEARER_AUTH = [{ Bearer: [] }];

/**
 * Registers an OpenAPI route gated behind a permission check.
 * `route.method`/`route.path` are read once and reused for both the
 * permission middleware and the route registration, so the two can't
 * drift out of sync the way two separate literals could.
 */
export function protectedRoute(app: OpenAPIHono, permission: string, route: RouteConfig, handler: Handler<any, any, any>) {
  const method = route.method as "get" | "post" | "put" | "delete" | "patch";
  app[method](route.path, requirePermission(permission));
  app.openapi(createRoute(route) as never, handler as never);
}
