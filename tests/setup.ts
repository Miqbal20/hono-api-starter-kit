import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Loaded before any test file. These are assigned unconditionally so a local
// `.env` can never point the test suite at a real database.
process.env.NODE_ENV = "test";
process.env.DB_TYPE = "sqlite";
process.env.DATABASE_URL = join(mkdtempSync(join(tmpdir(), "hono-test-")), "test.sqlite");
process.env.JWT_SECRET = "test-only-secret-not-for-production";
process.env.JWT_EXPIRES_IN = "1h";
process.env.REFRESH_TOKEN_EXPIRES_IN = "7d";
process.env.LOGIN_RATE_LIMIT_MAX = "5";
process.env.LOGIN_MAX_ATTEMPTS = "3";
process.env.LOG_FILE = "";
process.env.TRUST_PROXY = "true";
process.env.LOG_LEVEL = "silent";
