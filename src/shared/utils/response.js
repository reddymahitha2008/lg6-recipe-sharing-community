/**
 * Consistent JSON response helpers for both Phase 1 (SQLite) and Phase 2 (MongoDB).
 */

function sendSuccess(res, statusCode, message, data = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

function sendError(res, statusCode, message, errors = []) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors: Array.isArray(errors) ? errors : [errors]
  });
}

module.exports = {
  sendSuccess,
  sendError
};
