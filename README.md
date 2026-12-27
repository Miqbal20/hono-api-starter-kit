# Hono CRUD Boilerplate

Backend starter template built on [Hono](https://hono.dev), with JWT auth and a feature-based (routes → service → repository) architecture. See `PRD.md` for the full requirements.

## Stack

- [Bun](https://bun.sh) runtime + package manager
- Hono, served natively via Bun (no `@hono/node-server`), with `@hono/zod-openapi` for typed routes + generated OpenAPI spec
- Drizzle ORM, dual-dialect: **SQLite** (`bun:sqlite`, zero-setup local/Docker default) or **Postgres** (Neon, required for serverless/Vercel) - picked at runtime by `DB_TYPE`, see [Database](#database) below
- zod schemas double as request validation and OpenAPI schema source
- JWT auth (`hono/jwt`) + bcrypt password hashing (`bcryptjs`)
- Role-based access control (RBAC): many-to-many roles/permissions, enforced per-endpoint
- Sessions with rotating refresh tokens, account lock and per-IP rate limit, audit log
- Structured logging with [pino](https://getpino.io)
- [Biome](https://biomejs.dev) for linting and formatting
- Swagger UI (`@hono/swagger-ui`) for interactive API docs

`better-sqlite3` is kept as a **dev-only** dependency solely because the `drizzle-kit` CLI needs it to talk to SQLite when generating/applying migrations — the app itself never imports it.

## Getting started

Requires [Bun](https://bun.sh) 1.3 or newer.

```bash
bun install
cp .env.example .env      # edit values as needed
bun run db:generate        # generate migrations from schema (only after schema changes)
bun run db:migrate         # apply migrations
bun run db:seed             # create a test user + admin role/permissions from SEED_USER_* env vars
bun run dev                  # start dev server with hot reload
```

Server starts on `http://localhost:3000` (configurable via `PORT`).

## Database

`DB_TYPE` picks the dialect (see `.env.example`):

- **`DB_TYPE=sqlite`** (default) — zero setup, `DATABASE_URL` is a file path (`./data/dev.sqlite`). Good for local dev and Docker.
- **`DB_TYPE=postgres`** — `DATABASE_URL` is a Postgres connection string (tested against [Neon](https://neon.tech)):

  ```
  postgresql://neondb_owner:npg_xxxx@ep-wandering-xxxxx-xxxx-pooler.<region>.aws.neon.tech/neondb?sslmode=require&channel_binding=require
  ```

  Required for serverless deployment (Vercel — see below) since `bun:sqlite`'s local file storage can't survive an ephemeral serverless filesystem regardless of runtime.

Both dialects share one repository/service/controller codebase — `src/db/schema.sqlite.ts` and `src/db/schema.postgres.ts` define identical table/column names, and `src/db/client.ts` picks the matching driver+schema pair at startup. `bun run db:generate`/`db:migrate`/`db:seed` all read the same `DB_TYPE` and act on the matching dialect (migrations live in `src/db/migrations/sqlite/` and `src/db/migrations/postgres/` respectively — regenerate whichever one you're using after a schema change, not both, unless you actually changed both files).

## Docker

```bash
cp .env.example .env      # docker-compose reads this both for build args and container env
docker compose up          # runs migrations once, then starts the API on http://localhost:${PORT:-3000}
docker compose --profile tools run --rm seed   # one-off: seed a test user + admin RBAC role
```

- `Dockerfile` is a two-stage build (`build` has devDependencies incl. `drizzle-kit`; `runtime` is production-only, non-root, and is what `docker compose up`'s `api` service runs).
- `docker-compose.yml`'s `migrate` service runs `bun run db:migrate` before `api` starts (`depends_on: condition: service_completed_successfully`); `seed` is excluded from `up` via the `tools` profile so it only runs when asked.
- The container's `PORT` (and everything else, including `DB_TYPE`/`DATABASE_URL`) comes from `.env` via `env_file:` — the same `.env` also drives the host-port mapping (`${PORT:-3000}:${PORT:-3000}`), so whatever `PORT` you set is what gets published.
- The `sqlite-data` named volume (mounted at `/app/data`) is only meaningful when `DB_TYPE=sqlite` — with `DB_TYPE=postgres`, data lives in Neon instead and the volume just sits there empty/unused (harmless, not worth removing conditionally).

## Deploying to Vercel

**Requires `DB_TYPE=postgres`** — set in the Vercel project's Environment Variables along with `DATABASE_URL` (Neon), `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (your deployed frontend's origin). `bun:sqlite`/local file storage cannot work on Vercel's serverless filesystem regardless of runtime, so `DB_TYPE=sqlite` will fail there even though the switch exists for local/Docker use.

- `api/index.ts` wraps the same `app` (from `src/app.ts`) with `@hono/vercel`'s `handle()`, running on the Node.js runtime (not Edge — `dotenv/config` and other `node:*` usage in this codebase aren't Edge-compatible, and Edge buys nothing here since `neon-http` is already `fetch`-based either way).
- `vercel.json` rewrites every path to `/api` so the deployed API keeps the exact same route shape (`/auth/login`, `/items`, ...) as local/Docker — no `/api` prefix leaks into the URLs the frontend calls, and `VITE_API_BASE_URL` doesn't need to change based on deploy target.
- Run migrations against the Neon database **before** deploying (`DB_TYPE=postgres bun run db:migrate` from your machine, or wire it into a CI step) — Vercel doesn't run build-time scripts against your database automatically, and this template deliberately doesn't run migrations at request time.

## API docs

- Swagger UI: `http://localhost:3000/docs`
- Raw OpenAPI 3.0 JSON: `http://localhost:3000/doc`

Click **Authorize** in Swagger UI and paste a JWT (from `POST /auth/login`) to call protected endpoints from the docs UI.

## Authentication

`POST /auth/login` returns a short-lived access `token` (`JWT_EXPIRES_IN`) and a `refreshToken` (`REFRESH_TOKEN_EXPIRES_IN`).

- `POST /auth/refresh` returns a new pair. A refresh token works **once**: presenting it again ends every session of that user, because it may have been stolen. Clients must not send two refreshes in parallel.
- `POST /auth/logout` revokes the refresh token. The access token stays valid until it expires.
- Changing or resetting a password revokes all refresh tokens. Deactivating a user also rejects their access token immediately.
- There is no public sign-up. Users are created by someone with `users:manage`.

### Login protection

- **Account lock**: after `LOGIN_MAX_ATTEMPTS` consecutive wrong passwords the account is locked for `LOGIN_LOCK_DURATION`. Stored in the database, so it holds across restarts and instances. A locked account gets the same `401` as a wrong password, so it does not reveal which emails exist. An admin can lift it with `PUT /users/:id/unlock`.
- **Per-IP rate limit**: `LOGIN_RATE_LIMIT_MAX` failed attempts per 15 minutes, then `429`. Kept **in memory**, so it is per process: on serverless or multiple instances, plug in a shared store (e.g. Redis).
- Trade-off: anyone who knows an email can lock that account on purpose. Raise the threshold or shorten the duration if that matters more than guessing protection.

## Authorization (RBAC)

A user can have several roles and a role several permissions. Permissions are checked **per request**, so granting or revoking a role takes effect immediately.

`bun run db:seed` creates every permission in `src/modules/permissions/permission.constants.ts`, an `admin` role holding all of them, and assigns it to the seed user. **Run it again after upgrading** so `admin` receives newly added permissions.

A user with `users:manage` cannot change, lock, unlock or reset the password of someone holding permissions they lack. Note that `roles:manage` can assign any role, so treat it as full administrator access.

Always use the `PERMISSIONS` constants. A route is protected with its `middleware` property:

```ts
createRoute({ method: "get", path: "/", middleware: protect(PERMISSIONS.ITEMS_READ), ... })
```

## Logs

- **Application logs**: JSON on stdout, level set by `LOG_LEVEL`, each request tagged with `X-Request-Id`. Set `LOG_FILE` to also append them to a file (not on serverless; rotate it externally).
- **Audit log** (`audit_logs` table, `GET /audit-logs?action=&userId=`, needs `audit:read`): logins, failures, locks, logout, refresh token reuse, password changes, and successful user/role/permission changes. Failed logins record the attempted email, which is personal data. There is no automatic retention, so decide how long to keep rows.

## Scripts

| Script                | Purpose                                              |
| --------------------- | ---------------------------------------------------- |
| `bun run dev`         | Run the dev server with watch mode                   |
| `bun run build`       | Bundle to `dist/` via `bun build`                    |
| `bun run start`       | Run the built server (`dist/index.js`)               |
| `bun run db:generate` | Generate a new Drizzle migration from schema changes |
| `bun run db:migrate`  | Apply pending migrations                             |
| `bun run db:seed`     | Seed a test user + default RBAC roles/permissions    |
| `bun run typecheck`   | Type-check without emitting (`tsc --noEmit`)         |
| `bun run test`        | Run the unit test suite (`bun test`)                 |

## Running tests

```bash
bun run test
```

`tests/unit/` mirrors `src/modules/` and stubs repositories with `spyOn()`. `tests/integration/` drives the whole app through `app.request()` against a temporary SQLite file. `tests/setup.ts` sets the environment, so no `.env` is needed and your dev database is never touched.

## Endpoints

| Method | Path                                   | Auth                          | Description                              |
| ------ | -------------------------------------- | ----------------------------- | ---------------------------------------- |
| GET    | `/`                                    | —                             | Health check                             |
| POST   | `/auth/login`                          | —                             | Login, returns JWT                       |
| GET    | `/dashboard/summary`                   | Bearer                        | Aggregate stats                          |
| GET    | `/items`                               | Bearer + `items:read`         | Paginated list (`?page=&pageSize=`)      |
| GET    | `/items/:id`                           | Bearer + `items:read`         | Get one                                  |
| POST   | `/items`                               | Bearer + `items:create`       | Create                                   |
| PUT    | `/items/:id`                           | Bearer + `items:update`       | Update                                   |
| DELETE | `/items/:id`                           | Bearer + `items:delete`       | Delete                                   |
| GET    | `/roles`                               | Bearer + `roles:manage`       | List roles                               |
| GET    | `/roles/:id`                           | Bearer + `roles:manage`       | Get a role with its assigned permissions |
| POST   | `/roles`                               | Bearer + `roles:manage`       | Create a role                            |
| PUT    | `/roles/:id`                           | Bearer + `roles:manage`       | Update a role                            |
| DELETE | `/roles/:id`                           | Bearer + `roles:manage`       | Delete a role                            |
| PUT    | `/roles/:id/permissions/:permissionId` | Bearer + `roles:manage`       | Assign a permission to a role            |
| DELETE | `/roles/:id/permissions/:permissionId` | Bearer + `roles:manage`       | Revoke a permission from a role          |
| PUT    | `/roles/:id/users/:userId`             | Bearer + `roles:manage`       | Assign a role to a user                  |
| DELETE | `/roles/:id/users/:userId`             | Bearer + `roles:manage`       | Revoke a role from a user                |
| GET    | `/permissions`                         | Bearer + `permissions:manage` | List permissions                         |
| POST   | `/permissions`                         | Bearer + `permissions:manage` | Create a permission                      |
| DELETE | `/permissions/:id`                     | Bearer + `permissions:manage` | Delete a permission                      |

All responses use a consistent envelope: `{ "success": true, "data": ... }` or `{ "success": false, "error": { "code", "message", "details?" } }`.

## Configuration

Environment variables (see `.env.example`):

| Var                                                         | Purpose                                                                                 |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `PORT`                                                      | HTTP port (default `3000`)                                                              |
| `NODE_ENV`                                                  | `development` \| `test` \| `production`                                                 |
| `DB_TYPE`                                                   | `sqlite` (default) \| `postgres` — see [Database](#database)                            |
| `DATABASE_URL`                                              | SQLite file path or Postgres connection string, depending on `DB_TYPE`                  |
| `JWT_SECRET`                                                | Signing secret for access tokens (min 16 chars)                                         |
| `JWT_EXPIRES_IN`                                            | Token lifetime, e.g. `1h`, `30m`, `7d`                                                  |
| `CORS_ORIGIN`                                               | Allowed browser origin (default `http://localhost:5173`, the Vue frontend's dev server) |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` / `SEED_USER_NAME` | Used only by `bun run db:seed`                                                          |

`src/config/env.ts` validates these on startup and exits immediately if a required value is missing or invalid — no silent fallback to bad config.

## Project structure

```
src/
  modules/<feature>/   one folder per feature: *.routes.ts, *.schema.ts, *.service.ts, *.repository.ts
                       (audit, auth, dashboard, health, items, permissions, roles, users)
  middlewares/         auth + RBAC, audit, rate limit, error handler, request logger
  lib/                 shared building blocks: router factory, OpenAPI helpers, errors, jwt, logger
  config/              env loading and validation
  db/                  schema.sqlite.ts / schema.postgres.ts, types.ts, client.ts, seed.ts, migrations/
  app.ts               global middleware, mounts the modules, /doc and /docs
  index.ts             server entry point
api/index.ts           Vercel entry point
tests/
  unit/modules/        service tests
  integration/         HTTP tests
```

Requests flow `routes → service → repository`. Routes only validate and shape responses; services hold the rules and never see the HTTP context; only repositories touch the database.

Adding a feature: create `src/modules/<feature>/` with schema, repository, service and routes (copy `items`), add its permissions to `permission.constants.ts` and `seed.ts`, then mount it in `src/app.ts`.

The schema exists in two files. After changing **both**, run `db:generate` once per `DB_TYPE` and read the generated SQL before committing it.
