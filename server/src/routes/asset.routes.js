import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireFeature } from "../middlewares/entitlement.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";

import { pdfUpload } from "../config/multer.js";

import {
  createYoutubeAsset,
  uploadPdf,
  listAssets,
  getAsset,
  deleteAsset,
} from "../controllers/asset.controller.js";

import {
  youtubeSchema,
  assetQuerySchema,
} from "../validators/asset.validator.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/youtube",
  validate(youtubeSchema),
  requireFeature("YOUTUBE_LECTURE"),
  asyncHandler(createYoutubeAsset)
);

router.post(
  "/pdf",
  requireFeature("PDF_AI"),
  pdfUpload.single("file"),
  asyncHandler(uploadPdf)
);

router.get(
  "/",
  validate(assetQuerySchema, "query"),
  asyncHandler(listAssets)
);

router.get("/:assetId", asyncHandler(getAsset));

router.delete("/:assetId", asyncHandler(deleteAsset));

export default router;