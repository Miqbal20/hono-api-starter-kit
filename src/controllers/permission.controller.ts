import type { Context } from "hono";
import { PermissionService } from "../services/permission.service.js";
import { successResponse } from "../utils/response.js";
import { getValidated } from "../utils/validate.js";
import type { CreatePermissionSchema } from "../schemas/permission.schema.js";
import type { IdParamSchema } from "../schemas/common.schema.js";

export const PermissionController = {
  async list(c: Context) {
    const permissions = await PermissionService.list();
    return c.json(successResponse(permissions));
  },

  async create(c: Context) {
    const input = getValidated<CreatePermissionSchema>(c, "json");
    const permission = await PermissionService.create(input);
    return c.json(successResponse(permission), 201);
  },

  async remove(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    await PermissionService.remove(id);
    return c.body(null, 204);
  },
};
