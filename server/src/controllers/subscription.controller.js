
import { asyncHandler } from "../utils/async-handler.js";
import { successResponse } from "../utils/api-response.js";

import { subscriptionService } from "../services/subscription.service.js";
import { PLAN_DETAILS } from "../config/plan-limits.js";

export const subscriptionController = {
  getCurrent: asyncHandler(async (req, res) => {
    const subscription =
      await subscriptionService.getCurrentSubscription(
        req.auth.userId
      );

    return successResponse(
      res,
      200,
      "Subscription fetched successfully",
      subscription
    );
  }),

  getPlans: asyncHandler(async (req, res) => {
    return successResponse(
      res,
      200,
      "Available plans fetched successfully",
      {
        plans: PLAN_DETAILS
      }
    );
  })
};
