import { Router } from "express";

import * as controller from "../controllers/auth.controller.js";

import { validate } from "../middlewares/validate.middleware.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rate-limit.middleware.js";

import * as validator from "../validators/auth.validator.js";

const router = Router();

router.post(
  "/register",
  rateLimit("register"),
  validate(validator.registerSchema),
  controller.register
);

router.post(
  "/verify-email",
  rateLimit("verifyOtp"),
  validate(validator.verifyOtpSchema),
  controller.verifySignupOtp
);

router.post(
  "/resend-otp",
  rateLimit("resendOtp"),
  validate(validator.resendOtpSchema),
  controller.resendSignupOtp
);

router.post(
  "/login",
  rateLimit("login"),
  validate(validator.loginSchema),
  controller.login
);

router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);

router.post(
  "/logout-all",
  requireAuth,
  controller.logoutAll
);

router.post(
  "/forgot-password",
  rateLimit("forgotPassword"),
  validate(validator.forgotPasswordSchema),
  controller.forgotPassword
);

router.post(
  "/reset-password",
  rateLimit("resetPassword"),
  validate(validator.resetPasswordSchema),
  controller.resetPassword
);

router.patch(
  "/change-password",
  requireAuth,
  validate(validator.changePasswordSchema),
  controller.changePassword
);

router.get("/me", requireAuth, controller.getMe);

router.patch(
  "/me",
  requireAuth,
  validate(validator.updateProfileSchema),
  controller.updateProfile
);

export default router;