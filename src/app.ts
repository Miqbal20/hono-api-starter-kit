import { swaggerUI } from "@hono/swagger-ui";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { env } from "./config/env.js";
import { errorResponse } from "./lib/response.js";
import { createRouter } from "./lib/router.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { requestLogger } from "./middlewares/request-logger.js";
import { auditRoutes } from "./modules/audit/audit.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { dashboardRoutes } from "./modules/dashboard/dashboard.routes.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { itemRoutes } from "./modules/items/item.routes.js";
import { permissionRoutes } from "./modules/permissions/permission.routes.js";
import { roleRoutes } from "./modules/roles/role.routes.js";
import { userRoutes } from "./modules/users/user.routes.js";

const MAX_BODY_BYTES = 1024 * 1024;

export const app = createRouter();

app.use("*", requestId());
app.use("*", requestLogger);
app.use("*", secureHeaders());
app.use(
  "*",
  cors({ origin: env.CORS_ORIGIN, allowHeaders: ["Content-Type", "Authorization"], exposeHeaders: ["X-Request-Id"] }),
);
app.use(
  "*",
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json(errorResponse("PAYLOAD_TOO_LARGE", "Request body is too large"), 413),
  }),
);
app.onError(errorHandler);
app.notFound(notFoundHandler);

app.route("/", healthRoutes);
app.route("/auth", authRoutes);
app.route("/dashboard", dashboardRoutes);
app.route("/users", userRoutes);
app.route("/audit-logs", auditRoutes);
app.route("/items", itemRoutes);
app.route("/roles", roleRoutes);
app.route("/permissions", permissionRoutes);

app.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    title: "Hono CRUD Boilerplate API",
    version: "1.0.0",
    description: "Reference CRUD backend with JWT auth, built on Hono.",
  },
});

app.get("/docs", swaggerUI({ url: "/doc" }));
