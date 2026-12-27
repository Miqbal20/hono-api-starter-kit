import { createRoute } from "@hono/zod-openapi";
import {
  BEARER_AUTH,
  forbiddenResponse,
  jsonContent,
  paginatedSchema,
  unauthorizedResponse,
  validationErrorResponse,
} from "../../lib/openapi.js";
import { paginatedResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { protect } from "../../middlewares/auth.js";
import { PERMISSIONS } from "../permissions/permission.constants.js";
import { auditLogSchema, listAuditLogsQuerySchema } from "./audit.schema.js";
import { AuditService } from "./audit.service.js";

export const auditRoutes = createRouter();

auditRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Audit logs"],
    summary: "List audit logs, newest first",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.AUDIT_READ),
    request: { query: listAuditLogsQuerySchema },
    responses: {
      200: jsonContent(paginatedSchema(auditLogSchema, "AuditLogListResponse"), "Paginated audit logs"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { page, pageSize, ...filter } = c.req.valid("query");
    const { data, pagination } = await AuditService.list(filter, page, pageSize);
    return c.json(paginatedResponse(data, pagination), 200);
  },
);
