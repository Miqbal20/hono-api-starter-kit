import { z } from "@hono/zod-openapi";

export const BEARER_AUTH = [{ Bearer: [] }];

export const errorSchema = z
  .object({
    success: z.literal(false),
    error: z.object({
      code: z.string().openapi({ example: "NOT_FOUND" }),
      message: z.string().openapi({ example: "Resource not found" }),
      details: z.unknown().optional(),
    }),
  })
  .openapi("ErrorResponse");

export function successSchema<T extends z.ZodType>(data: T, refId: string) {
  return z.object({ success: z.literal(true), data }).openapi(refId);
}

export function paginatedSchema<T extends z.ZodType>(item: T, refId: string) {
  return z
    .object({
      success: z.literal(true),
      data: z.array(item),
      meta: z.object({
        pagination: z.object({ page: z.number(), pageSize: z.number(), total: z.number() }),
      }),
    })
    .openapi(refId);
}

export function jsonContent<T extends z.ZodType>(schema: T, description: string) {
  return { description, content: { "application/json": { schema } } };
}

export function jsonBody<T extends z.ZodType>(schema: T) {
  return { required: true, content: { "application/json": { schema } } };
}

export function errorContent(description: string) {
  return jsonContent(errorSchema, description);
}

export const unauthorizedResponse = errorContent("Missing or invalid token");
export const forbiddenResponse = errorContent("Missing required permission");
export const validationErrorResponse = errorContent("Validation failed");
