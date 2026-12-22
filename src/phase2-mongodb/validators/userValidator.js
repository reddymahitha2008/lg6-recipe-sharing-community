const { body, param } = require('express-validator');

const idParam = [
  param('id').isMongoId().withMessage('Invalid MongoDB ObjectId')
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
