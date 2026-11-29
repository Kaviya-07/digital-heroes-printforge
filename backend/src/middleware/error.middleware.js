
import ApiError from "../utils/ApiError.js";
import env from "../config/env.js";

export const notFound = (req, res, next) => {
  next(
    new ApiError(
      404,
      `Route not found: ${req.method} ${req.path}`
    )
  );
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isApiError = err instanceof ApiError;

  const candidateStatus =
    err.statusCode || err.status || 500;

  const statusCode =
    Number.isInteger(candidateStatus) &&
    candidateStatus >= 400 &&
    candidateStatus <= 599
      ? candidateStatus
      : 500;

  if (statusCode >= 500) {
    console.error({
      method: req.method,
      path: req.path,
      statusCode,
      errorName: err.name,
    });
  }

  const response = {
    statusCode,
    success: false,

    message:
      isApiError && statusCode < 500
        ? err.message
        : statusCode >= 500
          ? "Internal server error"
          : "Request failed",

    errors:
      isApiError && statusCode < 500
        ? err.errors
        : [],
  };

  if (
    env.NODE_ENV === "development" &&
    statusCode >= 500
  ) {
    response.errorType = err.name;
  }

  return res.status(statusCode).json(response);
};
