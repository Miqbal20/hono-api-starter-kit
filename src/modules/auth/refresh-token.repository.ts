import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "../../db/client.js";
import type { NewRefreshToken, RefreshToken } from "../../db/types.js";

export const RefreshTokenRepository = {
  async create(data: NewRefreshToken): Promise<void> {
    await db.insert(schema.refreshTokens).values(data);
  },

  async findByHash(tokenHash: string): Promise<RefreshToken | undefined> {
    const [token] = await db.select().from(schema.refreshTokens).where(eq(schema.refreshTokens.tokenHash, tokenHash));
    return token;
  },

  /** Single statement, so two concurrent requests cannot both claim the same token. */
  async revokeActive(tokenHash: string, revokedAt: number): Promise<RefreshToken | undefined> {
    const [token] = await db
      .update(schema.refreshTokens)
      .set({ revokedAt })
      .where(and(eq(schema.refreshTokens.tokenHash, tokenHash), isNull(schema.refreshTokens.revokedAt)))
      .returning();
    return token;
  },

  async revokeAllForUser(userId: number, revokedAt: number): Promise<void> {
    await db
      .update(schema.refreshTokens)
      .set({ revokedAt })
      .where(and(eq(schema.refreshTokens.userId, userId), isNull(schema.refreshTokens.revokedAt)));
  },
};
