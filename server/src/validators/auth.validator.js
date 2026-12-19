import { z } from "zod";

const username = z
  .string()
  .trim()
  .min(3, "Username must contain at least 3 characters")
  .max(24, "Username cannot exceed 24 characters")
  .regex(
    /^[a-zA-Z][a-zA-Z0-9_]*$/,
    "Username must start with a letter and contain only letters, numbers or underscores"
  )
  .transform(value => value.toLowerCase());

const email = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .max(254)
  .transform(value => value.toLowerCase());

const password = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password cannot exceed 72 characters")
  .refine(value => /[a-z]/.test(value), "Add a lowercase letter")
  .refine(value => /[A-Z]/.test(value), "Add an uppercase letter")
  .refine(value => /\d/.test(value), "Add a number")
  .refine(value => /[^A-Za-z0-9]/.test(value), "Add a special character")
  .refine(
    value => Buffer.byteLength(value, "utf8") <= 72,
    "Password is too long for bcrypt"
  );

export const registerSchema = z.object({
  username,
  email,
  password
}).strict();

export const verifyOtpSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits")
}).strict();

export const resendOtpSchema = z.object({
  email
}).strict();

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72)
}).strict();

export const forgotPasswordSchema = z.object({
  email
}).strict();

export const resetPasswordSchema = z.object({
  email,
  otp: z.string().regex(/^\d{6}$/),
  newPassword: password
}).strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: password
}).strict();

export const updateProfileSchema = z.object({
  username
}).strict();