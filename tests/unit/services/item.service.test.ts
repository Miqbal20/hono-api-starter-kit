import { describe, it, expect, spyOn, afterEach, mock } from "bun:test";
import { ItemService } from "../../../src/services/item.service.js";
import { ItemRepository } from "../../../src/repositories/item.repository.js";
import { NotFoundError } from "../../../src/utils/errors.js";
import type { Item } from "../../../src/db/schema.js";

const sampleItem: Item = {
  id: 1,
  name: "Item",
  description: null,
  userId: 1,
  createdAt: "",
  updatedAt: "",
};

afterEach(() => {
  mock.restore();
});

describe("ItemService.list", () => {
  it("combines paginated data with a total count", () => {
    spyOn(ItemRepository, "list").mockReturnValue([sampleItem]);
    spyOn(ItemRepository, "count").mockReturnValue(1);

    const result = ItemService.list(1, 20);

    expect(result.data).toEqual([sampleItem]);
    expect(result.pagination).toEqual({ page: 1, pageSize: 20, total: 1 });
  });
});

describe("ItemService.getById", () => {
  it("throws NotFoundError when the item does not exist", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(undefined);

    expect(() => ItemService.getById(99)).toThrow(NotFoundError);
  });

  it("returns the item when it exists", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(sampleItem);

    expect(ItemService.getById(1)).toEqual(sampleItem);
  });
});

describe("ItemService.create", () => {
  it("attaches the owning user id to the input before creating", () => {
    const createSpy = spyOn(ItemRepository, "create").mockReturnValue(sampleItem);

    ItemService.create({ name: "Item" }, 1);

    expect(createSpy).toHaveBeenCalledWith({ name: "Item", userId: 1 });
  });
});

describe("ItemService.update", () => {
  it("throws NotFoundError when the item does not exist", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(undefined);

    expect(() => ItemService.update(99, { name: "New name" })).toThrow(NotFoundError);
  });

  it("updates the item when it exists", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(sampleItem);
    const updateSpy = spyOn(ItemRepository, "update").mockReturnValue({ ...sampleItem, name: "New name" });

    const result = ItemService.update(1, { name: "New name" });

    expect(updateSpy).toHaveBeenCalledWith(1, { name: "New name" });
    expect(result?.name).toBe("New name");
  });
});

describe("ItemService.remove", () => {
  it("throws NotFoundError when the item does not exist", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(undefined);

    expect(() => ItemService.remove(99)).toThrow(NotFoundError);
  });

  it("deletes the item when it exists", () => {
    spyOn(ItemRepository, "findById").mockReturnValue(sampleItem);
    const deleteSpy = spyOn(ItemRepository, "delete").mockReturnValue(true);

    ItemService.remove(1);

    expect(deleteSpy).toHaveBeenCalledWith(1);
  });
});
