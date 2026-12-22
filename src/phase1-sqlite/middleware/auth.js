const jwt = require('jsonwebtoken');
const config = require('../config/env');
const AppError = require('../../shared/utils/errors');
const { getDb } = require('../database/connection');

/**
 * Verify JWT access token and attach authenticated user to req.user.
 */
function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication token is missing', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError('Authentication token is missing', 401));
    }

    if (!config.jwtSecret) {
      return next(new AppError('Server authentication configuration error', 500));
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
      .get(decoded.userId);

    if (!user) {
      return next(new AppError('Authenticated user no longer exists', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token has expired', 401));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid authentication token', 401));
    }
    return next(err);
  }
}

/**
 * Enforce role-based access control.
 * @param {...string} allowedRoles
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

module.exports = {
  authenticateToken,
  authorizeRoles
};
