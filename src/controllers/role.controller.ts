import type { Context } from "hono";
import { RoleService } from "../services/role.service.js";
import { successResponse } from "../utils/response.js";
import { getValidated } from "../utils/validate.js";
import type { CreateRoleSchema, UpdateRoleSchema, RolePermissionParamSchema, RoleUserParamSchema } from "../schemas/role.schema.js";
import type { IdParamSchema } from "../schemas/common.schema.js";

export const RoleController = {
  async list(c: Context) {
    const roles = await RoleService.list();
    return c.json(successResponse(roles));
  },

  async getById(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const role = await RoleService.getWithPermissions(id);
    return c.json(successResponse(role));
  },

  async create(c: Context) {
    const input = getValidated<CreateRoleSchema>(c, "json");
    const role = await RoleService.create(input);
    return c.json(successResponse(role), 201);
  },

  async update(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const input = getValidated<UpdateRoleSchema>(c, "json");
    const role = await RoleService.update(id, input);
    return c.json(successResponse(role));
  },

  async remove(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    await RoleService.remove(id);
    return c.body(null, 204);
  },

  async assignPermission(c: Context) {
    const { id, permissionId } = getValidated<RolePermissionParamSchema>(c, "param");
    await RoleService.assignPermission(id, permissionId);
    return c.body(null, 204);
  },

  async revokePermission(c: Context) {
    const { id, permissionId } = getValidated<RolePermissionParamSchema>(c, "param");
    await RoleService.revokePermission(id, permissionId);
    return c.body(null, 204);
  },

  async assignToUser(c: Context) {
    const { id, userId } = getValidated<RoleUserParamSchema>(c, "param");
    await RoleService.assignToUser(id, userId);
    return c.body(null, 204);
  },

  async revokeFromUser(c: Context) {
    const { id, userId } = getValidated<RoleUserParamSchema>(c, "param");
    await RoleService.revokeFromUser(id, userId);
    return c.body(null, 204);
  },
};
