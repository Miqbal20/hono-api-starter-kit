import type { Context } from "hono";
import { ItemService } from "../services/item.service.js";
import { successResponse } from "../utils/response.js";
import { getValidated } from "../utils/validate.js";
import type { CreateItemSchema, ListItemsQuerySchema, UpdateItemSchema } from "../schemas/item.schema.js";
import type { IdParamSchema } from "../schemas/common.schema.js";

export const ItemController = {
  list(c: Context) {
    const { page, pageSize } = getValidated<ListItemsQuerySchema>(c, "query");
    const result = ItemService.list(page, pageSize);
    return c.json(successResponse(result.data, { pagination: result.pagination }));
  },

  getById(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const item = ItemService.getById(id);
    return c.json(successResponse(item));
  },

  create(c: Context) {
    const input = getValidated<CreateItemSchema>(c, "json");
    const user = c.get("user");
    const item = ItemService.create(input, user.id);
    return c.json(successResponse(item), 201);
  },

  update(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    const input = getValidated<UpdateItemSchema>(c, "json");
    const item = ItemService.update(id, input);
    return c.json(successResponse(item));
  },

  remove(c: Context) {
    const { id } = getValidated<IdParamSchema>(c, "param");
    ItemService.remove(id);
    return c.body(null, 204);
  },
};
