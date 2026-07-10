import { eq, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { items, type Item, type NewItem } from "../db/schema.js";

export const ItemRepository = {
  list(page: number, pageSize: number): Item[] {
    return db
      .select()
      .from(items)
      .limit(pageSize)
      .offset((page - 1) * pageSize)
      .all();
  },

  count(): number {
    const result = db.select({ count: sql<number>`count(*)` }).from(items).get();
    return result?.count ?? 0;
  },

  findById(id: number): Item | undefined {
    return db.select().from(items).where(eq(items.id, id)).get();
  },

  create(data: NewItem): Item {
    return db.insert(items).values(data).returning().get();
  },

  update(id: number, data: Partial<NewItem>): Item | undefined {
    return db
      .update(items)
      .set({ ...data, updatedAt: sql`(current_timestamp)` })
      .where(eq(items.id, id))
      .returning()
      .get();
  },

  delete(id: number): boolean {
    const deleted = db.delete(items).where(eq(items.id, id)).returning({ id: items.id }).get();
    return deleted !== undefined;
  },
};
