import { z } from "@hono/zod-openapi";

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).openapi({ example: 20 }),
  userId: z.coerce.number().int().positive().optional(),
  action: z.string().max(100).optional().openapi({ example: "auth.login.failed" }),
});

export const auditLogSchema = z
  .object({
    id: z.number(),
    action: z.string(),
    userId: z.number().nullable(),
    ip: z.string().nullable(),
    requestId: z.string().nullable(),
    metadata: z.string().nullable(),
    createdAt: z.string(),
  })
  .openapi("AuditLog");
