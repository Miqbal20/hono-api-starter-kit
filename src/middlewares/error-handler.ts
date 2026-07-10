import type { ErrorHandler } from "hono";
import { AppError } from "../utils/errors.js";
import { errorResponse } from "../utils/response.js";

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppError) {
    return c.json(errorResponse(err.code, err.message, err.details), err.statusCode as 400);
  }

  console.error(err);
  return c.json(errorResponse("INTERNAL_ERROR", "Something went wrong"), 500);
};
