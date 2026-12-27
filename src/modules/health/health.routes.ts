import { createRoute } from "@hono/zod-openapi";
import { jsonContent, successSchema } from "../../lib/openapi.js";
import { successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { healthSchema } from "./health.schema.js";

export const healthRoutes = createRouter();

healthRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Health"],
    summary: "Health check",
    responses: {
      200: jsonContent(successSchema(healthSchema, "HealthResponse"), "Service is healthy"),
    },
  }),
  (c) => c.json(successResponse({ status: "ok", service: "hono-boilerplate-template" }), 200),
);
