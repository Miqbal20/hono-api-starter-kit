// Hand-written domain types, deliberately not `$inferSelect`/`$inferInsert`
// from either schema.sqlite.ts or schema.postgres.ts - repositories run
// against whichever dialect is active (see client.ts), and both schemas are
// kept structurally identical, so a single dialect-independent type here
// avoids coupling the rest of the app to one schema module.

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  failedLoginAttempts: number;
  lockedUntil: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
export type NewUser = Pick<User, "email" | "passwordHash" | "name">;

export interface Item {
  id: number;
  name: string;
  description: string | null;
  userId: number;
  createdAt: string;
  updatedAt: string;
}
export type NewItem = Pick<Item, "name" | "userId"> & Partial<Pick<Item, "description">>;

export interface Role {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
export type NewRole = Pick<Role, "name"> & Partial<Pick<Role, "description">>;

export interface Permission {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
export type NewPermission = Pick<Permission, "name"> & Partial<Pick<Permission, "description">>;

export interface RolePermission {
  roleId: number;
  permissionId: number;
  createdAt: string;
}

export interface UserRole {
  userId: number;
  roleId: number;
  createdAt: string;
}

export interface RefreshToken {
  id: number;
  userId: number;
  tokenHash: string;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: string;
}
export type NewRefreshToken = Pick<RefreshToken, "userId" | "tokenHash" | "expiresAt">;

export interface AuditLog {
  id: number;
  action: string;
  userId: number | null;
  ip: string | null;
  requestId: string | null;
  metadata: string | null;
  createdAt: string;
}
export type NewAuditLog = Pick<AuditLog, "action" | "userId" | "ip" | "requestId" | "metadata">;
