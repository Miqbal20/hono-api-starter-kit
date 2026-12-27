import { createMiddleware } from "hono/factory";
import { ForbiddenError, UnauthorizedError } from "../lib/errors.js";
import { type JwtPayload, verifyAccessToken } from "../lib/jwt.js";
import type { AppEnv } from "../lib/router.js";
import type { PermissionName } from "../modules/permissions/permission.constants.js";
import { PermissionRepository } from "../modules/permissions/permission.repository.js";
import { UserRepository } from "../modules/users/user.repository.js";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  let payload: JwtPayload;
  try {
    payload = await verifyAccessToken(authHeader.slice("Bearer ".length));
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }

  // Checked on every request so deactivating an account takes effect immediately.
  const user = await UserRepository.findById(payload.sub);
  if (!user?.isActive) throw new UnauthorizedError("Invalid or expired token");

  c.set("user", { id: user.id, email: user.email });
  await next();
});

/** Must run after `requireAuth`. Looked up per request so revoking a role applies immediately. */
export const requirePermission = (permission: PermissionName) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const granted = await PermissionRepository.listNamesForUser(c.var.user.id);

    if (!granted.includes(permission)) {
      throw new ForbiddenError(`Missing required permission: ${permission}`);
    }

    await next();
  });

/** Authentication + permission check, for a route's `middleware` property. */
export const protect = (permission: PermissionName) => [requireAuth, requirePermission(permission)];
