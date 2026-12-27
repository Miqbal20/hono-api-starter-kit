import { z } from "@hono/zod-openapi";

export const healthSchema = z
  .object({
    status: z.string().openapi({ example: "ok" }),
    service: z.string().openapi({ example: "hono-boilerplate-template" }),
  })
  .openapi("Health");
