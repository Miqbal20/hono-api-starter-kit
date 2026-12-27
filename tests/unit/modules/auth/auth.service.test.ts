import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { User } from "../../../../src/db/types.js";
import { UnauthorizedError } from "../../../../src/lib/errors.js";
import { hashPassword } from "../../../../src/lib/password.js";
import { AuditRepository } from "../../../../src/modules/audit/audit.repository.js";
import { AuthService } from "../../../../src/modules/auth/auth.service.js";
import { RefreshTokenRepository } from "../../../../src/modules/auth/refresh-token.repository.js";
import { UserRepository } from "../../../../src/modules/users/user.repository.js";

beforeEach(() => {
  spyOn(AuditRepository, "create").mockResolvedValue(undefined);
  spyOn(UserRepository, "addFailedLogin").mockResolvedValue(1);
});

afterEach(() => {
  mock.restore();
});

describe("AuthService.login", () => {
  it("rejects an unknown email", async () => {
    spyOn(UserRepository, "findByEmail").mockResolvedValue(undefined);

    await expect(AuthService.login({ email: "missing@example.com", password: "whatever" })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("rejects an incorrect password", async () => {
    const passwordHash = await hashPassword("correct-password");
    const user: User = {
      id: 1,
      email: "user@example.com",
      passwordHash,
      name: "User",
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: "",
      updatedAt: "",
    };
    spyOn(UserRepository, "findByEmail").mockResolvedValue(user);

    await expect(AuthService.login({ email: "user@example.com", password: "wrong-password" })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("returns a token and the user payload for valid credentials", async () => {
    const passwordHash = await hashPassword("correct-password");
    const user: User = {
      id: 1,
      email: "user@example.com",
      passwordHash,
      name: "User",
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: "",
      updatedAt: "",
    };
    spyOn(UserRepository, "findByEmail").mockResolvedValue(user);

    spyOn(RefreshTokenRepository, "create").mockResolvedValue(undefined);

    const result = await AuthService.login({ email: "user@example.com", password: "correct-password" });

    expect(typeof result.token).toBe("string");
    expect(result.token.length).toBeGreaterThan(0);
    expect(result.user).toEqual({ id: 1, email: "user@example.com", name: "User" });
  });

  it("rejects a deactivated user", async () => {
    const passwordHash = await hashPassword("correct-password");
    const user: User = {
      id: 1,
      email: "user@example.com",
      passwordHash,
      name: "User",
      isActive: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: "",
      updatedAt: "",
    };
    spyOn(UserRepository, "findByEmail").mockResolvedValue(user);

    await expect(AuthService.login({ email: "user@example.com", password: "correct-password" })).rejects.toThrow(
      UnauthorizedError,
    );
  });
});
