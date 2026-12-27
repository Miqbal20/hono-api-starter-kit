import { ItemRepository } from "../items/item.repository.js";
import { UserRepository } from "../users/user.repository.js";

export const DashboardService = {
  async getSummary() {
    const [totalItems, totalUsers] = await Promise.all([ItemRepository.count(), UserRepository.count()]);
    return { totalItems, totalUsers };
  },
};
