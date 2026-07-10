import { createRoute, z } from "@hono/zod-openapi";
import { createOpenAPIApp, BEARER_AUTH } from "../lib/create-app.js";
import { PermissionController } from "../controllers/permission.controller.js";
import { createPermissionSchema, permissionSchema } from "../schemas/permission.schema.js";
import { idParamSchema } from "../schemas/common.schema.js";
import { errorResponseSchema, successResponseSchema } from "../schemas/response.schema.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { requireAuth, requirePermission } from "../middlewares/auth.js";

export const permissionRoute = createOpenAPIApp();

permissionRoute.use("*", requireAuth);
permissionRoute.use("*", requirePermission(PERMISSIONS.PERMISSIONS_MANAGE));

const unauthorizedResponse = {
  description: "Missing or invalid token",
  content: { "application/json": { schema: errorResponseSchema } },
};

const forbiddenResponse = {
  description: "Missing required permission",
  content: { "application/json": { schema: errorResponseSchema } },
};

const notFoundResponse = {
  description: "Permission not found",
  content: { "application/json": { schema: errorResponseSchema } },
};

const validationErrorResponse = {
  description: "Validation failed",
  content: { "application/json": { schema: errorResponseSchema } },
};

const conflictResponse = {
  description: "Permission name already exists",
  content: { "application/json": { schema: errorResponseSchema } },
};

permissionRoute.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Permissions"],
    summary: "List permissions",
    security: BEARER_AUTH,
    responses: {
      200: {
        description: "List of permissions",
        content: { "application/json": { schema: successResponseSchema(z.array(permissionSchema), "PermissionListResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
    },
  }),
  PermissionController.list as never,
);

permissionRoute.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Permissions"],
    summary: "Create a permission",
    security: BEARER_AUTH,
    request: {
      body: { content: { "application/json": { schema: createPermissionSchema } } },
    },
    responses: {
      201: {
        description: "The created permission",
        content: { "application/json": { schema: successResponseSchema(permissionSchema, "CreatePermissionResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      409: conflictResponse,
      422: validationErrorResponse,
    },
  }),
  PermissionController.create as never,
);

permissionRoute.openapi(
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Permissions"],
    summary: "Delete a permission",
    security: BEARER_AUTH,
    request: { params: idParamSchema },
    responses: {
      204: { description: "Permission deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  PermissionController.remove as never,
);
