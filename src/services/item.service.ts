import { ItemRepository } from "../repositories/item.repository.js";
import { NotFoundError } from "../utils/errors.js";
import type { CreateItemSchema, UpdateItemSchema } from "../schemas/item.schema.js";

export const ItemService = {
  async list(page: number, pageSize: number) {
    const [data, total] = await Promise.all([ItemRepository.list(page, pageSize), ItemRepository.count()]);
    return { data, pagination: { page, pageSize, total } };
  },

  async getById(id: number) {
    const item = await ItemRepository.findById(id);
    if (!item) throw new NotFoundError(`Item ${id} not found`);
    return item;
  },

  create(input: CreateItemSchema, userId: number) {
    return ItemRepository.create({ ...input, userId });
  },

  async update(id: number, input: UpdateItemSchema) {
    await ItemService.getById(id);
    return ItemRepository.update(id, input);
  },

  async remove(id: number) {
    await ItemService.getById(id);
    await ItemRepository.delete(id);
  },
};
