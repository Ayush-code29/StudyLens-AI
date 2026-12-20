
import { subscriptionService } from "./subscription.service.js";
import { usageRepository } from "../repositories/usage.repository.js";

import { PLAN_LIMITS } from "../config/plan-limits.js";
import { ApiError } from "../utils/api-error.js";

const FEATURES = [
  "STUDY_AI",
  "YOUTUBE_LECTURE",
  "PDF_AI"
];

function getPeriodStart(period) {
  const now = new Date();

  if (period === "DAY") {
    return new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    ));
  }

  return new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    1
  ));
}

function getFeatureConfig(plan, feature) {
  return PLAN_LIMITS[plan]?.[feature];
}

export const usageService = {
  async consumeFeature(userId, feature) {
    if (!FEATURES.includes(feature)) {
      throw new ApiError(400, "Invalid feature");
    }

    const subscription =
      await subscriptionService.getCurrentSubscription(userId);

    const config = getFeatureConfig(
      subscription.effectivePlan,
      feature
    );

    if (!config?.enabled) {
      throw new ApiError(
        403,
        "This feature requires a Pro subscription",
        {
          feature,
          requiredPlan: "PRO"
        }
      );
    }

    const periodStart = getPeriodStart(config.period);

    const updated = await usageRepository.increment(
      userId,
      feature,
      periodStart,
      config.limit
    );

    if (!updated) {
      throw new ApiError(
        429,
        "You have reached your usage limit",
        {
          feature,
          limit: config.limit,
          period: config.period,
          upgradeRequired: true
        }
      );
    }

    return {
      feature,
      used: updated.count,
      limit: config.limit,
      remaining:
        config.limit === null
          ? null
          : Math.max(0, config.limit - updated.count),
      period: config.period,
      plan: subscription.effectivePlan
    };
  },

  async getUsageOverview(userId) {
    const subscription =
      await subscriptionService.getCurrentSubscription(userId);

    const plan = subscription.effectivePlan;

    const usage = {};

    for (const feature of FEATURES) {
      const config = getFeatureConfig(plan, feature);

      const periodStart = getPeriodStart(config.period);

      const record = await usageRepository.find(
        userId,
        feature,
        periodStart
      );

      const used = record?.count ?? 0;

      usage[feature] = {
        enabled: config.enabled,
        used,
        limit: config.limit,
        remaining:
          config.limit === null
            ? null
            : Math.max(0, config.limit - used),
        period: config.period
      };
    }

    return {
      plan,
      subscription,
      usage
    };
  }
};
