import type { Context } from "hono";
import { AuthService } from "../services/auth.service.js";
import { successResponse } from "../utils/response.js";
import { getValidated } from "../utils/validate.js";
import type { LoginSchema } from "../schemas/auth.schema.js";

export const AuthController = {
  async login(c: Context) {
    const input = getValidated<LoginSchema>(c, "json");
    const result = await AuthService.login(input);
    return c.json(successResponse(result));
  },
};
