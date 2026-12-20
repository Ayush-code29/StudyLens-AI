import { httpError } from "../utils/http-error.js";

export function handleUploadError(error, req, res, next) {
  if (error instanceof Error && error.name === "MulterError") {
    return next(
      httpError(
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400,
        error.code === "LIMIT_FILE_SIZE"
          ? "PDF size cannot exceed 20 MB."
          : error.message
      )
    );
  }

  next(error);
}