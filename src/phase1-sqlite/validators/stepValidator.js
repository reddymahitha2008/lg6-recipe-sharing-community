const { body, param } = require('express-validator');

const idParam = [
  param('id').isInt({ min: 1 }).withMessage('ID must be a positive integer')
];

const createStepValidation = [
  ...idParam,
  body('stepNumber')
    .notEmpty()
    .withMessage('stepNumber is required')
    .isInt({ min: 1 })
    .withMessage('stepNumber must be a positive integer'),
  body('instruction')
    .trim()
    .notEmpty()
    .withMessage('instruction is required')
    .isLength({ min: 3, max: 2000 })
    .withMessage('instruction must be between 3 and 2000 characters'),
  body('duration')
    .optional()
    .isInt({ min: 0, max: 1440 })
    .withMessage('duration must be a non-negative integer (minutes)')
];

const updateStepValidation = [
  ...idParam,
  body('stepNumber')
    .optional()
    .isInt({ min: 1 })
    .withMessage('stepNumber must be a positive integer'),
  body('instruction')
    .optional()
    .trim()
    .isLength({ min: 3, max: 2000 })
    .withMessage('instruction must be between 3 and 2000 characters'),
  body('duration')
    .optional()
    .isInt({ min: 0, max: 1440 })
    .withMessage('duration must be a non-negative integer (minutes)')
];

module.exports = {
  idParam,
  createStepValidation,
  updateStepValidation
};
