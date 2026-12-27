import { handle } from "@hono/vercel";
import { app } from "../src/app.js";

// Node.js runtime (not Edge): config/env.ts's `dotenv/config` and other
// node:* usage aren't Edge-compatible, and Edge buys nothing here since
// neon-http is already fetch-based. Requires DB_TYPE=postgres in the
// Vercel project's env vars - bun:sqlite/local file storage cannot work
// on a serverless filesystem regardless of runtime. See the README's
// "Database" and "Deploying to Vercel" sections.
export const runtime = "nodejs";

export default handle(app);
