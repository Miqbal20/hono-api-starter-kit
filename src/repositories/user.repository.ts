import { eq, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { users, type NewUser, type User } from "../db/schema.js";

export const UserRepository = {
  findByEmail(email: string): User | undefined {
    return db.select().from(users).where(eq(users.email, email)).get();
  },

  findById(id: number): User | undefined {
    return db.select().from(users).where(eq(users.id, id)).get();
  },

  create(data: NewUser): User {
    return db.insert(users).values(data).returning().get();
  },

  count(): number {
    const result = db.select({ count: sql<number>`count(*)` }).from(users).get();
    return result?.count ?? 0;
  },
};
