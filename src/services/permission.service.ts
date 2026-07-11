import { PermissionRepository } from "../repositories/permission.repository.js";
import { ConflictError, NotFoundError } from "../utils/errors.js";
import type { CreatePermissionSchema } from "../schemas/permission.schema.js";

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
