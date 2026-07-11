import { eq, sql } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import type { Item, NewItem } from "../db/types.js";

export const ItemRepository = {
  async list(page: number, pageSize: number): Promise<Item[]> {
    return db
      .select()
      .from(schema.items)
      .limit(pageSize)
      .offset((page - 1) * pageSize);
  },

  async count(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(schema.items);
    return Number(result?.count ?? 0);
  },

  async findById(id: number): Promise<Item | undefined> {
    const [item] = await db.select().from(schema.items).where(eq(schema.items.id, id));
    return item;
  },

  async create(data: NewItem): Promise<Item> {
    const [item] = await db.insert(schema.items).values(data).returning();
    return item;
  },

  async update(id: number, data: Partial<NewItem>): Promise<Item | undefined> {
    const [item] = await db
      .update(schema.items)
      .set({ ...data, updatedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(schema.items.id, id))
      .returning();
    return item;
  },

  async delete(id: number): Promise<boolean> {
    const [deleted] = await db.delete(schema.items).where(eq(schema.items.id, id)).returning({ id: schema.items.id });
    return deleted !== undefined;
  },
};
