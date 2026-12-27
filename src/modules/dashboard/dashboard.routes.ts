import { createRoute } from "@hono/zod-openapi";
import { BEARER_AUTH, jsonContent, successSchema, unauthorizedResponse } from "../../lib/openapi.js";
import { successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { requireAuth } from "../../middlewares/auth.js";
import { dashboardSummarySchema } from "./dashboard.schema.js";
import { DashboardService } from "./dashboard.service.js";

export const dashboardRoutes = createRouter();

dashboardRoutes.openapi(
  createRoute({
    method: "get",
    path: "/summary",
    tags: ["Dashboard"],
    summary: "Get dashboard summary stats",
    security: BEARER_AUTH,
    middleware: requireAuth,
    responses: {
      200: jsonContent(successSchema(dashboardSummarySchema, "DashboardSummaryResponse"), "Aggregate stats"),
      401: unauthorizedResponse,
    },
  }),
  async (c) => c.json(successResponse(await DashboardService.getSummary()), 200),
);
