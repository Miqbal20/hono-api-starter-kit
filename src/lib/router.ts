import { OpenAPIHono, z } from "@hono/zod-openapi";
import type { RequestIdVariables } from "hono/request-id";
import { ValidationError } from "./errors.js";

export interface AuthUser {
  id: number;
  email: string;
}

export type AppEnv = {
  Variables: RequestIdVariables & { user: AuthUser };
};

/** Every router is built here so request validation failures look the same everywhere. */
export function createRouter() {
  return new OpenAPIHono<AppEnv>({
    defaultHook: (result) => {
      if (!result.success) {
        throw new ValidationError("Validation failed", z.flattenError(result.error).fieldErrors);
      }
    },
  });
}
