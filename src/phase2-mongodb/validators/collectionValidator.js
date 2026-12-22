const { body, param } = require('express-validator');

const idParam = [
  param('id').isMongoId().withMessage('Invalid MongoDB ObjectId')
];

const collectionRecipeParams = [
  param('id').isMongoId().withMessage('Invalid collection ObjectId'),
  param('recipeId').isMongoId().withMessage('Invalid recipe ObjectId')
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
    .isMongoId()
    .withMessage('Invalid recipeId ObjectId')
];

module.exports = {
  idParam,
  collectionRecipeParams,
  createCollectionValidation,
  updateCollectionValidation,
  addCollectionRecipeValidation
};
