import type { Context } from "hono";
import { successResponse } from "../utils/response.js";

export const IndexController = {
  health(c: Context) {
    return c.json(successResponse({ status: "ok", service: "hono-boilerplate-template" }));
  },
};
