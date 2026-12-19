import { RateLimiterRedis } from "rate-limiter-flexible";
import { redis } from "../config/redis.js";
import { ApiError } from "../utils/api-error.js";

const makeLimiter = (keyPrefix, points, duration) => {
  return new RateLimiterRedis({
    storeClient: redis,
    keyPrefix,
    points,
    duration,
    blockDuration: duration
  });
};

const limiters = {
  register: makeLimiter("rl:register", 5, 3600),
  login: makeLimiter("rl:login", 10, 900),
  verifyOtp: makeLimiter("rl:verify-otp", 10, 600),
  resendOtp: makeLimiter("rl:resend-otp", 3, 900),
  forgotPassword: makeLimiter("rl:forgot-password", 5, 3600),
  resetPassword: makeLimiter("rl:reset-password", 10, 600)
};

export function rateLimit(action) {
  const limiter = limiters[action];

  if (!limiter) {
    throw new Error(`Unknown rate limiter: ${action}`);
  }

  return async (req, res, next) => {
    try {
      await limiter.consume(
        req.ip || req.socket.remoteAddress || "unknown"
      );

      next();
    } catch (error) {
      if (error?.msBeforeNext !== undefined) {
        return next(
          new ApiError(
            429,
            "Too many requests. Please try again later."
          )
        );
      }

      next(error);
    }
  };
}