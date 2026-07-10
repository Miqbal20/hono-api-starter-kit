import { z } from "@hono/zod-openapi";

export const loginSchema = z
  .object({
    email: z.string().email().openapi({ example: "admin@example.com" }),
    password: z.string().min(1, "Password is required").openapi({ example: "change-me" }),
  })
  .openapi("LoginRequest");

export const userSchema = z
  .object({
    id: z.number(),
    email: z.string().email(),
    name: z.string(),
  })
  .openapi("User");

export const loginResultSchema = z
  .object({
    token: z.string(),
    user: userSchema,
  })
  .openapi("LoginResult");

export type LoginSchema = z.infer<typeof loginSchema>;
