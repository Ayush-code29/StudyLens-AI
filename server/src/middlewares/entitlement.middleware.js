
import { asyncHandler } from "../utils/async-handler.js";
import { usageService } from "../services/usage.service.js";

export function requireFeature(feature) {
  return asyncHandler(async (req, res, next) => {
    const usage = await usageService.consumeFeature(
      req.auth.userId,
      feature
    );

    req.featureUsage = usage;

    next();
  });
}
