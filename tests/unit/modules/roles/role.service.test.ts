import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { Permission, Role, User } from "../../../../src/db/types.js";
import { ConflictError, NotFoundError } from "../../../../src/lib/errors.js";
import { PermissionRepository } from "../../../../src/modules/permissions/permission.repository.js";
import { RoleRepository } from "../../../../src/modules/roles/role.repository.js";
import { RoleService } from "../../../../src/modules/roles/role.service.js";
import { UserRepository } from "../../../../src/modules/users/user.repository.js";

const sampleRole: Role = { id: 1, name: "admin", description: null, createdAt: "", updatedAt: "" };
const samplePermission: Permission = { id: 1, name: "items:read", description: null, createdAt: "", updatedAt: "" };
const sampleUser: User = {
  id: 1,
  email: "user@example.com",
  passwordHash: "x",
  name: "User",
  isActive: true,
  failedLoginAttempts: 0,
  lockedUntil: null,
  createdAt: "",
  updatedAt: "",
};

afterEach(() => {
  mock.restore();
});

describe("RoleService.getById", () => {
  it("throws NotFoundError for an unknown role", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(undefined);

    await expect(RoleService.getById(99)).rejects.toThrow(NotFoundError);
  });
});

describe("RoleService.getWithPermissions", () => {
  it("merges the role with its assigned permissions", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(sampleRole);
    spyOn(RoleRepository, "listPermissions").mockResolvedValue([samplePermission]);

    await expect(RoleService.getWithPermissions(1)).resolves.toEqual({
      ...sampleRole,
      permissions: [samplePermission],
    });
  });
});

describe("RoleService.create", () => {
  it("rejects a duplicate role name", async () => {
    spyOn(RoleRepository, "findByName").mockResolvedValue(sampleRole);

    await expect(RoleService.create({ name: "admin" })).rejects.toThrow(ConflictError);
  });

  it("creates the role when the name is unused", async () => {
    spyOn(RoleRepository, "findByName").mockResolvedValue(undefined);
    const createSpy = spyOn(RoleRepository, "create").mockResolvedValue(sampleRole);

    await RoleService.create({ name: "admin" });

    expect(createSpy).toHaveBeenCalledWith({ name: "admin" });
  });
});

describe("RoleService.assignPermission", () => {
  it("throws NotFoundError when the role does not exist", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(undefined);

    await expect(RoleService.assignPermission(99, 1)).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError when the permission does not exist", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(sampleRole);
    spyOn(PermissionRepository, "findById").mockResolvedValue(undefined);

    await expect(RoleService.assignPermission(1, 99)).rejects.toThrow(NotFoundError);
  });

  it("assigns the permission when both the role and permission exist", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(sampleRole);
    spyOn(PermissionRepository, "findById").mockResolvedValue(samplePermission);
    const assignSpy = spyOn(RoleRepository, "assignPermission").mockResolvedValue(undefined);

    await RoleService.assignPermission(1, 1);

    expect(assignSpy).toHaveBeenCalledWith(1, 1);
  });
});

describe("RoleService.assignToUser", () => {
  it("throws NotFoundError when the user does not exist", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(sampleRole);
    spyOn(UserRepository, "findById").mockResolvedValue(undefined);

    await expect(RoleService.assignToUser(1, 99)).rejects.toThrow(NotFoundError);
  });

  it("assigns the role when both the role and user exist", async () => {
    spyOn(RoleRepository, "findById").mockResolvedValue(sampleRole);
    spyOn(UserRepository, "findById").mockResolvedValue(sampleUser);
    const assignSpy = spyOn(RoleRepository, "assignToUser").mockResolvedValue(undefined);

    await RoleService.assignToUser(1, 1);

    expect(assignSpy).toHaveBeenCalledWith(1, 1);
  });
});
