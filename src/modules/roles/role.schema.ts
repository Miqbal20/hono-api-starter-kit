import { z } from "@hono/zod-openapi";
import { permissionSchema } from "../permissions/permission.schema.js";

export const createRoleSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(100).openapi({ example: "editor" }),
    description: z.string().max(2000).optional().openapi({ example: "Can manage items" }),
  })
  .openapi("CreateRoleRequest");

export const updateRoleSchema = createRoleSchema.partial().openapi("UpdateRoleRequest");

export const roleSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .openapi("Role");

export const roleWithPermissionsSchema = roleSchema
  .extend({ permissions: z.array(permissionSchema) })
  .openapi("RoleWithPermissions");

export const rolePermissionParamSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive()
    .openapi({ param: { name: "id", in: "path" }, example: 1 }),
  permissionId: z.coerce
    .number()
    .int()
    .positive()
    .openapi({ param: { name: "permissionId", in: "path" }, example: 1 }),
});

export const roleUserParamSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive()
    .openapi({ param: { name: "id", in: "path" }, example: 1 }),
  userId: z.coerce
    .number()
    .int()
    .positive()
    .openapi({ param: { name: "userId", in: "path" }, example: 1 }),
});

export type CreateRoleSchema = z.infer<typeof createRoleSchema>;
export type UpdateRoleSchema = z.infer<typeof updateRoleSchema>;
export type RolePermissionParamSchema = z.infer<typeof rolePermissionParamSchema>;
export type RoleUserParamSchema = z.infer<typeof roleUserParamSchema>;
