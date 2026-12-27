import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { DashboardService } from "../../../../src/modules/dashboard/dashboard.service.js";
import { ItemRepository } from "../../../../src/modules/items/item.repository.js";
import { UserRepository } from "../../../../src/modules/users/user.repository.js";

afterEach(() => {
  mock.restore();
});

describe("DashboardService.getSummary", () => {
  it("combines the item count and user count", async () => {
    spyOn(ItemRepository, "count").mockResolvedValue(4);
    spyOn(UserRepository, "count").mockResolvedValue(2);

    await expect(DashboardService.getSummary()).resolves.toEqual({ totalItems: 4, totalUsers: 2 });
  });
});
