import { createRoute } from "@hono/zod-openapi";
import { createOpenAPIApp, protectedRoute, BEARER_AUTH } from "../lib/create-app.js";
import { ItemController } from "../controllers/item.controller.js";
import { createItemSchema, itemSchema, listItemsQuerySchema, updateItemSchema } from "../schemas/item.schema.js";
import { idParamSchema } from "../schemas/common.schema.js";
import { errorResponseSchema, paginatedResponseSchema, successResponseSchema } from "../schemas/response.schema.js";
import { PERMISSIONS } from "../constants/permissions.js";
import { requireAuth } from "../middlewares/auth.js";

export const itemRoute = createOpenAPIApp();

itemRoute.use("*", requireAuth);

const unauthorizedResponse = {
  description: "Missing or invalid token",
  content: { "application/json": { schema: errorResponseSchema } },
};

const forbiddenResponse = {
  description: "Missing required permission",
  content: { "application/json": { schema: errorResponseSchema } },
};

const notFoundResponse = {
  description: "Item not found",
  content: { "application/json": { schema: errorResponseSchema } },
};

const validationErrorResponse = {
  description: "Validation failed",
  content: { "application/json": { schema: errorResponseSchema } },
};

protectedRoute(
  itemRoute,
  PERMISSIONS.ITEMS_READ,
  createRoute({
    method: "get",
    path: "/",
    tags: ["Items"],
    summary: "List items",
    security: BEARER_AUTH,
    request: { query: listItemsQuerySchema },
    responses: {
      200: {
        description: "Paginated list of items",
        content: { "application/json": { schema: paginatedResponseSchema(itemSchema, "ItemListResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
    },
  }),
  ItemController.list,
);

protectedRoute(
  itemRoute,
  PERMISSIONS.ITEMS_READ,
  createRoute({
    method: "get",
    path: "/{id}",
    tags: ["Items"],
    summary: "Get an item by id",
    security: BEARER_AUTH,
    request: { params: idParamSchema },
    responses: {
      200: {
        description: "The item",
        content: { "application/json": { schema: successResponseSchema(itemSchema, "ItemResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  ItemController.getById,
);

protectedRoute(
  itemRoute,
  PERMISSIONS.ITEMS_CREATE,
  createRoute({
    method: "post",
    path: "/",
    tags: ["Items"],
    summary: "Create an item",
    security: BEARER_AUTH,
    request: {
      body: { content: { "application/json": { schema: createItemSchema } } },
    },
    responses: {
      201: {
        description: "The created item",
        content: { "application/json": { schema: successResponseSchema(itemSchema, "CreateItemResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      422: validationErrorResponse,
    },
  }),
  ItemController.create,
);

protectedRoute(
  itemRoute,
  PERMISSIONS.ITEMS_UPDATE,
  createRoute({
    method: "put",
    path: "/{id}",
    tags: ["Items"],
    summary: "Update an item",
    security: BEARER_AUTH,
    request: {
      params: idParamSchema,
      body: { content: { "application/json": { schema: updateItemSchema } } },
    },
    responses: {
      200: {
        description: "The updated item",
        content: { "application/json": { schema: successResponseSchema(itemSchema, "UpdateItemResponse") } },
      },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
      422: validationErrorResponse,
    },
  }),
  ItemController.update,
);

protectedRoute(
  itemRoute,
  PERMISSIONS.ITEMS_DELETE,
  createRoute({
    method: "delete",
    path: "/{id}",
    tags: ["Items"],
    summary: "Delete an item",
    security: BEARER_AUTH,
    request: { params: idParamSchema },
    responses: {
      204: { description: "Item deleted" },
      401: unauthorizedResponse,
      403: forbiddenResponse,
      404: notFoundResponse,
    },
  }),
  ItemController.remove,
);
