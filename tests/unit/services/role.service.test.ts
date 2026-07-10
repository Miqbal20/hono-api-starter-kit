import { describe, it, expect, spyOn, afterEach, mock } from "bun:test";
import { RoleService } from "../../../src/services/role.service.js";
import { RoleRepository } from "../../../src/repositories/role.repository.js";
import { PermissionRepository } from "../../../src/repositories/permission.repository.js";
import { UserRepository } from "../../../src/repositories/user.repository.js";
import { NotFoundError, ConflictError } from "../../../src/utils/errors.js";
import type { Role, Permission, User } from "../../../src/db/schema.js";

const sampleRole: Role = { id: 1, name: "admin", description: null, createdAt: "", updatedAt: "" };
const samplePermission: Permission = { id: 1, name: "items:read", description: null, createdAt: "", updatedAt: "" };
const sampleUser: User = { id: 1, email: "user@example.com", passwordHash: "x", name: "User", createdAt: "", updatedAt: "" };

afterEach(() => {
  mock.restore();
});

describe("RoleService.getById", () => {
  it("throws NotFoundError for an unknown role", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(undefined);

    expect(() => RoleService.getById(99)).toThrow(NotFoundError);
  });
});

describe("RoleService.getWithPermissions", () => {
  it("merges the role with its assigned permissions", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(sampleRole);
    spyOn(RoleRepository, "listPermissions").mockReturnValue([samplePermission]);

    expect(RoleService.getWithPermissions(1)).toEqual({ ...sampleRole, permissions: [samplePermission] });
  });
});

describe("RoleService.create", () => {
  it("rejects a duplicate role name", () => {
    spyOn(RoleRepository, "findByName").mockReturnValue(sampleRole);

    expect(() => RoleService.create({ name: "admin" })).toThrow(ConflictError);
  });

  it("creates the role when the name is unused", () => {
    spyOn(RoleRepository, "findByName").mockReturnValue(undefined);
    const createSpy = spyOn(RoleRepository, "create").mockReturnValue(sampleRole);

    RoleService.create({ name: "admin" });

    expect(createSpy).toHaveBeenCalledWith({ name: "admin" });
  });
});

describe("RoleService.assignPermission", () => {
  it("throws NotFoundError when the role does not exist", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(undefined);

    expect(() => RoleService.assignPermission(99, 1)).toThrow(NotFoundError);
  });

  it("throws NotFoundError when the permission does not exist", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(sampleRole);
    spyOn(PermissionRepository, "findById").mockReturnValue(undefined);

    expect(() => RoleService.assignPermission(1, 99)).toThrow(NotFoundError);
  });

  it("assigns the permission when both the role and permission exist", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(sampleRole);
    spyOn(PermissionRepository, "findById").mockReturnValue(samplePermission);
    const assignSpy = spyOn(RoleRepository, "assignPermission").mockReturnValue(undefined);

    RoleService.assignPermission(1, 1);

    expect(assignSpy).toHaveBeenCalledWith(1, 1);
  });
});

describe("RoleService.assignToUser", () => {
  it("throws NotFoundError when the user does not exist", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(sampleRole);
    spyOn(UserRepository, "findById").mockReturnValue(undefined);

    expect(() => RoleService.assignToUser(1, 99)).toThrow(NotFoundError);
  });

  it("assigns the role when both the role and user exist", () => {
    spyOn(RoleRepository, "findById").mockReturnValue(sampleRole);
    spyOn(UserRepository, "findById").mockReturnValue(sampleUser);
    const assignSpy = spyOn(RoleRepository, "assignToUser").mockReturnValue(undefined);

    RoleService.assignToUser(1, 1);

    expect(assignSpy).toHaveBeenCalledWith(1, 1);
  });
});
