import { createRoute } from "@hono/zod-openapi";
import { idParamSchema } from "../../lib/common.schema.js";
import {
  BEARER_AUTH,
  errorContent,
  forbiddenResponse,
  jsonBody,
  jsonContent,
  paginatedSchema,
  successSchema,
  unauthorizedResponse,
  validationErrorResponse,
} from "../../lib/openapi.js";
import { paginatedResponse, successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { audit } from "../../middlewares/audit.js";
import { protect } from "../../middlewares/auth.js";
import { PERMISSIONS } from "../permissions/permission.constants.js";
import {
  createUserSchema,
  listUsersQuerySchema,
  resetPasswordSchema,
  updateUserSchema,
  userSchema,
  userWithRolesSchema,
} from "./user.schema.js";
import { UserService } from "./user.service.js";

export const userRoutes = createRouter();

const notFoundResponse = errorContent("User not found");
const conflictResponse = errorContent("Email already in use");

userRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Users"],
    summary: "List users",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.USERS_READ),
    request: { query: listUsersQuerySchema },
    responses: {
      200: jsonContent(paginatedSchema(userSchema, "UserListResponse"), "Paginated list of users"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { page, pageSize } = c.req.valid("query");
    const { data, pagination } = await UserService.list(page, pageSize);
    return c.json(paginatedResponse(data, pagination), 200);
  },
);

userRoutes.openapi(
  createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Users"],
    summary: "Get a user with their roles",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.USERS_READ),
    request: { params: idParamSchema },
    responses: {
      200: jsonContent(successSchema(userWithRolesSchema, "UserResponse"), "The user"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await UserService.getWithRoles(c.req.valid("param").id)), 200),
);

userRoutes.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Users"],
    summary: "Create a user",
    security: BEARER_AUTH,
    middleware: [...protect(PERMISSIONS.USERS_MANAGE), audit("user.created")],
    request: { body: jsonBody(createUserSchema) },
    responses: {
      201: jsonContent(successSchema(userSchema, "CreateUserResponse"), "The created user"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await UserService.create(c.req.valid("json"))), 201),
);

userRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}",
    tags: ["Users"],
    summary: "Update or deactivate a user",
    security: BEARER_AUTH,
    middleware: [...protect(PERMISSIONS.USERS_MANAGE), audit("user.updated")],
    request: { params: idParamSchema, body: jsonBody(updateUserSchema) },
    responses: {
      200: jsonContent(successSchema(userSchema, "UpdateUserResponse"), "The updated user"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id } = c.req.valid("param");
    return c.json(successResponse(await UserService.update(c.var.user.id, id, c.req.valid("json"))), 200);
  },
);

userRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}/password",
    tags: ["Users"],
    summary: "Reset a user's password",
    security: BEARER_AUTH,
    middleware: [...protect(PERMISSIONS.USERS_MANAGE), audit("user.password_reset")],
    request: { params: idParamSchema, body: jsonBody(resetPasswordSchema) },
    responses: {
      204: { description: "Password reset, all sessions ended" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id } = c.req.valid("param");
    await UserService.resetPassword(c.var.user.id, id, c.req.valid("json").password);
    return c.body(null, 204);
  },
);

userRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}/unlock",
    tags: ["Users"],
    summary: "Lift a login lock",
    security: BEARER_AUTH,
    middleware: [...protect(PERMISSIONS.USERS_MANAGE), audit("user.unlocked")],
    request: { params: idParamSchema },
    responses: {
      204: { description: "Account unlocked" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    await UserService.unlock(c.var.user.id, c.req.valid("param").id);
    return c.body(null, 204);
  },
);
