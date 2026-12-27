# PRD: Hono CRUD Backend Boilerplate

- **Author:** miqbal20
- **Status:** Draft
- **Date:** 2026-07-10
- **Version:** 0.2

> **Update 2026-12-27:** RBAC, user management, refresh tokens with logout, login lock/rate limiting and audit logging are now implemented. They supersede the related exclusions below. Code is organised by feature (`src/modules/`). `README.md` describes the current behaviour.

## Overview

A starter backend template built on **Hono** (Node.js + pnpm) that demonstrates a minimal but production-shaped CRUD API: public landing/health route, JWT-based login, a protected dashboard summary endpoint, and full CRUD for a sample resource (`items`). Data is persisted via **SQLite** through **Drizzle ORM**, chosen so the schema can be switched to PostgreSQL later with minimal changes. The goal is a reusable template developers can clone to bootstrap new backend projects without re-solving auth, layering, or DB setup each time.

## Problem Statement / Background

New backend projects repeatedly re-implement the same boilerplate: project structure, JWT auth flow, password hashing, layered architecture (controller/service/repository), and a basic protected CRUD resource. Without a template, this setup is redone from scratch or copy-pasted inconsistently across projects, causing structural drift and repeated bugs (e.g., inconsistent error shapes, missing input validation). This template exists to give a consistent, best-practice starting point specifically for Hono-based Node.js services.

## Goals & Success Metrics

| Goal                                            | Metric                                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Provide a working auth flow out of the box      | Login issues a valid JWT; protected routes reject requests without a valid token (401)                  |
| Provide a working CRUD reference implementation | All 5 CRUD operations on `items` pass manual/integration test coverage                                  |
| Keep the template swappable to Postgres later   | DB access isolated behind Drizzle schema/repositories; no raw SQLite-only calls in services/controllers |
| Keep setup time for a new dev low               | `pnpm install && pnpm dev` runs the server with no manual steps beyond copying `.env.example`           |

## Non-Goals / Out of Scope

- No user registration/signup flow (login only; users seeded/created manually or via a seed script)
- No frontend/UI — `dashboard` is an API endpoint only, not a rendered page
- No production deployment/CI setup as part of this PRD (covered separately if needed)
- No file uploads, email sending, or third-party integrations

## Target User / Persona

**Backend developer (including the author)** starting a new small-to-medium Node.js API project who wants a clean, consistent starting point instead of building auth/CRUD/project structure from zero each time.

## User Stories

- As a developer, I want a health-check root endpoint, so that I can verify the server is running.
- As a developer, I want to log in with email/password and receive a JWT, so that I can authenticate subsequent requests.
- As an authenticated user, I want to call a dashboard summary endpoint, so that I can see aggregate stats (e.g., total items) without building a new endpoint from scratch.
- As an authenticated user, I want to create, read, update, and delete `items`, so that the template demonstrates a full CRUD reference I can copy for real resources.
- As a developer, I want request bodies validated at the boundary, so that invalid data never reaches business logic.

## Functional Requirements

**Must have**

- `GET /` — returns a simple health/welcome response (no auth)
- `POST /auth/login` — accepts email + password, verifies against hashed password in `users` table, returns a signed JWT on success, `401` on invalid credentials
- JWT middleware that protects routes, returning `401` when the token is missing/invalid/expired
- `GET /dashboard/summary` — protected; returns basic aggregate data (e.g., item count)
- `items` CRUD, all protected:
  - `GET /items` (paginated list)
  - `GET /items/:id`
  - `POST /items`
  - `PUT /items/:id`
  - `DELETE /items/:id`
- Input validation on all write endpoints (zod), returning `422`/`400` with a consistent error shape on failure
- Passwords hashed with bcrypt (or argon2); never stored or logged in plaintext
- Consistent JSON response envelope for success and error across all endpoints
- `.env.example` documenting all required environment variables; app fails fast on startup if a required var is missing

**Should have**

- A seed script to create at least one test user for local login
- Basic structured logging (request method/path/status/duration) with no secrets in logs

**Could have**

- Simple rate limiting on `POST /auth/login`
- Drizzle migration scripts checked into the repo for reproducible schema setup

**Won't have (this iteration)**

- Frontend views

## Non-Functional Requirements

- **Security:** parameterized queries via Drizzle (no raw string SQL concatenation), hashed passwords, JWT secret from env only, no secrets committed to the repo
- **Portability:** DB layer isolated so swapping the Drizzle SQLite driver for a Postgres driver requires no changes to services/controllers, only the connection/schema config
- **Consistency:** layered architecture (controller → service → repository) enforced across all features, matching the project's `backend-best-practices` conventions
- **Testability:** services are unit-testable without spinning up the HTTP layer; repository layer is swappable/mockable

## Technical Considerations & Dependencies

- Runtime + package manager: **Bun** (changed from the original Node.js + pnpm choice — see `.developments/history/2026-07-10-19-05_migrate-pnpm-to-bun.md`)
- Framework: Hono, served natively via Bun's `fetch` export (no `@hono/node-server`)
- DB: SQLite (dev), via Drizzle ORM using Bun's built-in `bun:sqlite` driver; schema designed to be Postgres-compatible. `better-sqlite3` is kept only as a dev dependency for the `drizzle-kit` CLI.
- Auth: `hono/jwt` for signing/verifying, bcrypt for password hashing
- Validation & API docs: zod schemas via `@hono/zod-openapi`, also generating the OpenAPI 3.0 spec served at `/doc` (Swagger UI at `/docs`)
- Folder structure: by feature (`modules/<feature>/`), plus `middlewares/`, `lib/`, `db/`, `config/`

## Assumptions, Risks & Open Questions

**Assumptions**

- SQLite is acceptable for local/dev use now; Postgres migration will happen later but is not required in this iteration
- A single hardcoded/seeded user is sufficient for demonstrating login (no signup flow needed)

**Risks**

- If DB access isn't strictly isolated behind the repository layer, the future Postgres switch could require touching business logic
- JWT secret management in `.env` is dev-only; production secret handling is out of scope here and needs revisiting before real deployment

**Open questions**

- Should the JWT have a refresh mechanism eventually, or is a longer-lived single access token acceptable for this template's intended use?
- Does `dashboard/summary` need any stats beyond item count (e.g., items created today, per-user breakdown)?

## Timeline / Milestones

- **MVP:** project scaffold, DB schema + migrations, auth (login + JWT middleware), `items` CRUD, dashboard summary endpoint
- **v2 (later, optional):** seed script, rate limiting on login, Postgres migration guide
