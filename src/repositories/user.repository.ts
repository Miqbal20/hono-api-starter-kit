import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import type { NewUser, User } from "../db/types.js";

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
    const [user] = await db.insert(schema.users).values(data).returning();
    return user;
  },

  async count(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(schema.users);
    return Number(result?.count ?? 0);
  },
};
