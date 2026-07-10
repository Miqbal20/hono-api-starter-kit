import { createRoute } from "@hono/zod-openapi";
import { createOpenAPIApp } from "../lib/create-app.js";
import { IndexController } from "../controllers/index.controller.js";
import { healthSchema } from "../schemas/health.schema.js";
import { successResponseSchema } from "../schemas/response.schema.js";

export const indexRoute = createOpenAPIApp();

indexRoute.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Health"],
    summary: "Health check",
    responses: {
      200: {
        description: "Service is healthy",
        content: { "application/json": { schema: successResponseSchema(healthSchema, "HealthResponse") } },
      },
    },
  }),
  IndexController.health as never,
);
