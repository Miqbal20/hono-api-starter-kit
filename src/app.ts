import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { cors } from "hono/cors";
import { env } from "./config/env.js";
import { requestLogger } from "./middlewares/logger.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { indexRoute } from "./routes/index.route.js";
import { authRoute } from "./routes/auth.route.js";
import { dashboardRoute } from "./routes/dashboard.route.js";
import { itemRoute } from "./routes/item.route.js";
import { roleRoute } from "./routes/role.route.js";
import { permissionRoute } from "./routes/permission.route.js";

export const app = new OpenAPIHono();

app.use("*", cors({ origin: env.CORS_ORIGIN, allowHeaders: ["Content-Type", "Authorization"] }));
app.use("*", requestLogger);
app.onError(errorHandler);

app.route("/", indexRoute);
app.route("/auth", authRoute);
app.route("/dashboard", dashboardRoute);
app.route("/items", itemRoute);
app.route("/roles", roleRoute);
app.route("/permissions", permissionRoute);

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
