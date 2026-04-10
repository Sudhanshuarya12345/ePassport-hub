export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "An unexpected server error occurred.";

  // JWT specific errors — friendly messages
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Your session is invalid. Please log in again.";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Your session has expired. Please log in again.";
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join(". ");
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue).join(", ");
    message = `A record with this ${field} already exists.`;
  }

  // Mongoose bad ObjectId
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
    message = "The provided ID is not valid.";
  }

  // Multer file upload errors
  if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "File size exceeds the 5MB limit. Please upload a smaller file.";
  }

  if (err.message && err.message.includes("Only JPG, PNG, and PDF")) {
    statusCode = 400;
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Never expose stack traces in production
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
};
