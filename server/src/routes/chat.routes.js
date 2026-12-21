import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireFeature } from "../middlewares/entitlement.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";

import {
  askStudyAI,
  askAboutAsset,
  listConversations,
  getConversation,
  deleteConversation,
} from "../controllers/chat.controller.js";

import { chatSchema } from "../validators/chat.validator.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/study",
  validate(chatSchema),
  requireFeature("STUDY_AI"),
  asyncHandler(askStudyAI)
);

// Asset chat entitlement is checked based on the asset's type
// in the service layer, rather than assuming every asset is a PDF.
router.post(
  "/assets/:assetId",
  validate(chatSchema),
  asyncHandler(askAboutAsset)
);

router.get("/conversations", asyncHandler(listConversations));

router.get(
  "/conversations/:conversationId",
  asyncHandler(getConversation)
);

router.delete(
  "/conversations/:conversationId",
  asyncHandler(deleteConversation)
);

export default router;