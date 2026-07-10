import { createRoute } from "@hono/zod-openapi";
import { createOpenAPIApp } from "../lib/create-app.js";
import { AuthController } from "../controllers/auth.controller.js";
import { loginSchema, loginResultSchema } from "../schemas/auth.schema.js";
import { successResponseSchema, errorResponseSchema } from "../schemas/response.schema.js";

export const authRoute = createOpenAPIApp();

authRoute.openapi(
  createRoute({
    method: "post",
    path: "/login",
    tags: ["Auth"],
    summary: "Log in with email and password",
    request: {
      body: {
        content: { "application/json": { schema: loginSchema } },
      },
    },
    responses: {
      200: {
        description: "Login successful, returns an access token",
        content: { "application/json": { schema: successResponseSchema(loginResultSchema, "LoginResponse") } },
      },
      401: {
        description: "Invalid email or password",
        content: { "application/json": { schema: errorResponseSchema } },
      },
      422: {
        description: "Validation failed",
        content: { "application/json": { schema: errorResponseSchema } },
      },
    },
  }),
  AuthController.login as never,
);
