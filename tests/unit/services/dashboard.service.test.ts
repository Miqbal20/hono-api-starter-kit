import { describe, it, expect, spyOn, afterEach, mock } from "bun:test";
import { DashboardService } from "../../../src/services/dashboard.service.js";
import { ItemRepository } from "../../../src/repositories/item.repository.js";
import { UserRepository } from "../../../src/repositories/user.repository.js";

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
