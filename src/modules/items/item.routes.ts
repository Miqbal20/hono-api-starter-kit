import { createRoute } from "@hono/zod-openapi";
import { idParamSchema } from "../../lib/common.schema.js";
import {
  BEARER_AUTH,
  errorContent,
  forbiddenResponse,
  jsonBody,
  jsonContent,
  paginatedSchema,
  successSchema,
  unauthorizedResponse,
  validationErrorResponse,
} from "../../lib/openapi.js";
import { paginatedResponse, successResponse } from "../../lib/response.js";
import { createRouter } from "../../lib/router.js";
import { protect } from "../../middlewares/auth.js";
import { PERMISSIONS } from "../permissions/permission.constants.js";
import { createItemSchema, itemSchema, listItemsQuerySchema, updateItemSchema } from "./item.schema.js";
import { ItemService } from "./item.service.js";

export const itemRoutes = createRouter();

const notFoundResponse = errorContent("Item not found");

itemRoutes.openapi(
  createRoute({
    method: "get",
    path: "/",
    tags: ["Items"],
    summary: "List items",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.ITEMS_READ),
    request: { query: listItemsQuerySchema },
    responses: {
      200: jsonContent(paginatedSchema(itemSchema, "ItemListResponse"), "Paginated list of items"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    const { page, pageSize } = c.req.valid("query");
    const { data, pagination } = await ItemService.list(page, pageSize);
    return c.json(paginatedResponse(data, pagination), 200);
  },
);

itemRoutes.openapi(
  createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Items"],
    summary: "Get an item by id",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.ITEMS_READ),
    request: { params: idParamSchema },
    responses: {
      200: jsonContent(successSchema(itemSchema, "ItemResponse"), "The item"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await ItemService.getById(c.req.valid("param").id)), 200),
);

itemRoutes.openapi(
  createRoute({
    method: "post",
    path: "/",
    tags: ["Items"],
    summary: "Create an item",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.ITEMS_CREATE),
    request: { body: jsonBody(createItemSchema) },
    responses: {
      201: jsonContent(successSchema(itemSchema, "CreateItemResponse"), "The created item"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await ItemService.create(c.req.valid("json"), c.var.user.id)), 201),
);

itemRoutes.openapi(
  createRoute({
    method: "put",
    path: "/{id}",
    tags: ["Items"],
    summary: "Update an item",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.ITEMS_UPDATE),
    request: { params: idParamSchema, body: jsonBody(updateItemSchema) },
    responses: {
      200: jsonContent(successSchema(itemSchema, "UpdateItemResponse"), "The updated item"),
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => c.json(successResponse(await ItemService.update(c.req.valid("param").id, c.req.valid("json"))), 200),
);

itemRoutes.openapi(
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Items"],
    summary: "Delete an item",
    security: BEARER_AUTH,
    middleware: protect(PERMISSIONS.ITEMS_DELETE),
    request: { params: idParamSchema },
    responses: {
      204: { description: "Item deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  async (c) => {
    await ItemService.remove(c.req.valid("param").id);
    return c.body(null, 204);
  },
);
