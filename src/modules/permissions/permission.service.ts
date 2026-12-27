import { ConflictError, NotFoundError } from "../../lib/errors.js";
import { PermissionRepository } from "./permission.repository.js";
import type { CreatePermissionSchema } from "./permission.schema.js";

export const PermissionService = {
  list() {
    return PermissionRepository.list();
  },

  async create(input: CreatePermissionSchema) {
    const existing = await PermissionRepository.findByName(input.name);
    if (existing) throw new ConflictError(`Permission "${input.name}" already exists`);
    return PermissionRepository.create(input);
  },

  async remove(id: number) {
    const permission = await PermissionRepository.findById(id);
    if (!permission) throw new NotFoundError(`Permission ${id} not found`);
    await PermissionRepository.delete(id);
  },
};
