const { body, param } = require('express-validator');

const idParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID must be a positive integer')
];

const updateUserValidation = [
  ...idParam,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('role')
    .optional()
    .isIn(['admin', 'moderator', 'cook'])
    .withMessage('Role must be admin, moderator, or cook')
];

module.exports = {
  idParam,
  updateUserValidation
};
