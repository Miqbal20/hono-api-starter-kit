import { z } from "@hono/zod-openapi";

/** bcrypt ignores everything past 72 bytes. */
export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .openapi({ example: "a-long-password" });

export const loginSchema = z
  .object({
    email: z.email().openapi({ example: "admin@example.com" }),
    password: z.string().min(1, "Password is required").openapi({ example: "change-me" }),
  })
  .openapi("LoginRequest");

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(1) }).openapi("RefreshTokenRequest");

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1), newPassword: newPasswordSchema })
  .openapi("ChangePasswordRequest");

export const authUserSchema = z
  .object({
    id: z.number(),
    email: z.email(),
    name: z.string(),
  })
  .openapi("AuthUser");

export const tokenPairSchema = z.object({ token: z.string(), refreshToken: z.string() }).openapi("TokenPair");

export const loginResultSchema = tokenPairSchema.extend({ user: authUserSchema }).openapi("LoginResult");

export const profileSchema = authUserSchema
  .extend({ roles: z.array(z.string()), permissions: z.array(z.string()) })
  .openapi("Profile");

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
