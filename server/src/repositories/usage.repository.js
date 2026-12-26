
import { prisma } from "../config/db.js";

export const usageRepository = {
  find(userId, feature, periodStart) {
    return prisma.usageCounter.findUnique({
      where: {
        userId_feature_periodStart: {
          userId,
          feature,
          periodStart
        }
      }
    });
  },
    decrement(userId, feature, periodStart) {
    return prisma.usageCounter.updateMany({
      where: { userId, feature, periodStart, count: { gt: 0 } },
      data: { count: { decrement: 1 } }
    });
  },

  async increment(userId, feature, periodStart, limit) {
    return prisma.$transaction(async tx => {
      await tx.usageCounter.upsert({
        where: {
          userId_feature_periodStart: {
            userId,
            feature,
            periodStart
          }
        },

        create: {
          userId,
          feature,
          periodStart,
          count: 0
        },

        update: {}
      });

      if (limit === null) {
        return tx.usageCounter.update({
          where: {
            userId_feature_periodStart: {
              userId,
              feature,
              periodStart
            }
          },

          data: {
            count: {
              increment: 1
            }
          }
        });
      }

      const updated = await tx.usageCounter.updateMany({
        where: {
          userId,
          feature,
          periodStart,
          count: {
            lt: limit
          }
        },

        data: {
          count: {
            increment: 1
          }
        }
      });

      if (updated.count === 0) {
        return null;
      }

      return tx.usageCounter.findUnique({
        where: {
          userId_feature_periodStart: {
            userId,
            feature,
            periodStart
          }
        }
      });
    });
  }
};
