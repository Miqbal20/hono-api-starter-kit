import { sign, verify } from "hono/jwt";
import { env } from "../config/env.js";

export interface JwtPayload {
  sub: number;
  email: string;
  exp: number;
  [key: string]: unknown;
}

export function signAccessToken(payload: { sub: number; email: string }): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + env.JWT_EXPIRES_IN;
  return sign({ ...payload, exp }, env.JWT_SECRET, "HS256");
}

export function verifyAccessToken(token: string): Promise<JwtPayload> {
  return verify(token, env.JWT_SECRET, "HS256") as Promise<JwtPayload>;
}
