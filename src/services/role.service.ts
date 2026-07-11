import { RoleRepository } from "../repositories/role.repository.js";
import { PermissionRepository } from "../repositories/permission.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { NotFoundError, ConflictError } from "../utils/errors.js";
import type { CreateRoleSchema, UpdateRoleSchema } from "../schemas/role.schema.js";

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
    return RoleRepository.update(id, input);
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
