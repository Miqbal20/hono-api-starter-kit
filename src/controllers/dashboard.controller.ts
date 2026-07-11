import type { Context } from "hono";
import { DashboardService } from "../services/dashboard.service.js";
import { successResponse } from "../utils/response.js";

export const DashboardController = {
  async summary(c: Context) {
    const summary = await DashboardService.getSummary();
    return c.json(successResponse(summary));
  },
};
