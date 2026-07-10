import { describe, it, expect, spyOn, afterEach, mock } from "bun:test";
import { PermissionService } from "../../../src/services/permission.service.js";
import { PermissionRepository } from "../../../src/repositories/permission.repository.js";
import { NotFoundError, ConflictError } from "../../../src/utils/errors.js";
import type { Permission } from "../../../src/db/schema.js";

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
  it("rejects a duplicate permission name", () => {
    spyOn(PermissionRepository, "findByName").mockReturnValue(samplePermission);

    expect(() => PermissionService.create({ name: "items:read" })).toThrow(ConflictError);
  });

  it("creates the permission when the name is unused", () => {
    spyOn(PermissionRepository, "findByName").mockReturnValue(undefined);
    const createSpy = spyOn(PermissionRepository, "create").mockReturnValue(samplePermission);

    PermissionService.create({ name: "items:read" });

    expect(createSpy).toHaveBeenCalledWith({ name: "items:read" });
  });
});

describe("PermissionService.remove", () => {
  it("throws NotFoundError for an unknown permission", () => {
    spyOn(PermissionRepository, "findById").mockReturnValue(undefined);

    expect(() => PermissionService.remove(99)).toThrow(NotFoundError);
  });

  it("deletes the permission when it exists", () => {
    spyOn(PermissionRepository, "findById").mockReturnValue(samplePermission);
    const deleteSpy = spyOn(PermissionRepository, "delete").mockReturnValue(true);

    PermissionService.remove(1);

    expect(deleteSpy).toHaveBeenCalledWith(1);
  });
});
