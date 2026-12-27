import type { User } from "../../db/types.js";
import { ConflictError, ForbiddenError, NotFoundError } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { SessionService } from "../auth/session.service.js";
import { PermissionRepository } from "../permissions/permission.repository.js";
import { RoleRepository } from "../roles/role.repository.js";
import { UserRepository } from "./user.repository.js";
import type { CreateUserInput, UpdateUserInput } from "./user.schema.js";

/** Never let the password hash leave the service layer. */
function toPublicUser({ passwordHash: _hash, failedLoginAttempts: _attempts, lockedUntil, ...user }: User) {
  return { ...user, isLocked: lockedUntil !== null && lockedUntil > Date.now() / 1000 };
}

const UNLOCKED = { failedLoginAttempts: 0, lockedUntil: null };

async function findOrThrow(id: number): Promise<User> {
  const user = await UserRepository.findById(id);
  if (!user) throw new NotFoundError(`User ${id} not found`);
  return user;
}

async function assertEmailIsFree(email: string, ownerId?: number): Promise<void> {
  const existing = await UserRepository.findByEmail(email);
  if (existing && existing.id !== ownerId) throw new ConflictError(`User "${email}" already exists`);
}

/**
 * Without this, `users:manage` alone would be enough to take over an administrator
 * by changing their email or password.
 */
async function assertCanManage(actorId: number, targetId: number): Promise<void> {
  if (actorId === targetId) return;

  const [actor, target] = await Promise.all([
    PermissionRepository.listNamesForUser(actorId),
    PermissionRepository.listNamesForUser(targetId),
  ]);

  if (target.some((permission) => !actor.includes(permission))) {
    throw new ForbiddenError("Cannot manage a user who has permissions you do not have");
  }
}

export const UserService = {
  async list(page: number, pageSize: number) {
    const [users, total] = await Promise.all([UserRepository.list(page, pageSize), UserRepository.count()]);
    return { data: users.map(toPublicUser), pagination: { page, pageSize, total } };
  },

  async getWithRoles(id: number) {
    const user = await findOrThrow(id);
    const roles = await RoleRepository.listForUser(id);
    return { ...toPublicUser(user), roles: roles.map((role) => role.name) };
  },

  async create({ email, name, password }: CreateUserInput) {
    await assertEmailIsFree(email);
    const user = await UserRepository.create({ email, name, passwordHash: await hashPassword(password) });
    return toPublicUser(user);
  },

  async update(actorId: number, id: number, input: UpdateUserInput) {
    await findOrThrow(id);
    await assertCanManage(actorId, id);
    if (actorId === id && input.isActive === false) {
      throw new ForbiddenError("You cannot deactivate your own account");
    }
    if (input.email) await assertEmailIsFree(input.email, id);

    const user = await UserRepository.update(id, input);
    if (!user) throw new NotFoundError(`User ${id} not found`);
    if (input.isActive === false) await SessionService.revokeAll(id);
    return toPublicUser(user);
  },

  async unlock(actorId: number, id: number): Promise<void> {
    await findOrThrow(id);
    await assertCanManage(actorId, id);
    await UserRepository.update(id, UNLOCKED);
  },

  async resetPassword(actorId: number, id: number, password: string): Promise<void> {
    await findOrThrow(id);
    await assertCanManage(actorId, id);
    await UserRepository.update(id, { passwordHash: await hashPassword(password), ...UNLOCKED });
    await SessionService.revokeAll(id);
  },
};
