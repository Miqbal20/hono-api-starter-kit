import type { Context } from "hono";
import { ItemService } from "../services/item.service.js";
import { successResponse } from "../utils/response.js";
import { getValidated } from "../utils/validate.js";
import type { CreateItemSchema, ListItemsQuerySchema, UpdateItemSchema } from "../schemas/item.schema.js";
import type { IdParamSchema } from "../schemas/common.schema.js";

export const ItemController = {
  async list(c: Context) {
    const { page, pageSize } = getValidated<ListItemsQuerySchema>(c, "query");
    const result = await ItemService.list(page, pageSize);
    return c.json(successResponse(result.data, { pagination: result.pagination }));
  },

  async getById(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const item = await ItemService.getById(id);
    return c.json(successResponse(item));
  },

  async create(c: Context) {
    const input = getValidated<CreateItemSchema>(c, "json");
    const user = c.get("user");
    const item = await ItemService.create(input, user.id);
    return c.json(successResponse(item), 201);
  },

  async update(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const input = getValidated<UpdateItemSchema>(c, "json");
    const item = await ItemService.update(id, input);
    return c.json(successResponse(item));
  },

  async remove(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    await ItemService.remove(id);
    return c.body(null, 204);
  },
};
