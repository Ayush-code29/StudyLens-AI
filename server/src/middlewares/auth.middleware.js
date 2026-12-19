import { verifyAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required");
  }

  const token = header.slice(7).trim();

  if (!token) {
    throw new ApiError(401, "Authentication required");
  }

  const payload = verifyAccessToken(token);

  if (!payload?.sub) {
    throw new ApiError(401, "Invalid access token");
  }

  req.auth = {
    userId: payload.sub,
    role: payload.role
  };

  next();
});

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(
        new ApiError(403, "Insufficient permissions")
      );
    }

    next();
  };
}