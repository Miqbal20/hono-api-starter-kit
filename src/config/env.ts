import "dotenv/config";
import { z } from "zod";

const UNIT_SECONDS = { s: 1, m: 60, h: 3600, d: 86400 } as const;

/** "30m" -> 1800. A malformed value fails at boot instead of silently falling back. */
const durationSeconds = z
  .string()
  .regex(/^\d+[smhd]$/, "Use a number followed by s, m, h or d, e.g. 1h")
  .transform((value) => Number(value.slice(0, -1)) * UNIT_SECONDS[value.slice(-1) as keyof typeof UNIT_SECONDS]);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DB_TYPE: z.enum(["sqlite", "postgres"]).default("sqlite"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: durationSeconds.prefault("1h"),
  REFRESH_TOKEN_EXPIRES_IN: durationSeconds.prefault("7d"),
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  LOGIN_LOCK_DURATION: durationSeconds.prefault("15m"),
  LOG_FILE: z.string().optional(),
  // Only enable behind a proxy that sets X-Forwarded-For, otherwise clients can spoof their IP.
  // Vercel always sits in front as a proxy, and the app cannot see the socket address there.
  TRUST_PROXY: z.stringbool().default(Boolean(process.env.VERCEL)),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
