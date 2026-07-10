import { ItemRepository } from "../repositories/item.repository.js";
import { NotFoundError } from "../utils/errors.js";
import type { CreateItemSchema, UpdateItemSchema } from "../schemas/item.schema.js";

export const ItemService = {
  list(page: number, pageSize: number) {
    const data = ItemRepository.list(page, pageSize);
    const total = ItemRepository.count();
    return { data, pagination: { page, pageSize, total } };
  },

  getById(id: number) {
    const item = ItemRepository.findById(id);
    if (!item) throw new NotFoundError(`Item ${id} not found`);
    return item;
  },

  create(input: CreateItemSchema, userId: number) {
    return ItemRepository.create({ ...input, userId });
  },

  update(id: number, input: UpdateItemSchema) {
    ItemService.getById(id);
    return ItemRepository.update(id, input);
  },

  remove(id: number) {
    ItemService.getById(id);
    ItemRepository.delete(id);
  },
};
