import { createHash, randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import type { User } from "../../db/types.js";
import type { RequestInfo } from "../../lib/client-info.js";
import { UnauthorizedError } from "../../lib/errors.js";
import { signAccessToken } from "../../lib/jwt.js";
import { AuditService } from "../audit/audit.service.js";
import { UserRepository } from "../users/user.repository.js";
import { RefreshTokenRepository } from "./refresh-token.repository.js";

const nowSeconds = () => Math.floor(Date.now() / 1000);

// Only the hash is stored: a leaked table cannot be replayed as tokens.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const invalidToken = () => new UnauthorizedError("Invalid or expired refresh token");

export const SessionService = {
  async issue(user: Pick<User, "id" | "email">) {
    const refreshToken = randomBytes(32).toString("base64url");
    await RefreshTokenRepository.create({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: nowSeconds() + env.REFRESH_TOKEN_EXPIRES_IN,
    });
    const token = await signAccessToken({ sub: user.id, email: user.email });
    return { token, refreshToken };
  },

  /** Rotation: each refresh token works once. */
  async refresh(refreshToken: string, info?: RequestInfo) {
    const tokenHash = hashToken(refreshToken);
    const claimed = await RefreshTokenRepository.revokeActive(tokenHash, nowSeconds());

    if (!claimed) {
      // A token presented twice may have been stolen, so end every session of that user.
      const reused = await RefreshTokenRepository.findByHash(tokenHash);
      if (reused) {
        await SessionService.revokeAll(reused.userId);
        await AuditService.record({ action: "auth.refresh.reused", userId: reused.userId, ...info });
      }
      throw invalidToken();
    }

    if (claimed.expiresAt <= nowSeconds()) throw invalidToken();

    const user = await UserRepository.findById(claimed.userId);
    if (!user?.isActive) throw invalidToken();

    return SessionService.issue(user);
  },

  async revoke(refreshToken: string, info?: RequestInfo): Promise<void> {
    const revoked = await RefreshTokenRepository.revokeActive(hashToken(refreshToken), nowSeconds());
    if (revoked) await AuditService.record({ action: "auth.logout", userId: revoked.userId, ...info });
  },

  async revokeAll(userId: number): Promise<void> {
    await RefreshTokenRepository.revokeAllForUser(userId, nowSeconds());
  },
};
