import { z } from "@hono/zod-openapi";

export const dashboardSummarySchema = z
  .object({
    totalItems: z.number(),
    totalUsers: z.number(),
  })
  .openapi("DashboardSummary");
