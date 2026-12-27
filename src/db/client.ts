import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleSqlite } from "drizzle-orm/bun-sqlite";
import { drizzle as drizzlePostgres, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { env } from "../config/env.js";
import * as postgresSchema from "./schema.postgres.js";
import * as sqliteSchema from "./schema.sqlite.js";

// Both schema modules define the same table/column names (see
// schema.postgres.ts's header comment), so a repository written once against
// `schema.items` etc. works unchanged against either driver. Drizzle's query
// builder is awaitable regardless of whether the underlying driver is sync
// (bun:sqlite) or async (neon-http) - `await db.select()...` resolves
// correctly either way - which is what makes this safe at runtime.
//
// TypeScript can't express "db and schema are the same dialect, chosen
// together at runtime" across a conditional export, so this asserts both to
// the Postgres shape for type-checking purposes only. The cast never lets a
// sqlite table reach a postgres db instance or vice versa - `createDb()`
// always pairs the matching driver with its matching schema module.
function createDb() {
  if (env.DB_TYPE === "postgres") {
    const sql = neon(env.DATABASE_URL);
    return { db: drizzlePostgres({ client: sql, schema: postgresSchema }), schema: postgresSchema };
  }

  const directory = dirname(env.DATABASE_URL);
  if (directory !== ".") mkdirSync(directory, { recursive: true });
  const sqlite = new Database(env.DATABASE_URL);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  return { db: drizzleSqlite({ client: sqlite, schema: sqliteSchema }), schema: sqliteSchema };
}

const { db: activeDb, schema: activeSchema } = createDb();

export const db = activeDb as unknown as NeonHttpDatabase<typeof postgresSchema>;
export const schema = activeSchema as unknown as typeof postgresSchema;
