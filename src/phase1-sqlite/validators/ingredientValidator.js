const { body, param } = require('express-validator');

const idParam = [
  param('id').isInt({ min: 1 }).withMessage('ID must be a positive integer')
];

const createIngredientValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Ingredient name is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Ingredient name must be between 1 and 100 characters'),
  body('defaultUnit')
    .trim()
    .notEmpty()
    .withMessage('defaultUnit is required')
    .isLength({ min: 1, max: 30 })
    .withMessage('defaultUnit must be between 1 and 30 characters'),
  body('density')
    .optional({ nullable: true })
    .isFloat({ gt: 0 })
    .withMessage('density must be a positive number (g/ml)')
];

const updateIngredientValidation = [
  ...idParam,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Ingredient name must be between 1 and 100 characters'),
  body('defaultUnit')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('defaultUnit must be between 1 and 30 characters'),
  body('density')
    .optional({ nullable: true })
    .isFloat({ gt: 0 })
    .withMessage('density must be a positive number (g/ml)')
];

const addRecipeIngredientValidation = [
  ...idParam,
  body('ingredientId')
    .notEmpty()
    .withMessage('ingredientId is required')
    .isInt({ min: 1 })
    .withMessage('ingredientId must be a positive integer'),
  body('quantity')
    .notEmpty()
    .withMessage('quantity is required')
    .isFloat({ gt: 0 })
    .withMessage('quantity must be a positive number'),
  body('unit')
    .trim()
    .notEmpty()
    .withMessage('unit is required')
    .isLength({ min: 1, max: 30 })
    .withMessage('unit must be between 1 and 30 characters')
];

const updateRecipeIngredientValidation = [
  ...idParam,
  body('quantity')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('quantity must be a positive number'),
  body('unit')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('unit must be between 1 and 30 characters')
];

module.exports = {
  idParam,
  createIngredientValidation,
  updateIngredientValidation,
  addRecipeIngredientValidation,
  updateRecipeIngredientValidation
};
