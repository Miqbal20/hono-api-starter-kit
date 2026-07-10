import { sign, verify } from "hono/jwt";
import { env } from "../config/env.js";

export interface JwtPayload {
  sub: number;
  email: string;
  exp: number;
  [key: string]: unknown;
}

function parseExpiresInSeconds(expiresIn: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiresIn);
  if (!match) return 3600;

  const value = Number(match[1]);
  const unit = match[2];
  const unitSeconds = { s: 1, m: 60, h: 3600, d: 86400 } as const;
  return value * unitSeconds[unit as keyof typeof unitSeconds];
}

export function signAccessToken(payload: { sub: number; email: string }): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + parseExpiresInSeconds(env.JWT_EXPIRES_IN);
  return sign({ ...payload, exp }, env.JWT_SECRET, "HS256");
}

export function verifyAccessToken(token: string): Promise<JwtPayload> {
  return verify(token, env.JWT_SECRET, "HS256") as Promise<JwtPayload>;
}
