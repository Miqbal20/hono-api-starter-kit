# Hono CRUD Boilerplate

Backend starter template built on [Hono](https://hono.dev), with JWT auth and a layered (controller → service → repository) architecture. See `PRD.md` for the full requirements.

## Stack

- [Bun](https://bun.sh) runtime + package manager
- Hono, served natively via Bun (no `@hono/node-server`), with `@hono/zod-openapi` for typed routes + generated OpenAPI spec
- SQLite via Drizzle ORM using Bun's built-in `bun:sqlite` driver, swappable to Postgres later
- zod schemas double as request validation and OpenAPI schema source
- JWT auth (`hono/jwt`) + bcrypt password hashing
- Role-based access control (RBAC): many-to-many roles/permissions, enforced per-endpoint
- Swagger UI (`@hono/swagger-ui`) for interactive API docs

`better-sqlite3` is kept as a **dev-only** dependency solely because the `drizzle-kit` CLI needs it to talk to SQLite when generating/applying migrations — the app itself never imports it.

## Getting started

```bash
bun install
cp .env.example .env      # edit values as needed
bun run db:generate        # generate migrations from schema (only after schema changes)
bun run db:migrate         # apply migrations
bun run db:seed             # create a test user + admin role/permissions from SEED_USER_* env vars
bun run dev                  # start dev server with hot reload
```

Server starts on `http://localhost:3000` (configurable via `PORT`).

## Docker

```bash
cp .env.example .env      # docker-compose reads this both for build args and container env
docker compose up          # runs migrations once, then starts the API on http://localhost:${PORT:-3000}
docker compose --profile tools run --rm seed   # one-off: seed a test user + admin RBAC role
```

- `Dockerfile` is a two-stage build (`build` has devDependencies incl. `drizzle-kit`; `runtime` is production-only, non-root, and is what `docker compose up`'s `api` service runs).
- `docker-compose.yml`'s `migrate` service runs `bun run db:migrate` against a named `sqlite-data` volume before `api` starts (`depends_on: condition: service_completed_successfully`); `seed` is excluded from `up` via the `tools` profile so it only runs when asked.
- The container's `PORT` (and everything else) comes from `.env` via `env_file:` — the same `.env` also drives the host-port mapping (`${PORT:-3000}:${PORT:-3000}`), so whatever `PORT` you set is what gets published.

## API docs

- Swagger UI: `http://localhost:3000/docs`
- Raw OpenAPI 3.0 JSON: `http://localhost:3000/doc`

Click **Authorize** in Swagger UI and paste a JWT (from `POST /auth/login`) to call protected endpoints from the docs UI.

## Authorization (RBAC)

Roles and permissions are many-to-many: a user can have several roles, and a role can have several permissions (`roles`, `permissions`, `role_permissions`, `user_roles` tables). `requirePermission("resource:action")` (`src/middlewares/auth.ts`) checks the caller's permissions **per request** — not cached in the JWT — so granting or revoking a role takes effect immediately, no re-login needed.

`bun run db:seed` creates the default permission set (`items:create/read/update/delete`, `roles:manage`, `permissions:manage`), an `admin` role with all of them, and assigns that role to the seed user — so the seeded login can immediately manage roles/permissions and hit every `/items` endpoint.

Permission names are centralized in `src/constants/permissions.ts` (`PERMISSIONS.ITEMS_READ`, etc.) — always reference the constant, never a raw string literal, so a typo can't silently leave a route permanently `403`.

Manage roles/permissions/assignments via the `/roles` and `/permissions` endpoints below (both require the `roles:manage` / `permissions:manage` permission). For a new resource that needs per-endpoint permissions (different permission per HTTP method on the same path), use the `protectedRoute(app, permission, route, handler)` helper from `src/lib/create-app.ts` instead of wiring `.openapi()` and a permission middleware separately — `OpenAPIHono#openapi()` only accepts `(route, handler, hook?)`, not a middleware chain, so `protectedRoute()` registers both consistently from a single `route` definition.

## Scripts

| Script | Purpose |
|---|---|
| `bun run dev` | Run the dev server with watch mode |
| `bun run build` | Bundle to `dist/` via `bun build` |
| `bun run start` | Run the built server (`dist/index.js`) |
| `bun run db:generate` | Generate a new Drizzle migration from schema changes |
| `bun run db:migrate` | Apply pending migrations |
| `bun run db:seed` | Seed a test user + default RBAC roles/permissions |
| `bun run typecheck` | Type-check without emitting (`tsc --noEmit`) |
| `bun run test` | Run the unit test suite (`bun test`) |

## Running tests

```bash
bun run test
```

Uses Bun's built-in, Jest-compatible test runner — no extra dependency. Tests live in `tests/unit/services/`, mirroring `src/services/`. Repositories are plain singleton objects (no dependency injection), so tests use `spyOn()` from `bun:test` to stub out repository calls, keeping each service test fast, isolated, and independent of the real database.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | Health check |
| POST | `/auth/login` | — | Login, returns JWT |
| GET | `/dashboard/summary` | Bearer | Aggregate stats |
| GET | `/items` | Bearer + `items:read` | Paginated list (`?page=&pageSize=`) |
| GET | `/items/:id` | Bearer + `items:read` | Get one |
| POST | `/items` | Bearer + `items:create` | Create |
| PUT | `/items/:id` | Bearer + `items:update` | Update |
| DELETE | `/items/:id` | Bearer + `items:delete` | Delete |
| GET | `/roles` | Bearer + `roles:manage` | List roles |
| GET | `/roles/:id` | Bearer + `roles:manage` | Get a role with its assigned permissions |
| POST | `/roles` | Bearer + `roles:manage` | Create a role |
| PUT | `/roles/:id` | Bearer + `roles:manage` | Update a role |
| DELETE | `/roles/:id` | Bearer + `roles:manage` | Delete a role |
| PUT | `/roles/:id/permissions/:permissionId` | Bearer + `roles:manage` | Assign a permission to a role |
| DELETE | `/roles/:id/permissions/:permissionId` | Bearer + `roles:manage` | Revoke a permission from a role |
| PUT | `/roles/:id/users/:userId` | Bearer + `roles:manage` | Assign a role to a user |
| DELETE | `/roles/:id/users/:userId` | Bearer + `roles:manage` | Revoke a role from a user |
| GET | `/permissions` | Bearer + `permissions:manage` | List permissions |
| POST | `/permissions` | Bearer + `permissions:manage` | Create a permission |
| DELETE | `/permissions/:id` | Bearer + `permissions:manage` | Delete a permission |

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
  constants/     shared constant values (e.g. permission names)
  db/            drizzle schema, client, migrations, seed
  lib/           createOpenAPIApp() factory + protectedRoute() helper (bearer auth const)
  middlewares/   auth (JWT + RBAC permission checks), error handler, request logger
  schemas/       zod request/response schemas (also drive the OpenAPI spec)
  repositories/  Drizzle data access (only layer touching the DB directly)
  services/      business logic
  controllers/   parse Context, call services, shape responses
  routes/        OpenAPIHono instances: createRoute (schema + docs) + auth/permission middleware + controller
  app.ts         Hono app bootstrap, mounts routes + /doc + /docs
  index.ts       entry point (starts the HTTP server)
tests/
  unit/services/ service-layer unit tests, mirroring src/services/
```

Adding a new resource: create request/response schemas → repository → service → controller → route (using `createOpenAPIApp()` + `createRoute` per endpoint, and `protectedRoute()` instead of `.openapi()` directly if it needs permission checks), then mount the route in `src/app.ts`, following the pattern used by `items`. Each `createRoute` config's `responses` and `request` schemas are what populate `/doc` and Swagger UI — keep them in sync with the actual handler.
