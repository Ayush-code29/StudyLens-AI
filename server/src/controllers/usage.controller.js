
import { asyncHandler } from "../utils/async-handler.js";
import { successResponse } from "../utils/api-response.js";

import { usageService } from "../services/usage.service.js";

export const usageController = {
  getOverview: asyncHandler(async (req, res) => {
    const overview = await usageService.getUsageOverview(
      req.auth.userId
    );

    return successResponse(
      res,
      200,
      "Usage information fetched successfully",
      overview
    );
  })
};
