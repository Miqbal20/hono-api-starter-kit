import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { permissions, rolePermissions, userRoles, type Permission, type NewPermission } from "../db/schema.js";

export const PermissionRepository = {
  list(): Permission[] {
    return db.select().from(permissions).all();
  },

  findById(id: number): Permission | undefined {
    return db.select().from(permissions).where(eq(permissions.id, id)).get();
  },

  findByName(name: string): Permission | undefined {
    return db.select().from(permissions).where(eq(permissions.name, name)).get();
  },

  create(data: NewPermission): Permission {
    return db.insert(permissions).values(data).returning().get();
  },

  delete(id: number): boolean {
    const deleted = db.delete(permissions).where(eq(permissions.id, id)).returning({ id: permissions.id }).get();
    return deleted !== undefined;
  },

  listNamesForUser(userId: number): string[] {
    const rows = db
      .selectDistinct({ name: permissions.name })
      .from(userRoles)
      .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(userRoles.userId, userId))
      .all();
    return rows.map((row) => row.name);
  },
};
