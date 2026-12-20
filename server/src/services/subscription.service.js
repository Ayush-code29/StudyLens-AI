
import { subscriptionRepository } from "../repositories/subscription.repository.js";
import { PLAN_DETAILS } from "../config/plan-limits.js";

export const subscriptionService = {
  async getCurrentSubscription(userId) {
    let subscription =
      await subscriptionRepository.findByUserId(userId);

    if (!subscription) {
      subscription =
        await subscriptionRepository.createFreeSubscription(userId);
    }

    const now = new Date();

    const periodExpired =
      subscription.currentPeriodEnd &&
      subscription.currentPeriodEnd <= now;

    const inactive =
      subscription.status === "EXPIRED" ||
      subscription.status === "PENDING" ||
      (
        subscription.status === "CANCELLED" &&
        (
          !subscription.currentPeriodEnd ||
          periodExpired
        )
      );

    if (
      subscription.plan !== "FREE" &&
      (periodExpired || inactive)
    ) {
      subscription = await subscriptionRepository.update(
        userId,
        {
          plan: "FREE",
          status: "EXPIRED"
        }
      );
    }

    const isPro =
      subscription.plan === "PRO_LIFETIME" ||
      (
        subscription.plan === "PRO_MONTHLY" &&
        (
          subscription.status === "ACTIVE" ||
          (
            subscription.status === "CANCELLED" &&
            subscription.currentPeriodEnd &&
            subscription.currentPeriodEnd > now
          )
        )
      );

    const effectivePlan = isPro ? "PRO" : "FREE";

    return {
      id: subscription.id,
      plan: subscription.plan,
      effectivePlan,
      status: subscription.status,
      isPro,
      startedAt: subscription.startedAt,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelledAt: subscription.cancelledAt,
      details: PLAN_DETAILS[subscription.plan]
    };
  },

  async hasProAccess(userId) {
    const subscription =
      await this.getCurrentSubscription(userId);

    return subscription.isPro;
  }
};
