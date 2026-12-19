import { ApiError } from "../utils/api-error.js";

export function validate(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          "Validation failed",
          parsed.error.flatten()
        )
      );
    }

    req.validatedBody = parsed.data;

    next();
  };
}