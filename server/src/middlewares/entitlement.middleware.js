
import { asyncHandler } from "../utils/async-handler.js";
import { usageService } from "../services/usage.service.js";

export function requireFeature(feature) {
  return asyncHandler(async (req, res, next) => {
    const usage = await usageService.consumeFeature(
      req.auth.userId,
      feature
    );

    req.featureUsage = usage;

    // A request that fails must not use up the user's quota.
    res.once("finish", () => {
      if (res.statusCode >= 400) {
        usageService.refund(usage).catch(console.error);
      }
    });

    next();
  });
}