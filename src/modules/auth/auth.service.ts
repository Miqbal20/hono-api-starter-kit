import { env } from "../../config/env.js";
import type { User } from "../../db/types.js";
import type { RequestInfo } from "../../lib/client-info.js";
import { UnauthorizedError, ValidationError } from "../../lib/errors.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { AuditService } from "../audit/audit.service.js";
import { PermissionRepository } from "../permissions/permission.repository.js";
import { RoleRepository } from "../roles/role.repository.js";
import { UserRepository } from "../users/user.repository.js";
import type { ChangePasswordInput, LoginInput } from "./auth.schema.js";
import { SessionService } from "./session.service.js";

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = await hashPassword("no-such-user");

const nowSeconds = () => Math.floor(Date.now() / 1000);

async function registerFailure(user: User, info?: RequestInfo): Promise<void> {
  const attempts = await UserRepository.addFailedLogin(user.id);
  if (attempts < env.LOGIN_MAX_ATTEMPTS) return;

  await UserRepository.update(user.id, {
    failedLoginAttempts: 0,
    lockedUntil: nowSeconds() + env.LOGIN_LOCK_DURATION,
  });
  await AuditService.record({ action: "auth.account.locked", userId: user.id, ...info });
}

export const AuthService = {
  async login({ email, password }: LoginInput, info?: RequestInfo) {
    const user = await UserRepository.findByEmail(email);
    const passwordMatches = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    const isLocked = (user?.lockedUntil ?? 0) > nowSeconds();

    if (!user?.isActive || isLocked || !passwordMatches) {
      const reason = !user ? "unknown_email" : !user.isActive ? "inactive" : isLocked ? "locked" : "wrong_password";
      await AuditService.record({
        action: "auth.login.failed",
        userId: user?.id,
        metadata: { email, reason },
        ...info,
      });
      if (user && reason === "wrong_password") await registerFailure(user, info);
      // One message for every case, so the response does not reveal which accounts exist or are locked.
      throw new UnauthorizedError("Invalid email or password");
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil !== null) {
      await UserRepository.update(user.id, { failedLoginAttempts: 0, lockedUntil: null });
    }

    const tokens = await SessionService.issue(user);
    await AuditService.record({ action: "auth.login.succeeded", userId: user.id, ...info });
    return { ...tokens, user: { id: user.id, email: user.email, name: user.name } };
  },

  async getProfile(userId: number) {
    const user = await UserRepository.findById(userId);
    if (!user) throw new UnauthorizedError();

    const [roles, permissions] = await Promise.all([
      RoleRepository.listForUser(userId),
      PermissionRepository.listNamesForUser(userId),
    ]);

    return { id: user.id, email: user.email, name: user.name, roles: roles.map((role) => role.name), permissions };
  },

  /** Ends every session, so the caller has to log in again with the new password. */
  async changePassword(
    userId: number,
    { currentPassword, newPassword }: ChangePasswordInput,
    info?: RequestInfo,
  ): Promise<void> {
    const user = await UserRepository.findById(userId);
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
      // 422 rather than 401: the access token is fine, so clients must not log the user out.
      throw new ValidationError("Current password is incorrect");
    }

    await UserRepository.update(userId, { passwordHash: await hashPassword(newPassword) });
    await SessionService.revokeAll(userId);
    await AuditService.record({ action: "auth.password.changed", userId, ...info });
  },
};
