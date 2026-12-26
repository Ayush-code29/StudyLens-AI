
import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),

  FRONTEND_URL: z.string().url(),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().url(),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  OTP_HMAC_SECRET: z.string().min(32),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  PENDING_REGISTRATION_TTL_SECONDS: z.coerce.number().int().min(300).max(1800).default(600),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.string().default("false").transform(v => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  // Development only: "true" unlocks Pro features (PDF AI) for testing
  DEV_UNLOCK_PRO: z.string().default("false").transform(v => v === "true"),

  // AI service
  AI_SERVICE_URL: z.string().url().optional(),
  AI_SERVICE_API_KEY: z.string().optional(),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Razorpay
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional()
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment configuration:",
    parsed.error.flatten().fieldErrors
  );

  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production"
};

export function assertSmtpConfigured() {
  const missing = [
    "SMTP_HOST",
    "SMTP_USER",
    "SMTP_PASS",
    "SMTP_FROM"
  ].filter(key => !env[key]);

  if (missing.length) {
    throw new Error(
      `Missing SMTP configuration: ${missing.join(", ")}`
    );
  }
}

export function assertCloudinaryConfigured() {
  const missing = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET"
  ].filter(key => !env[key]);

  if (missing.length) {
    throw new Error(
      `Missing Cloudinary configuration: ${missing.join(", ")}`
    );
  }
}

export function assertRazorpayConfigured() {
  const missing = [
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET"
  ].filter(key => !env[key]);

  if (missing.length) {
    throw new Error(
      `Missing Razorpay configuration: ${missing.join(", ")}`
    );
  }
}

export function assertAiServiceConfigured() {
  const missing = [
    "AI_SERVICE_URL",
    "AI_SERVICE_API_KEY"
  ].filter(key => !env[key]);

  if (missing.length) {
    throw new Error(
      `Missing AI service configuration: ${missing.join(", ")}`
    );
  }
}