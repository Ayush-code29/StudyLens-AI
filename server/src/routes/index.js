
import { Router } from "express";

import authRoutes from "./auth.routes.js";
import subscriptionRoutes from "./subscription.routes.js";
import usageRoutes from "./usage.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/subscription", subscriptionRoutes);
router.use("/usage", usageRoutes);

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StudyLens API is healthy"
  });
});

export default router;
