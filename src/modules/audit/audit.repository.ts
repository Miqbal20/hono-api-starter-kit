import { and, count, desc, eq } from "drizzle-orm";
import { db, schema } from "../../db/client.js";
import type { AuditLog, NewAuditLog } from "../../db/types.js";

export interface AuditFilter {
  userId?: number;
  action?: string;
}

const matching = ({ userId, action }: AuditFilter) =>
  and(
    userId === undefined ? undefined : eq(schema.auditLogs.userId, userId),
    action === undefined ? undefined : eq(schema.auditLogs.action, action),
  );

export const AuditRepository = {
  async create(data: NewAuditLog): Promise<void> {
    await db.insert(schema.auditLogs).values(data);
  },

  async list(filter: AuditFilter, page: number, pageSize: number): Promise<AuditLog[]> {
    return db
      .select()
      .from(schema.auditLogs)
      .where(matching(filter))
      .orderBy(desc(schema.auditLogs.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize);
  },

  async count(filter: AuditFilter): Promise<number> {
    const [result] = await db.select({ total: count() }).from(schema.auditLogs).where(matching(filter));
    return result?.total ?? 0;
  },
};
