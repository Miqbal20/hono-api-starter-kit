import { z } from "@hono/zod-openapi";

export const createItemSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(255).openapi({ example: "First item" }),
    description: z.string().max(2000).optional().openapi({ example: "An example item" }),
  })
  .openapi("CreateItemRequest");

export const updateItemSchema = createItemSchema.partial().openapi("UpdateItemRequest");

export const listItemsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).openapi({ example: 1 }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).openapi({ example: 20 }),
});

export const itemSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    description: z.string().nullable(),
    userId: z.number(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .openapi("Item");

export type CreateItemSchema = z.infer<typeof createItemSchema>;
export type UpdateItemSchema = z.infer<typeof updateItemSchema>;
export type ListItemsQuerySchema = z.infer<typeof listItemsQuerySchema>;
