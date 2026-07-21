const multer = require("multer");
const ApiError = require("../utils/ApiError");

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Multer errors (wrong file type from our fileFilter, file too large, etc.) are
  // always the client's fault — surface them as 400s instead of falling through to
  // the generic 500 branch below.
  if (err instanceof multer.MulterError || err.message === "Unsupported file type") {
    return res.status(400).json({ message: err.message });
  }

  const statusCode = err instanceof ApiError ? err.statusCode : err.statusCode || 500;
  const message = err.message || "Server error";

  if (process.env.NODE_ENV !== "production") {
    console.error(err);
  }

  res.status(statusCode).json({
    message,
    errors: err.errors && err.errors.length ? err.errors : undefined,
  });
};

module.exports = { notFound, errorHandler };
