import {
  createHash,
  createHmac,
  randomBytes,
  randomInt
} from "node:crypto";

import { env } from "../config/env.js";

export const generateOtp = () => {
  return String(randomInt(100000, 1000000));
};

export const hashOtp = (otp, purpose, email) => {
  return createHmac("sha256", env.OTP_HMAC_SECRET)
    .update(`${purpose}:${email}:${otp}`)
    .digest("hex");
};

export const hashToken = token => {
  return createHash("sha256")
    .update(token)
    .digest("hex");
};

export const generateRefreshToken = () => {
  return randomBytes(48).toString("base64url");
};

export const emailKey = email => {
  return createHash("sha256")
    .update(email)
    .digest("hex");
};