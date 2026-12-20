
import multer from "multer";
import { httpError } from "../utils/http-error.js";

export function handleUploadError(error, req, res, next) {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return next(httpError(413, "PDF size cannot exceed 20 MB."));
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      return next(httpError(400, "Only one PDF can be uploaded at a time."));
    }

    return next(httpError(400, error.message));
  }

  if (
    error.message === "Only PDF files are allowed."
  ) {
    return next(httpError(400, error.message));
  }

  next(error);
}
