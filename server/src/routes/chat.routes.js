import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { requireFeature } from "../services/usage.service.js";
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

router.use(authenticate);

router.post(
  "/study",
  requireFeature("STUDY_AI"),
  validate(chatSchema),
  asyncHandler(askStudyAI)
);

router.post(
  "/assets/:assetId",
  requireFeature("PDF_AI"),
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