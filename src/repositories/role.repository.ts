import { eq, and, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { roles, rolePermissions, userRoles, permissions, type Role, type NewRole, type Permission } from "../db/schema.js";

export const RoleRepository = {
  list(): Role[] {
    return db.select().from(roles).all();
  },

  findById(id: number): Role | undefined {
    return db.select().from(roles).where(eq(roles.id, id)).get();
  },

  findByName(name: string): Role | undefined {
    return db.select().from(roles).where(eq(roles.name, name)).get();
  },

  create(data: NewRole): Role {
    return db.insert(roles).values(data).returning().get();
  },

  update(id: number, data: Partial<NewRole>): Role | undefined {
    return db
      .update(roles)
      .set({ ...data, updatedAt: sql`(current_timestamp)` })
      .where(eq(roles.id, id))
      .returning()
      .get();
  },

  delete(id: number): boolean {
    const deleted = db.delete(roles).where(eq(roles.id, id)).returning({ id: roles.id }).get();
    return deleted !== undefined;
  },

  listPermissions(roleId: number): Permission[] {
    return db
      .select({
        id: permissions.id,
        name: permissions.name,
        description: permissions.description,
        createdAt: permissions.createdAt,
        updatedAt: permissions.updatedAt,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, roleId))
      .all();
  },

  assignPermission(roleId: number, permissionId: number): void {
    db.insert(rolePermissions).values({ roleId, permissionId }).onConflictDoNothing().run();
  },

  revokePermission(roleId: number, permissionId: number): void {
    db.delete(rolePermissions)
      .where(and(eq(rolePermissions.roleId, roleId), eq(rolePermissions.permissionId, permissionId)))
      .run();
  },

  listForUser(userId: number): Role[] {
    return db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        createdAt: roles.createdAt,
        updatedAt: roles.updatedAt,
      })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId))
      .all();
  },

  assignToUser(userId: number, roleId: number): void {
    db.insert(userRoles).values({ userId, roleId }).onConflictDoNothing().run();
  },

  revokeFromUser(userId: number, roleId: number): void {
    db.delete(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)))
      .run();
  },
};
