import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { Permission } from "../../../../src/db/types.js";
import { ConflictError, NotFoundError } from "../../../../src/lib/errors.js";
import { PermissionRepository } from "../../../../src/modules/permissions/permission.repository.js";
import { PermissionService } from "../../../../src/modules/permissions/permission.service.js";

const samplePermission: Permission = {
  id: 1,
  name: "items:read",
  description: null,
  createdAt: "",
  updatedAt: "",
};

afterEach(() => {
  mock.restore();
});

describe("PermissionService.create", () => {
  it("rejects a duplicate permission name", async () => {
    spyOn(PermissionRepository, "findByName").mockResolvedValue(samplePermission);

    await expect(PermissionService.create({ name: "items:read" })).rejects.toThrow(ConflictError);
  });

  it("creates the permission when the name is unused", async () => {
    spyOn(PermissionRepository, "findByName").mockResolvedValue(undefined);
    const createSpy = spyOn(PermissionRepository, "create").mockResolvedValue(samplePermission);

    await PermissionService.create({ name: "items:read" });

    expect(createSpy).toHaveBeenCalledWith({ name: "items:read" });
  });
});

describe("PermissionService.remove", () => {
  it("throws NotFoundError for an unknown permission", async () => {
    spyOn(PermissionRepository, "findById").mockResolvedValue(undefined);

    await expect(PermissionService.remove(99)).rejects.toThrow(NotFoundError);
  });

  it("deletes the permission when it exists", async () => {
    spyOn(PermissionRepository, "findById").mockResolvedValue(samplePermission);
    const deleteSpy = spyOn(PermissionRepository, "delete").mockResolvedValue(true);

    await PermissionService.remove(1);

    expect(deleteSpy).toHaveBeenCalledWith(1);
  });
});
