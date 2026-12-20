
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { subscriptionController } from "../controllers/subscription.controller.js";

const router = Router();

router.get(
  "/plans",
  subscriptionController.getPlans
);

router.get(
  "/me",
  requireAuth,
  subscriptionController.getCurrent
);

export default router;
