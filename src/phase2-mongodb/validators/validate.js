const { validationResult } = require('express-validator');
const AppError = require('../../shared/utils/errors');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg
    }));
    return next(new AppError('Validation failed', 400, formatted));
  }
  return next();
}

module.exports = validate;
