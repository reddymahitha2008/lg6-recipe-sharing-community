const { body, param } = require('express-validator');

const idParam = [
  param('id').isInt({ min: 1 }).withMessage('ID must be a positive integer')
];

const collectionRecipeParams = [
  param('id').isInt({ min: 1 }).withMessage('Collection ID must be a positive integer'),
  param('recipeId').isInt({ min: 1 }).withMessage('Recipe ID must be a positive integer')
];

const createCollectionValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Collection name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Collection name must be between 2 and 100 characters'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
];

const updateCollectionValidation = [
  ...idParam,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Collection name must be between 2 and 100 characters'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
];

const addCollectionRecipeValidation = [
  ...idParam,
  body('recipeId')
    .notEmpty()
    .withMessage('recipeId is required')
    .isInt({ min: 1 })
    .withMessage('recipeId must be a positive integer')
];

module.exports = {
  idParam,
  collectionRecipeParams,
  createCollectionValidation,
  updateCollectionValidation,
  addCollectionRecipeValidation
};
