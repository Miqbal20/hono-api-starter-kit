import { eq, sql } from "drizzle-orm";
import { db, schema } from "../../db/client.js";
import type { NewUser, User } from "../../db/types.js";
import { firstOrThrow } from "../../lib/db-result.js";

export const UserRepository = {
  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
    return user;
  },

  async findById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id));
    return user;
  },

  async create(data: NewUser): Promise<User> {
    return firstOrThrow(await db.insert(schema.users).values(data).returning());
  },

  async list(page: number, pageSize: number): Promise<User[]> {
    return db
      .select()
      .from(schema.users)
      .orderBy(schema.users.id)
      .limit(pageSize)
      .offset((page - 1) * pageSize);
  },

  async update(
    id: number,
    data: Partial<Pick<User, "email" | "name" | "passwordHash" | "isActive" | "failedLoginAttempts" | "lockedUntil">>,
  ): Promise<User | undefined> {
    const [user] = await db
      .update(schema.users)
      .set({ ...data, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(schema.users.id, id))
      .returning();
    return user;
  },

  /** Incremented in SQL so parallel attempts cannot overwrite each other. Returns the new total. */
  async addFailedLogin(id: number): Promise<number> {
    const [user] = await db
      .update(schema.users)
      .set({ failedLoginAttempts: sql`${schema.users.failedLoginAttempts} + 1` })
      .where(eq(schema.users.id, id))
      .returning({ total: schema.users.failedLoginAttempts });
    return user?.total ?? 0;
  },

  async count(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(schema.users);
    return Number(result?.count ?? 0);
  },
};
