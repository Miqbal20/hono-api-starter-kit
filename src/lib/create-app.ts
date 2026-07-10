import { OpenAPIHono, z } from "@hono/zod-openapi";
import { ValidationError } from "../utils/errors.js";

export function createOpenAPIApp() {
  return new OpenAPIHono({
    defaultHook: (result) => {
      if (!result.success) {
        throw new ValidationError("Validation failed", z.flattenError(result.error).fieldErrors);
      }
    },
  });
}

export const BEARER_AUTH = [{ Bearer: [] }];
