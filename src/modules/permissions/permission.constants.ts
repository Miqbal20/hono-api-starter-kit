export const PERMISSIONS = {
  ITEMS_CREATE: "items:create",
  ITEMS_READ: "items:read",
  ITEMS_UPDATE: "items:update",
  ITEMS_DELETE: "items:delete",
  ROLES_MANAGE: "roles:manage",
  PERMISSIONS_MANAGE: "permissions:manage",
  AUDIT_READ: "audit:read",
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
} as const;

export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
