# Hono CRUD Boilerplate

Backend starter template built on [Hono](https://hono.dev), with JWT auth and a layered (controller → service → repository) architecture. See `PRD.md` for the full requirements.

## Stack

- [Bun](https://bun.sh) runtime + package manager
- Hono, served natively via Bun (no `@hono/node-server`), with `@hono/zod-openapi` for typed routes + generated OpenAPI spec
- SQLite via Drizzle ORM using Bun's built-in `bun:sqlite` driver, swappable to Postgres later
- zod schemas double as request validation and OpenAPI schema source
- JWT auth (`hono/jwt`) + bcrypt password hashing
- Swagger UI (`@hono/swagger-ui`) for interactive API docs

`better-sqlite3` is kept as a **dev-only** dependency solely because the `drizzle-kit` CLI needs it to talk to SQLite when generating/applying migrations — the app itself never imports it.

## Getting started

```bash
bun install
cp .env.example .env      # edit values as needed
bun run db:generate        # generate migrations from schema (only after schema changes)
bun run db:migrate         # apply migrations
bun run db:seed             # create a test user from SEED_USER_* env vars
bun run dev                  # start dev server with hot reload
```

Server starts on `http://localhost:3000` (configurable via `PORT`).

## API docs

- Swagger UI: `http://localhost:3000/docs`
- Raw OpenAPI 3.0 JSON: `http://localhost:3000/doc`

Click **Authorize** in Swagger UI and paste a JWT (from `POST /auth/login`) to call protected endpoints from the docs UI.

## Scripts

| Script | Purpose |
|---|---|
| `bun run dev` | Run the dev server with watch mode |
| `bun run build` | Bundle to `dist/` via `bun build` |
| `bun run start` | Run the built server (`dist/index.js`) |
| `bun run db:generate` | Generate a new Drizzle migration from schema changes |
| `bun run db:migrate` | Apply pending migrations |
| `bun run db:seed` | Seed a test user |
| `bun run typecheck` | Type-check without emitting (`tsc --noEmit`) |

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | Health check |
| POST | `/auth/login` | — | Login, returns JWT |
| GET | `/dashboard/summary` | Bearer | Aggregate stats |
| GET | `/items` | Bearer | Paginated list (`?page=&pageSize=`) |
| GET | `/items/:id` | Bearer | Get one |
| POST | `/items` | Bearer | Create |
| PUT | `/items/:id` | Bearer | Update |
| DELETE | `/items/:id` | Bearer | Delete |

All responses use a consistent envelope: `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code", "message", "details?" } }`.

## Configuration

Environment variables (see `.env.example`):

| Var | Purpose |
|---|---|
| `PORT` | HTTP port (default `3000`) |
| `NODE_ENV` | `development` \| `test` \| `production` |
| `DATABASE_URL` | Path to the SQLite file (e.g. `./data/dev.sqlite`) |
| `JWT_SECRET` | Signing secret for access tokens (min 16 chars) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1h`, `30m`, `7d` |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` / `SEED_USER_NAME` | Used only by `bun run db:seed` |

`src/config/env.ts` validates these on startup and exits immediately if a required value is missing or invalid — no silent fallback to bad config.

## Project structure

```
src/
  config/        env loading & validation
  db/            drizzle schema, client, migrations, seed
  lib/           createOpenAPIApp() factory (shared validation-error hook, bearer auth const)
  middlewares/   auth (JWT), error handler, request logger
  schemas/       zod request/response schemas (also drive the OpenAPI spec)
  repositories/  Drizzle data access (only layer touching the DB directly)
  services/      business logic
  controllers/   parse Context, call services, shape responses
  routes/        OpenAPIHono instances: createRoute (schema + docs) + auth middleware + controller
  app.ts         Hono app bootstrap, mounts routes + /doc + /docs
  index.ts       entry point (starts the HTTP server)
```

Adding a new resource: create request/response schemas → repository → service → controller → route (using `createOpenAPIApp()` + `createRoute` per endpoint), then mount the route in `src/app.ts`, following the pattern used by `items`. Each `createRoute` config's `responses` and `request` schemas are what populate `/doc` and Swagger UI — keep them in sync with the actual handler.
