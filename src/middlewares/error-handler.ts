import type { ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import { errorResponse } from "../lib/response.js";
import type { AppEnv } from "../lib/router.js";

/** The only place errors are turned into HTTP responses. */
export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return c.json(errorResponse(err.code, err.message, err.details), err.statusCode as ContentfulStatusCode);
  }

  // Thrown by Hono itself, e.g. a malformed JSON body.
  if (err instanceof HTTPException) {
    return c.json(errorResponse("BAD_REQUEST", err.message), err.status);
  }

  logger.error({ err, requestId: c.var.requestId, method: c.req.method, path: c.req.path }, "Unhandled error");
  return c.json(errorResponse("INTERNAL_ERROR", "Something went wrong"), 500);
};

export const notFoundHandler: NotFoundHandler<AppEnv> = (c) =>
  c.json(errorResponse("NOT_FOUND", "Resource not found"), 404);
