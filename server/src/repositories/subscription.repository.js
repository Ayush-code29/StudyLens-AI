
import { prisma } from "../config/db.js";

export const subscriptionRepository = {
  findByUserId(userId) {
    return prisma.subscription.findUnique({
      where: { userId }
    });
  },

  createFreeSubscription(userId) {
    return prisma.subscription.upsert({
      where: { userId },

      update: {},

      create: {
        userId,
        plan: "FREE",
        status: "ACTIVE"
      }
    });
  },

  update(userId, data) {
    return prisma.subscription.update({
      where: { userId },
      data
    });
  }
};
