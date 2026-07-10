import { ItemRepository } from "../repositories/item.repository.js";
import { UserRepository } from "../repositories/user.repository.js";

export const DashboardService = {
  getSummary() {
    return {
      totalItems: ItemRepository.count(),
      totalUsers: UserRepository.count(),
    };
  },
};
