import { ApiError } from "../utils/api-error.js";

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const input = req[source];

    const parsed = schema.safeParse(input);

    if (!parsed.success) {
      return next(
        new ApiError(
          400,
          "Validation failed",
          parsed.error.flatten()
        )
      );
    }

    req[`validated${source[0].toUpperCase()}${source.slice(1)}`] =
      parsed.data;

    next();
  };
}