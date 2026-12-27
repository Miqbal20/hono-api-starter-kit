import { z } from "@hono/zod-openapi";

export const idParamSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive()
    .openapi({
      param: { name: "id", in: "path" },
      example: 1,
    }),
});

export type IdParamSchema = z.infer<typeof idParamSchema>;
