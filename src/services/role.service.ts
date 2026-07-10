import { RoleRepository } from "../repositories/role.repository.js";
import { PermissionRepository } from "../repositories/permission.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { NotFoundError, ConflictError } from "../utils/errors.js";
import type { CreateRoleSchema, UpdateRoleSchema } from "../schemas/role.schema.js";

export const RoleService = {
  list() {
    return RoleRepository.list();
  },

  getById(id: number) {
    const role = RoleRepository.findById(id);
    if (!role) throw new NotFoundError(`Role ${id} not found`);
    return role;
  },

  getWithPermissions(id: number) {
    const role = RoleService.getById(id);
    const permissions = RoleRepository.listPermissions(id);
    return { ...role, permissions };
  },

  create(input: CreateRoleSchema) {
    const existing = RoleRepository.findByName(input.name);
    if (existing) throw new ConflictError(`Role "${input.name}" already exists`);
    return RoleRepository.create(input);
  },

  update(id: number, input: UpdateRoleSchema) {
    RoleService.getById(id);
    return RoleRepository.update(id, input);
  },

  remove(id: number) {
    RoleService.getById(id);
    RoleRepository.delete(id);
  },

  assignPermission(roleId: number, permissionId: number) {
    RoleService.getById(roleId);
    const permission = PermissionRepository.findById(permissionId);
    if (!permission) throw new NotFoundError(`Permission ${permissionId} not found`);
    RoleRepository.assignPermission(roleId, permissionId);
  },

  revokePermission(roleId: number, permissionId: number) {
    RoleService.getById(roleId);
    RoleRepository.revokePermission(roleId, permissionId);
  },

  assignToUser(roleId: number, userId: number) {
    RoleService.getById(roleId);
    const user = UserRepository.findById(userId);
    if (!user) throw new NotFoundError(`User ${userId} not found`);
    RoleRepository.assignToUser(userId, roleId);
  },

  revokeFromUser(roleId: number, userId: number) {
    RoleService.getById(roleId);
    RoleRepository.revokeFromUser(userId, roleId);
  },
};
