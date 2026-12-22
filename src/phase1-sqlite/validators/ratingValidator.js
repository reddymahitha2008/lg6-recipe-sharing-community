const { body, param } = require('express-validator');

const idParam = [
  param('id').isInt({ min: 1 }).withMessage('ID must be a positive integer')
];

const createRatingValidation = [
  ...idParam,
  body('rating')
    .notEmpty()
    .withMessage('rating is required')
    .isInt({ min: 1, max: 5 })
    .withMessage('rating must be an integer between 1 and 5'),
  body('review')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('review cannot exceed 1000 characters')
];

const updateRatingValidation = [
  ...idParam,
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('rating must be an integer between 1 and 5'),
  body('review')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('review cannot exceed 1000 characters')
];

module.exports = {
  idParam,
  createRatingValidation,
  updateRatingValidation
};
