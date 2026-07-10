import { z } from "@hono/zod-openapi";

export const createPermissionSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(100).openapi({ example: "items:create" }),
    description: z.string().max(2000).optional().openapi({ example: "Create new items" }),
  })
  .openapi("CreatePermissionRequest");

export const permissionSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .openapi("Permission");

export type CreatePermissionSchema = z.infer<typeof createPermissionSchema>;
