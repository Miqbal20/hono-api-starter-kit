import { createRoute } from "@hono/zod-openapi";
import { requestInfo } from "../../lib/client-info.js";
import {
  BEARER_AUTH,
  errorContent,
  jsonBody,
  jsonContent,
  successSchema,
  unauthorizedResponse,
  validationErrorResponse,
} from "../../lib/openapi.js";
import { successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { requireAuth } from "../../middlewares/auth.js";
import { authRateLimit } from "../../middlewares/rate-limit.js";
import {
  changePasswordSchema,
  loginResultSchema,
  loginSchema,
  profileSchema,
  refreshTokenSchema,
  tokenPairSchema,
} from "./auth.schema.js";
import { AuthService } from "./auth.service.js";
import { SessionService } from "./session.service.js";

export const authRoutes = createRouter();

const tooManyRequestsResponse = errorContent("Too many failed attempts");

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/login",
    tags: ["Auth"],
    summary: "Log in with email and password",
    middleware: authRateLimit(),
    request: { body: jsonBody(loginSchema) },
    responses: {
      200: jsonContent(successSchema(loginResultSchema, "LoginResponse"), "Access and refresh token"),
      401: errorContent("Invalid email or password"),
      422: validationErrorResponse,
      429: tooManyRequestsResponse,
    },
  }),
  async (c) => c.json(successResponse(await AuthService.login(c.req.valid("json"), requestInfo(c))), 200),
);

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/refresh",
    tags: ["Auth"],
    summary: "Exchange a refresh token for a new token pair",
    request: { body: jsonBody(refreshTokenSchema) },
    responses: {
      200: jsonContent(successSchema(tokenPairSchema, "RefreshResponse"), "New token pair"),
      401: errorContent("Invalid or expired refresh token"),
      422: validationErrorResponse,
    },
  }),
  async (c) =>
    c.json(successResponse(await SessionService.refresh(c.req.valid("json").refreshToken, requestInfo(c))), 200),
);

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/logout",
    tags: ["Auth"],
    summary: "Revoke a refresh token",
    request: { body: jsonBody(refreshTokenSchema) },
    responses: {
      204: { description: "Logged out" },
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    await SessionService.revoke(c.req.valid("json").refreshToken, requestInfo(c));
    return c.body(null, 204);
  },
);

authRoutes.openapi(
  createRoute({
    method: "get",
    path: "/me",
    tags: ["Auth"],
    summary: "Current user with roles and permissions",
    security: BEARER_AUTH,
    middleware: requireAuth,
    responses: {
      200: jsonContent(successSchema(profileSchema, "ProfileResponse"), "The current user"),
      401: unauthorizedResponse,
    },
  }),
  async (c) => c.json(successResponse(await AuthService.getProfile(c.var.user.id)), 200),
);

authRoutes.openapi(
  createRoute({
    method: "put",
    path: "/password",
    tags: ["Auth"],
    summary: "Change own password and end all sessions",
    security: BEARER_AUTH,
    middleware: [requireAuth, authRateLimit()],
    request: { body: jsonBody(changePasswordSchema) },
    responses: {
      204: { description: "Password changed" },
      401: unauthorizedResponse,
      422: validationErrorResponse,
      429: tooManyRequestsResponse,
    },
  }),
  async (c) => {
    await AuthService.changePassword(c.var.user.id, c.req.valid("json"), requestInfo(c));
    return c.body(null, 204);
  },
);
