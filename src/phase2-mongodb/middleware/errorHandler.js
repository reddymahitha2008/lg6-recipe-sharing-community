const multer = require('multer');
const AppError = require('../../shared/utils/errors');
const { sendError } = require('../../shared/utils/response');
const { logError } = require('../../shared/utils/logger');

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5MB size limit'
        : `File upload error: ${err.message}`;
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path || 'id'}`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'resource';
    message = `Duplicate value for ${fields}`;
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  logError(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`, {
    statusCode,
    userId: req.user ? String(req.user._id) : null,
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
