import { ItemRepository } from "../repositories/item.repository.js";
import { UserRepository } from "../repositories/user.repository.js";

export const DashboardService = {
  async getSummary() {
    const [totalItems, totalUsers] = await Promise.all([ItemRepository.count(), UserRepository.count()]);
    return { totalItems, totalUsers };
  },
};
