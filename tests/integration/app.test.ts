import { Database } from "bun:sqlite";
import { beforeAll, describe, expect, it } from "bun:test";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { app } from "../../src/app.js";
import { env } from "../../src/config/env.js";
import { hashPassword } from "../../src/lib/password.js";
import { PERMISSIONS } from "../../src/modules/permissions/permission.constants.js";
import { PermissionRepository } from "../../src/modules/permissions/permission.repository.js";
import { RoleRepository } from "../../src/modules/roles/role.repository.js";
import { UserRepository } from "../../src/modules/users/user.repository.js";

const PASSWORD = "correct-password";
let adminToken = "";
let guestToken = "";

function request(method: string, path: string, options: { token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  return app.request(path, { method, headers, body });
}

async function login(email: string): Promise<string> {
  const res = await request("POST", "/auth/login", { body: { email, password: PASSWORD } });
  const json = (await res.json()) as { data: { token: string } };
  return json.data.token;
}

beforeAll(async () => {
  migrate(drizzle({ client: new Database(env.DATABASE_URL) }), { migrationsFolder: "./src/db/migrations/sqlite" });

  const passwordHash = await hashPassword(PASSWORD);
  const admin = await UserRepository.create({ email: "admin@test.dev", passwordHash, name: "Admin" });
  await UserRepository.create({ email: "guest@test.dev", passwordHash, name: "Guest" });

  const role = await RoleRepository.create({ name: "admin" });
  for (const name of Object.values(PERMISSIONS)) {
    const permission = await PermissionRepository.create({ name });
    await RoleRepository.assignPermission(role.id, permission.id);
  }
  await RoleRepository.assignToUser(admin.id, role.id);

  adminToken = await login("admin@test.dev");
  guestToken = await login("guest@test.dev");
});

describe("HTTP app", () => {
  it("serves the health check with a request id and security headers", async () => {
    const res = await request("GET", "/");

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Request-Id")).toBeTruthy();
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("rejects a protected route without a token", async () => {
    const res = await request("GET", "/items");

    expect(res.status).toBe(401);
  });

  it("rejects a user without the permission and writes nothing", async () => {
    const res = await request("POST", "/items", { token: guestToken, body: { name: "Nope" } });
    const list = await request("GET", "/items", { token: adminToken });

    expect(res.status).toBe(403);
    expect(await list.json()).toMatchObject({ meta: { pagination: { total: 0 } } });
  });

  it("creates, updates and deletes an item", async () => {
    const created = await request("POST", "/items", { token: adminToken, body: { name: "First" } });
    const { data } = (await created.json()) as { data: { id: number } };
    const updated = await request("PUT", `/items/${data.id}`, { token: adminToken, body: { name: "Second" } });
    const removed = await request("DELETE", `/items/${data.id}`, { token: adminToken });

    expect(created.status).toBe(201);
    expect(await updated.json()).toMatchObject({ data: { name: "Second" } });
    expect(removed.status).toBe(204);
  });

  it("returns 422 for input that fails validation", async () => {
    const res = await request("POST", "/items", { token: adminToken, body: { name: "" } });

    expect(res.status).toBe(422);
  });

  it("returns 400, not 500, for malformed JSON", async () => {
    const res = await request("POST", "/auth/login", { body: "{not json" });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "BAD_REQUEST" } });
  });

  it("returns 409 when renaming a role to a name already taken", async () => {
    const created = await request("POST", "/roles", { token: adminToken, body: { name: "editor" } });
    const { data } = (await created.json()) as { data: { id: number } };

    const res = await request("PUT", `/roles/${data.id}`, { token: adminToken, body: { name: "admin" } });

    expect(res.status).toBe(409);
  });

  it("rejects a body over the size limit", async () => {
    const res = await request("POST", "/auth/login", { body: "x".repeat(1024 * 1024 + 1) });

    expect(res.status).toBe(413);
  });

  it("uses the error envelope for unknown routes", async () => {
    const res = await request("GET", "/does-not-exist");

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ success: false, error: { code: "NOT_FOUND" } });
  });
});

type Tokens = { data: { token: string; refreshToken: string; id: number } };

async function createUser(email: string): Promise<number> {
  const res = await request("POST", "/users", { token: adminToken, body: { email, name: "U", password: PASSWORD } });
  return ((await res.json()) as Tokens).data.id;
}

async function loginPair(email: string) {
  const res = await request("POST", "/auth/login", { body: { email, password: PASSWORD } });
  return ((await res.json()) as Tokens).data;
}

describe("sessions", () => {
  it("rotates refresh tokens and ends every session when one is reused", async () => {
    await createUser("rotate@test.dev");
    const first = await loginPair("rotate@test.dev");

    const rotated = await request("POST", "/auth/refresh", { body: { refreshToken: first.refreshToken } });
    const second = ((await rotated.json()) as Tokens).data;
    const reused = await request("POST", "/auth/refresh", { body: { refreshToken: first.refreshToken } });
    const afterReuse = await request("POST", "/auth/refresh", { body: { refreshToken: second.refreshToken } });

    expect(rotated.status).toBe(200);
    expect(reused.status).toBe(401);
    expect(afterReuse.status).toBe(401);
  });

  it("cannot refresh after logout", async () => {
    await createUser("logout@test.dev");
    const { refreshToken } = await loginPair("logout@test.dev");

    const logout = await request("POST", "/auth/logout", { body: { refreshToken } });
    const res = await request("POST", "/auth/refresh", { body: { refreshToken } });

    expect(logout.status).toBe(204);
    expect(res.status).toBe(401);
  });

  it("returns the caller's roles and permissions", async () => {
    const res = await request("GET", "/auth/me", { token: adminToken });

    expect(await res.json()).toMatchObject({ data: { email: "admin@test.dev", roles: ["admin"] } });
  });

  it("changes the password only with the current one, then ends sessions", async () => {
    await createUser("password@test.dev");
    const { token, refreshToken } = await loginPair("password@test.dev");

    const wrong = await request("PUT", "/auth/password", {
      token,
      body: { currentPassword: "wrong", newPassword: "brand-new-password" },
    });
    const changed = await request("PUT", "/auth/password", {
      token,
      body: { currentPassword: PASSWORD, newPassword: "brand-new-password" },
    });
    const refreshed = await request("POST", "/auth/refresh", { body: { refreshToken } });

    expect(wrong.status).toBe(422);
    expect(changed.status).toBe(204);
    expect(refreshed.status).toBe(401);
  });

  it("rate limits repeated failed logins from one address", async () => {
    const attempt = () =>
      app.request("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.9" },
        body: JSON.stringify({ email: "nobody@test.dev", password: "wrong" }),
      });

    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await attempt()).status);

    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe("user management", () => {
  it("never exposes password hashes", async () => {
    const res = await request("GET", "/users", { token: adminToken });

    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain("passwordHash");
  });

  it("forbids a user without users:read", async () => {
    const res = await request("GET", "/users", { token: guestToken });

    expect(res.status).toBe(403);
  });

  it("cuts off a deactivated user immediately", async () => {
    const id = await createUser("deactivate@test.dev");
    const { token, refreshToken } = await loginPair("deactivate@test.dev");

    await request("PUT", `/users/${id}`, { token: adminToken, body: { isActive: false } });
    const me = await request("GET", "/auth/me", { token });
    const refreshed = await request("POST", "/auth/refresh", { body: { refreshToken } });

    expect(me.status).toBe(401);
    expect(refreshed.status).toBe(401);
  });

  it("stops a limited user manager from taking over an administrator", async () => {
    const id = await createUser("manager@test.dev");
    const role = await RoleRepository.create({ name: "user-manager" });
    const permission = await PermissionRepository.findByName(PERMISSIONS.USERS_MANAGE);
    await RoleRepository.assignPermission(role.id, permission?.id ?? 0);
    await RoleRepository.assignToUser(id, role.id);
    const { token } = await loginPair("manager@test.dev");
    const admin = await UserRepository.findByEmail("admin@test.dev");

    const res = await request("PUT", `/users/${admin?.id}/password`, { token, body: { password: "taken-over-123" } });

    expect(res.status).toBe(403);
    expect((await loginPair("admin@test.dev")).token).toBeTruthy();
  });
});

describe("account lock and audit log", () => {
  // One address per account, so the per-IP limit does not interfere with the per-account lock.
  const attempt = (email: string, password: string) =>
    app.request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": email },
      body: JSON.stringify({ email, password }),
    });

  it("locks the account after repeated wrong passwords, until an admin unlocks it", async () => {
    const id = await createUser("locked@test.dev");

    for (let i = 0; i < 3; i++) await attempt("locked@test.dev", "wrong");
    const whileLocked = await attempt("locked@test.dev", PASSWORD);
    const user = await request("GET", `/users/${id}`, { token: adminToken });
    const unlocked = await request("PUT", `/users/${id}/unlock`, { token: adminToken });
    const afterUnlock = await attempt("locked@test.dev", PASSWORD);

    expect(whileLocked.status).toBe(401);
    expect(await user.json()).toMatchObject({ data: { isLocked: true } });
    expect(unlocked.status).toBe(204);
    expect(afterUnlock.status).toBe(200);
  });

  it("resets the failure count after a successful login", async () => {
    await createUser("forgetful@test.dev");

    for (let i = 0; i < 2; i++) await attempt("forgetful@test.dev", "wrong");
    await attempt("forgetful@test.dev", PASSWORD);
    for (let i = 0; i < 2; i++) await attempt("forgetful@test.dev", "wrong");

    expect((await attempt("forgetful@test.dev", PASSWORD)).status).toBe(200);
  });

  it("stores security events and admin actions without secrets", async () => {
    const locked = await request("GET", "/audit-logs?action=auth.account.locked", { token: adminToken });
    const created = await request("GET", "/audit-logs?action=user.created", { token: adminToken });
    const all = await (await request("GET", "/audit-logs?pageSize=100", { token: adminToken })).text();

    expect(((await locked.json()) as { data: unknown[] }).data.length).toBeGreaterThan(0);
    expect(((await created.json()) as { data: unknown[] }).data.length).toBeGreaterThan(0);
    expect(all).not.toContain(PASSWORD);
  });

  it("forbids reading audit logs without permission", async () => {
    expect((await request("GET", "/audit-logs", { token: guestToken })).status).toBe(403);
  });
});
