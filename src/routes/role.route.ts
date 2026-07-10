import { createRoute, z } from "@hono/zod-openapi";
import { createOpenAPIApp, BEARER_AUTH } from "../lib/create-app.js";
import { RoleController } from "../controllers/role.controller.js";
import {
  createRoleSchema,
  updateRoleSchema,
  roleSchema,
  roleWithPermissionsSchema,
  rolePermissionParamSchema,
  roleUserParamSchema,
} from "../schemas/role.schema.js";
import { idParamSchema } from "../schemas/common.schema.js";
import { errorResponseSchema, successResponseSchema } from "../schemas/response.schema.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { requireAuth, requirePermission } from "../middlewares/auth.js";

export const roleRoute = createOpenAPIApp();

roleRoute.use("*", requireAuth);
roleRoute.use("*", requirePermission(PERMISSIONS.ROLES_MANAGE));

const unauthorizedResponse = {
  description: "Missing or invalid token",
  content: { "application/json": { schema: errorResponseSchema } },
};

const forbiddenResponse = {
  description: "Missing required permission",
  content: { "application/json": { schema: errorResponseSchema } },
};

const notFoundResponse = {
  description: "Role, permission, or user not found",
  content: { "application/json": { schema: errorResponseSchema } },
};

const validationErrorResponse = {
  description: "Validation failed",
  content: { "application/json": { schema: errorResponseSchema } },
};

const conflictResponse = {
  description: "Role name already exists",
  content: { "application/json": { schema: errorResponseSchema } },
};

roleRoute.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Roles"],
    summary: "List roles",
    security: BEARER_AUTH,
    responses: {
      200: {
        description: "List of roles",
        content: { "application/json": { schema: successResponseSchema(z.array(roleSchema), "RoleListResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
    },
  }),
  RoleController.list as never,
);

roleRoute.openapi(
  createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Get a role with its permissions",
    security: BEARER_AUTH,
    request: { params: idParamSchema },
    responses: {
      200: {
        description: "The role with its assigned permissions",
        content: { "application/json": { schema: successResponseSchema(roleWithPermissionsSchema, "RoleResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.getById as never,
);

roleRoute.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Roles"],
    summary: "Create a role",
    security: BEARER_AUTH,
    request: {
      body: { content: { "application/json": { schema: createRoleSchema } } },
    },
    responses: {
      201: {
        description: "The created role",
        content: { "application/json": { schema: successResponseSchema(roleSchema, "CreateRoleResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  RoleController.create as never,
);

roleRoute.openapi(
  createRoute({
    method: "put",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Update a role",
    security: BEARER_AUTH,
    request: {
      params: idParamSchema,
      body: { content: { "application/json": { schema: updateRoleSchema } } },
    },
    responses: {
      200: {
        description: "The updated role",
        content: { "application/json": { schema: successResponseSchema(roleSchema, "UpdateRoleResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  RoleController.update as never,
);

roleRoute.openapi(
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Delete a role",
    security: BEARER_AUTH,
    request: { params: idParamSchema },
    responses: {
      204: { description: "Role deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.remove as never,
);

roleRoute.openapi(
  createRoute({
    method: "put",
    path: "/{id}/permissions/{permissionId}",
    tags: ["Roles"],
    summary: "Assign a permission to a role",
    security: BEARER_AUTH,
    request: { params: rolePermissionParamSchema },
    responses: {
      204: { description: "Permission assigned" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.assignPermission as never,
);

roleRoute.openapi(
  createRoute({
    method: "delete",
    path: "/{id}/permissions/{permissionId}",
    tags: ["Roles"],
    summary: "Revoke a permission from a role",
    security: BEARER_AUTH,
    request: { params: rolePermissionParamSchema },
    responses: {
      204: { description: "Permission revoked" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.revokePermission as never,
);

roleRoute.openapi(
  createRoute({
    method: "put",
    path: "/{id}/users/{userId}",
    tags: ["Roles"],
    summary: "Assign a role to a user",
    security: BEARER_AUTH,
    request: { params: roleUserParamSchema },
    responses: {
      204: { description: "Role assigned" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.assignToUser as never,
);

roleRoute.openapi(
  createRoute({
    method: "delete",
    path: "/{id}/users/{userId}",
    tags: ["Roles"],
    summary: "Revoke a role from a user",
    security: BEARER_AUTH,
    request: { params: roleUserParamSchema },
    responses: {
      204: { description: "Role revoked" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  RoleController.revokeFromUser as never,
);
