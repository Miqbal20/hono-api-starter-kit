import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "../../db/client.js";
import type { NewRole, Permission, Role } from "../../db/types.js";
import { firstOrThrow } from "../../lib/db-result.js";

export const RoleRepository = {
  async list(): Promise<Role[]> {
    return db.select().from(schema.roles).orderBy(schema.roles.id);
  },

  async findById(id: number): Promise<Role | undefined> {
    const [role] = await db.select().from(schema.roles).where(eq(schema.roles.id, id));
    return role;
  },

  async findByName(name: string): Promise<Role | undefined> {
    const [role] = await db.select().from(schema.roles).where(eq(schema.roles.name, name));
    return role;
  },

  async create(data: NewRole): Promise<Role> {
    return firstOrThrow(await db.insert(schema.roles).values(data).returning());
  },

  async update(id: number, data: Partial<NewRole>): Promise<Role | undefined> {
    const [role] = await db
      .update(schema.roles)
      .set({ ...data, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(schema.roles.id, id))
      .returning();
    return role;
  },

  async delete(id: number): Promise<boolean> {
    const [deleted] = await db.delete(schema.roles).where(eq(schema.roles.id, id)).returning({ id: schema.roles.id });
    return deleted !== undefined;
  },

  async listPermissions(roleId: number): Promise<Permission[]> {
    return db
      .select({
        id: schema.permissions.id,
        name: schema.permissions.name,
        description: schema.permissions.description,
        createdAt: schema.permissions.createdAt,
        updatedAt: schema.permissions.updatedAt,
      })
      .from(schema.rolePermissions)
      .innerJoin(schema.permissions, eq(schema.rolePermissions.permissionId, schema.permissions.id))
      .where(eq(schema.rolePermissions.roleId, roleId));
  },

  async assignPermission(roleId: number, permissionId: number): Promise<void> {
    await db.insert(schema.rolePermissions).values({ roleId, permissionId }).onConflictDoNothing();
  },

  async revokePermission(roleId: number, permissionId: number): Promise<void> {
    await db
      .delete(schema.rolePermissions)
      .where(and(eq(schema.rolePermissions.roleId, roleId), eq(schema.rolePermissions.permissionId, permissionId)));
  },

  async listForUser(userId: number): Promise<Role[]> {
    return db
      .select({
        id: schema.roles.id,
        name: schema.roles.name,
        description: schema.roles.description,
        createdAt: schema.roles.createdAt,
        updatedAt: schema.roles.updatedAt,
      })
      .from(schema.userRoles)
      .innerJoin(schema.roles, eq(schema.userRoles.roleId, schema.roles.id))
      .where(eq(schema.userRoles.userId, userId));
  },

  async assignToUser(userId: number, roleId: number): Promise<void> {
    await db.insert(schema.userRoles).values({ userId, roleId }).onConflictDoNothing();
  },

  async revokeFromUser(userId: number, roleId: number): Promise<void> {
    await db
      .delete(schema.userRoles)
      .where(and(eq(schema.userRoles.userId, userId), eq(schema.userRoles.roleId, roleId)));
  },
};
