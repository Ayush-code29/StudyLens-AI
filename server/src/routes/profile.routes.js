import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { asyncHandler } from "../utils/async-handler.js";

import {
  getProfile,
  updateProfile,
} from "../controllers/profile.controller.js";

import { updateProfileSchema } from "../validators/profile.validator.js";

const router = Router();

router.use(requireAuth);

router.get("/", asyncHandler(getProfile));

router.patch(
  "/",
  validate(updateProfileSchema),
  asyncHandler(updateProfile)
);

export default router;