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
import { PERMISSIONS } from "./permission.constants.js";
import { createPermissionSchema, permissionSchema } from "./permission.schema.js";
import { PermissionService } from "./permission.service.js";

export const permissionRoutes = createRouter();

const guard = protect(PERMISSIONS.PERMISSIONS_MANAGE);

permissionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Permissions"],
    summary: "List permissions",
    security: BEARER_AUTH,
    middleware: guard,
    responses: {
      200: jsonContent(successSchema(z.array(permissionSchema), "PermissionListResponse"), "List of permissions"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
    },
  }),
  async (c) => c.json(successResponse(await PermissionService.list()), 200),
);

permissionRoutes.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Permissions"],
    summary: "Create a permission",
    security: BEARER_AUTH,
    middleware: [...guard, audit("permission.created")],
    request: { body: jsonBody(createPermissionSchema) },
    responses: {
      201: jsonContent(successSchema(permissionSchema, "CreatePermissionResponse"), "The created permission"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      409: errorContent("Permission name already exists"),
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await PermissionService.create(c.req.valid("json"))), 201),
);

permissionRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Permissions"],
    summary: "Delete a permission",
    security: BEARER_AUTH,
    middleware: [...guard, audit("permission.deleted")],
    request: { params: idParamSchema },
    responses: {
      204: { description: "Permission deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: errorContent("Permission not found"),
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    await PermissionService.remove(c.req.valid("param").id);
    return c.body(null, 204);
  },
);
