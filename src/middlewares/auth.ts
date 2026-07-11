import type { MiddlewareHandler } from "hono";
import { verifyAccessToken } from "../utils/jwt.js";
import { UnauthorizedError, ForbiddenError } from "../utils/errors.js";
import { PermissionRepository } from "../repositories/permission.repository.js";

export interface AuthUser {
  id: number;
  email: string;
}

declare module "hono" {
  interface ContextVariableMap {
    user: AuthUser;
  }
}

export const requireAuth: MiddlewareHandler = async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = await verifyAccessToken(token);
    c.set("user", { id: payload.sub, email: payload.email });
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  await next();
};

export const requirePermission = (permission: string): MiddlewareHandler => {
  return async (c, next) => {
    const user = c.get("user");
    const permissionNames = await PermissionRepository.listNamesForUser(user.id);

    if (!permissionNames.includes(permission)) {
      throw new ForbiddenError(`Missing required permission: ${permission}`);
    }

    await next();
  };
};
