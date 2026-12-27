import { ConflictError, NotFoundError } from "../../lib/errors.js";
import { PermissionRepository } from "../permissions/permission.repository.js";
import { UserRepository } from "../users/user.repository.js";
import { RoleRepository } from "./role.repository.js";
import type { CreateRoleSchema, UpdateRoleSchema } from "./role.schema.js";

export const RoleService = {
  list() {
    return RoleRepository.list();
  },

  async getById(id: number) {
    const role = await RoleRepository.findById(id);
    if (!role) throw new NotFoundError(`Role ${id} not found`);
    return role;
  },

  async getWithPermissions(id: number) {
    const role = await RoleService.getById(id);
    const permissions = await RoleRepository.listPermissions(id);
    return { ...role, permissions };
  },

  async create(input: CreateRoleSchema) {
    const existing = await RoleRepository.findByName(input.name);
    if (existing) throw new ConflictError(`Role "${input.name}" already exists`);
    return RoleRepository.create(input);
  },

  async update(id: number, input: UpdateRoleSchema) {
    await RoleService.getById(id);
    if (input.name) {
      const existing = await RoleRepository.findByName(input.name);
      if (existing && existing.id !== id) throw new ConflictError(`Role "${input.name}" already exists`);
    }
    const role = await RoleRepository.update(id, input);
    if (!role) throw new NotFoundError(`Role ${id} not found`);
    return role;
  },

  async remove(id: number) {
    await RoleService.getById(id);
    await RoleRepository.delete(id);
  },

  async assignPermission(roleId: number, permissionId: number) {
    await RoleService.getById(roleId);
    const permission = await PermissionRepository.findById(permissionId);
    if (!permission) throw new NotFoundError(`Permission ${permissionId} not found`);
    await RoleRepository.assignPermission(roleId, permissionId);
  },

  async revokePermission(roleId: number, permissionId: number) {
    await RoleService.getById(roleId);
    await RoleRepository.revokePermission(roleId, permissionId);
  },

  async assignToUser(roleId: number, userId: number) {
    await RoleService.getById(roleId);
    const user = await UserRepository.findById(userId);
    if (!user) throw new NotFoundError(`User ${userId} not found`);
    await RoleRepository.assignToUser(userId, roleId);
  },

  async revokeFromUser(roleId: number, userId: number) {
    await RoleService.getById(roleId);
    await RoleRepository.revokeFromUser(userId, roleId);
  },
};
