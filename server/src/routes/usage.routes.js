
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { usageController } from "../controllers/usage.controller.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  usageController.getOverview
);

export default router;
