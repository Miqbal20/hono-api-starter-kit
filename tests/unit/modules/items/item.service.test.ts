import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import type { Item } from "../../../../src/db/types.js";
import { NotFoundError } from "../../../../src/lib/errors.js";
import { ItemRepository } from "../../../../src/modules/items/item.repository.js";
import { ItemService } from "../../../../src/modules/items/item.service.js";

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
  it("combines paginated data with a total count", async () => {
    spyOn(ItemRepository, "list").mockResolvedValue([sampleItem]);
    spyOn(ItemRepository, "count").mockResolvedValue(1);

    const result = await ItemService.list(1, 20);

    expect(result.data).toEqual([sampleItem]);
    expect(result.pagination).toEqual({ page: 1, pageSize: 20, total: 1 });
  });
});

describe("ItemService.getById", () => {
  it("throws NotFoundError when the item does not exist", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(undefined);

    await expect(ItemService.getById(99)).rejects.toThrow(NotFoundError);
  });

  it("returns the item when it exists", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(sampleItem);

    await expect(ItemService.getById(1)).resolves.toEqual(sampleItem);
  });
});

describe("ItemService.create", () => {
  it("attaches the owning user id to the input before creating", async () => {
    const createSpy = spyOn(ItemRepository, "create").mockResolvedValue(sampleItem);

    await ItemService.create({ name: "Item" }, 1);

    expect(createSpy).toHaveBeenCalledWith({ name: "Item", userId: 1 });
  });
});

describe("ItemService.update", () => {
  it("throws NotFoundError when the item does not exist", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(undefined);

    await expect(ItemService.update(99, { name: "New name" })).rejects.toThrow(NotFoundError);
  });

  it("updates the item when it exists", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(sampleItem);
    const updateSpy = spyOn(ItemRepository, "update").mockResolvedValue({ ...sampleItem, name: "New name" });

    const result = await ItemService.update(1, { name: "New name" });

    expect(updateSpy).toHaveBeenCalledWith(1, { name: "New name" });
    expect(result?.name).toBe("New name");
  });
});

describe("ItemService.remove", () => {
  it("throws NotFoundError when the item does not exist", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(undefined);

    await expect(ItemService.remove(99)).rejects.toThrow(NotFoundError);
  });

  it("deletes the item when it exists", async () => {
    spyOn(ItemRepository, "findById").mockResolvedValue(sampleItem);
    const deleteSpy = spyOn(ItemRepository, "delete").mockResolvedValue(true);

    await ItemService.remove(1);

    expect(deleteSpy).toHaveBeenCalledWith(1);
  });
});
