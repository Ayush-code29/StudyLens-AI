import { Prisma } from "@prisma/client";
import { env } from "../config/env.js";

export function errorMiddleware(error, req, res, next) {
  let status = error.statusCode || 500;
  let message = error.message || "Internal server error";
  let details = error.details;

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    status = 409;
    message = "A record with this information already exists";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  ) {
    status = 404;
    message = "Requested record was not found";
  }

  if (
    ["JsonWebTokenError", "TokenExpiredError"].includes(error.name)
  ) {
    status = 401;
    message = "Invalid or expired access token";
  }

  if (status >= 500) {
    console.error(error);
    message = "Internal server error";
  }

  res.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.NODE_ENV === "development" && status >= 500
      ? { debugMessage: error.message }
      : {})
  });
}