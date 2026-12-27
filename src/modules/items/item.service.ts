import { NotFoundError } from "../../lib/errors.js";
import { ItemRepository } from "./item.repository.js";
import type { CreateItemSchema, UpdateItemSchema } from "./item.schema.js";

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
    const item = await ItemRepository.update(id, input);
    if (!item) throw new NotFoundError(`Item ${id} not found`);
    return item;
  },

  async remove(id: number) {
    await ItemService.getById(id);
    await ItemRepository.delete(id);
  },
};
