import { createRoute, z } from "@hono/zod-openapi";
import { idParamSchema } from "../../lib/common.schema.js";
import {
  BEARER_AUTH,
  errorContent,
  forbiddenResponse,
  jsonBody,
  jsonContent,
  successSchema,
  unauthorizedResponse,
  validationErrorResponse,
} from "../../lib/openapi.js";
import { successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { audit } from "../../middlewares/audit.js";
import { protect } from "../../middlewares/auth.js";
import { PERMISSIONS } from "../permissions/permission.constants.js";
import {
  createRoleSchema,
  rolePermissionParamSchema,
  roleSchema,
  roleUserParamSchema,
  roleWithPermissionsSchema,
  updateRoleSchema,
} from "./role.schema.js";
import { RoleService } from "./role.service.js";

export const roleRoutes = createRouter();

const guard = protect(PERMISSIONS.ROLES_MANAGE);

const notFoundResponse = errorContent("Role, permission, or user not found");
const conflictResponse = errorContent("Role name already exists");

roleRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Roles"],
    summary: "List roles",
    security: BEARER_AUTH,
    middleware: guard,
    responses: {
      200: jsonContent(successSchema(z.array(roleSchema), "RoleListResponse"), "List of roles"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
    },
  }),
  async (c) => c.json(successResponse(await RoleService.list()), 200),
);

roleRoutes.openapi(
  createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Get a role with its permissions",
    security: BEARER_AUTH,
    middleware: guard,
    request: { params: idParamSchema },
    responses: {
      200: jsonContent(successSchema(roleWithPermissionsSchema, "RoleResponse"), "The role with its permissions"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await RoleService.getWithPermissions(c.req.valid("param").id)), 200),
);

roleRoutes.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Roles"],
    summary: "Create a role",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.created")],
    request: { body: jsonBody(createRoleSchema) },
    responses: {
      201: jsonContent(successSchema(roleSchema, "CreateRoleResponse"), "The created role"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await RoleService.create(c.req.valid("json"))), 201),
);

roleRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Update a role",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.updated")],
    request: { params: idParamSchema, body: jsonBody(updateRoleSchema) },
    responses: {
      200: jsonContent(successSchema(roleSchema, "UpdateRoleResponse"), "The updated role"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await RoleService.update(c.req.valid("param").id, c.req.valid("json"))), 200),
);

roleRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Roles"],
    summary: "Delete a role",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.deleted")],
    request: { params: idParamSchema },
    responses: {
      204: { description: "Role deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    await RoleService.remove(c.req.valid("param").id);
    return c.body(null, 204);
  },
);

roleRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}/permissions/{permissionId}",
    tags: ["Roles"],
    summary: "Assign a permission to a role",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.permission.assigned")],
    request: { params: rolePermissionParamSchema },
    responses: {
      204: { description: "Permission assigned" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id, permissionId } = c.req.valid("param");
    await RoleService.assignPermission(id, permissionId);
    return c.body(null, 204);
  },
);

roleRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/{id}/permissions/{permissionId}",
    tags: ["Roles"],
    summary: "Revoke a permission from a role",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.permission.revoked")],
    request: { params: rolePermissionParamSchema },
    responses: {
      204: { description: "Permission revoked" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id, permissionId } = c.req.valid("param");
    await RoleService.revokePermission(id, permissionId);
    return c.body(null, 204);
  },
);

roleRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}/users/{userId}",
    tags: ["Roles"],
    summary: "Assign a role to a user",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.user.assigned")],
    request: { params: roleUserParamSchema },
    responses: {
      204: { description: "Role assigned" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id, userId } = c.req.valid("param");
    await RoleService.assignToUser(id, userId);
    return c.body(null, 204);
  },
);

roleRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/{id}/users/{userId}",
    tags: ["Roles"],
    summary: "Revoke a role from a user",
    security: BEARER_AUTH,
    middleware: [...guard, audit("role.user.revoked")],
    request: { params: roleUserParamSchema },
    responses: {
      204: { description: "Role revoked" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { id, userId } = c.req.valid("param");
    await RoleService.revokeFromUser(id, userId);
    return c.body(null, 204);
  },
);
