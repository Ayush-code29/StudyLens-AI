import { Router } from "express";
import authRoutes from "./auth.routes.js";
import assetRoutes from "./asset.routes.js";
import chatRoutes from "./chat.routes.js";
import profileRoutes from "./profile.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/assets", assetRoutes);
router.use("/chat", chatRoutes);
router.use("/profile", profileRoutes);

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StudyLens API is running.",
    timestamp: new Date().toISOString(),
  });
});

export default router;