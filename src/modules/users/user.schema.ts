import { z } from "@hono/zod-openapi";
import { newPasswordSchema } from "../auth/auth.schema.js";

export const createUserSchema = z
  .object({
    email: z.email().openapi({ example: "editor@example.com" }),
    name: z.string().min(1, "Name is required").max(255).openapi({ example: "Editor" }),
    password: newPasswordSchema,
  })
  .openapi("CreateUserRequest");

export const updateUserSchema = z
  .object({
    email: z.email(),
    name: z.string().min(1).max(255),
    isActive: z.boolean(),
  })
  .partial()
  .openapi("UpdateUserRequest");

export const resetPasswordSchema = z.object({ password: newPasswordSchema }).openapi("ResetPasswordRequest");

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).openapi({ example: 20 }),
});

export const userSchema = z
  .object({
    id: z.number(),
    email: z.email(),
    name: z.string(),
    isActive: z.boolean(),
    isLocked: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .openapi("User");

export const userWithRolesSchema = userSchema.extend({ roles: z.array(z.string()) }).openapi("UserWithRoles");

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
