import { eq } from "drizzle-orm";
import { db, schema } from "../../db/client.js";
import type { NewPermission, Permission } from "../../db/types.js";
import { firstOrThrow } from "../../lib/db-result.js";

export const PermissionRepository = {
  async list(): Promise<Permission[]> {
    return db.select().from(schema.permissions).orderBy(schema.permissions.id);
  },

  async findById(id: number): Promise<Permission | undefined> {
    const [permission] = await db.select().from(schema.permissions).where(eq(schema.permissions.id, id));
    return permission;
  },

  async findByName(name: string): Promise<Permission | undefined> {
    const [permission] = await db.select().from(schema.permissions).where(eq(schema.permissions.name, name));
    return permission;
  },

  async create(data: NewPermission): Promise<Permission> {
    return firstOrThrow(await db.insert(schema.permissions).values(data).returning());
  },

  async delete(id: number): Promise<boolean> {
    const [deleted] = await db
      .delete(schema.permissions)
      .where(eq(schema.permissions.id, id))
      .returning({ id: schema.permissions.id });
    return deleted !== undefined;
  },

  async listNamesForUser(userId: number): Promise<string[]> {
    const rows = await db
      .selectDistinct({ name: schema.permissions.name })
      .from(schema.userRoles)
      .innerJoin(schema.rolePermissions, eq(schema.userRoles.roleId, schema.rolePermissions.roleId))
      .innerJoin(schema.permissions, eq(schema.rolePermissions.permissionId, schema.permissions.id))
      .where(eq(schema.userRoles.userId, userId));
    return rows.map((row) => row.name);
  },
};
