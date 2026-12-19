import { Router } from "express";
import authRoutes from "./auth.routes.js";

const router = Router();

router.use("/auth", authRoutes);

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StudyLens API is healthy"
  });
});

export default router;