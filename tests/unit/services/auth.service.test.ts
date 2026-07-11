import { describe, it, expect, spyOn, afterEach, mock } from "bun:test";
import { AuthService } from "../../../src/services/auth.service.js";
import { UserRepository } from "../../../src/repositories/user.repository.js";
import { hashPassword } from "../../../src/utils/hash.js";
import { UnauthorizedError } from "../../../src/utils/errors.js";
import type { User } from "../../../src/db/types.js";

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
    const user: User = { id: 1, email: "user@example.com", passwordHash, name: "User", createdAt: "", updatedAt: "" };
    spyOn(UserRepository, "findByEmail").mockResolvedValue(user);

    await expect(AuthService.login({ email: "user@example.com", password: "wrong-password" })).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("returns a token and the user payload for valid credentials", async () => {
    const passwordHash = await hashPassword("correct-password");
    const user: User = { id: 1, email: "user@example.com", passwordHash, name: "User", createdAt: "", updatedAt: "" };
    spyOn(UserRepository, "findByEmail").mockResolvedValue(user);

    const result = await AuthService.login({ email: "user@example.com", password: "correct-password" });

    expect(typeof result.token).toBe("string");
    expect(result.token.length).toBeGreaterThan(0);
    expect(result.user).toEqual({ id: 1, email: "user@example.com", name: "User" });
  });
});
