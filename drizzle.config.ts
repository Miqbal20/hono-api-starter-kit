import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// drizzle-kit reads whichever config this file exports; DB_TYPE picks which
// dialect's schema/migrations `db:generate`/`db:migrate` target. Keep this in
// sync with the switch in src/db/client.ts.
const dbType = process.env.DB_TYPE === "postgres" ? "postgres" : "sqlite";

export default dbType === "postgres"
  ? defineConfig({
      schema: "./src/db/schema.postgres.ts",
      out: "./src/db/migrations/postgres",
      dialect: "postgresql",
      dbCredentials: {
        url: process.env.DATABASE_URL ?? "",
      },
    })
  : defineConfig({
      schema: "./src/db/schema.sqlite.ts",
      out: "./src/db/migrations/sqlite",
      dialect: "sqlite",
      dbCredentials: {
        url: process.env.DATABASE_URL ?? "./data/dev.sqlite",
      },
    });
