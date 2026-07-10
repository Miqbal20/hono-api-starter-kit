import { z } from "@hono/zod-openapi";

export const errorResponseSchema = z
  .object({
    success: z.literal(false),
    error: z.object({
      code: z.string().openapi({ example: "NOT_FOUND" }),
      message: z.string().openapi({ example: "Resource not found" }),
      details: z.unknown().optional(),
    }),
  })
  .openapi("ErrorResponse");

export function successResponseSchema<T extends z.ZodTypeAny>(dataSchema: T, refId: string) {
  return z
    .object({
      success: z.literal(true),
      data: dataSchema,
    })
    .openapi(refId);
}

export function paginatedResponseSchema<T extends z.ZodTypeAny>(itemSchema: T, refId: string) {
  return z
    .object({
      success: z.literal(true),
      data: z.array(itemSchema),
      meta: z.object({
        pagination: z.object({
          page: z.number(),
          pageSize: z.number(),
          total: z.number(),
        }),
      }),
    })
    .openapi(refId);
}
