const multer = require('multer');
const AppError = require('../../shared/utils/errors');
const { sendError } = require('../../shared/utils/response');
const { logError } = require('../../shared/utils/logger');

/**
 * 404 Not Found handler for unmatched routes.
 */
function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized error-handling middleware.
 * Never exposes stack traces, passwords, or JWT secrets.
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  // Handle Multer upload errors
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the 5MB size limit';
    } else {
      message = `File upload error: ${err.message}`;
    }
  }

  // Handle SQLite constraint errors
  if (err.code && typeof err.code === 'string' && err.code.startsWith('SQLITE_CONSTRAINT')) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      statusCode = 409;
      message = 'Resource already exists or violates uniqueness constraint';
    } else if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      statusCode = 400;
      message = 'Invalid reference: related resource does not exist or is still in use';
    } else if (err.code === 'SQLITE_CONSTRAINT_CHECK') {
      statusCode = 400;
      message = 'Input value violates database constraint';
    } else {
      statusCode = 400;
      message = 'Database constraint violation';
    }
  }

  // Handle malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // Log error asynchronously without exposing sensitive details
  logError(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`, {
    statusCode,
    userId: req.user ? req.user.id : null,
    errorName: err.name
  });

  if (statusCode >= 500 && !(err instanceof AppError)) {
    message = 'Internal server error';
    errors = [];
  }

  return sendError(res, statusCode, message, errors);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
