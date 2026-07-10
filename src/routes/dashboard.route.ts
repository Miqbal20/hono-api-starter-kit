import { createRoute } from "@hono/zod-openapi";
import { createOpenAPIApp, BEARER_AUTH } from "../lib/create-app.js";
import { DashboardController } from "../controllers/dashboard.controller.js";
import { dashboardSummarySchema } from "../schemas/dashboard.schema.js";
import { successResponseSchema, errorResponseSchema } from "../schemas/response.schema.js";
import { requireAuth } from "../middlewares/auth.js";

export const dashboardRoute = createOpenAPIApp();

dashboardRoute.use("*", requireAuth);

dashboardRoute.openapi(
  createRoute({
    method: "get",
    path: "/summary",
    tags: ["Dashboard"],
    summary: "Get dashboard summary stats",
    security: BEARER_AUTH,
    responses: {
      200: {
        description: "Aggregate stats",
        content: {
          "application/json": { schema: successResponseSchema(dashboardSummarySchema, "DashboardSummaryResponse") },
        },
      },
      401: {
        description: "Missing or invalid token",
        content: { "application/json": { schema: errorResponseSchema } },
      },
    },
  }),
  DashboardController.summary as never,
);
