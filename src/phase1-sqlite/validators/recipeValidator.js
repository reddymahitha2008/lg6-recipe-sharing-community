const { body, param, query } = require('express-validator');

const DIET_TYPES = [
  'Vegetarian',
  'Vegan',
  'Non-Vegetarian',
  'Eggetarian',
  'Gluten-Free',
  'Dairy-Free',
  'Keto',
  'Paleo',
  'Other'
];

const recipeIdParam = [
  param('id').isInt({ min: 1 }).withMessage('Recipe ID must be a positive integer')
];

const createRecipeValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 150 })
    .withMessage('Title must be between 2 and 150 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters'),
  body('cuisine')
    .trim()
    .notEmpty()
    .withMessage('Cuisine is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Cuisine must be between 2 and 80 characters'),
  body('dietType')
    .trim()
    .notEmpty()
    .withMessage('dietType is required')
    .isIn(DIET_TYPES)
    .withMessage(`dietType must be one of: ${DIET_TYPES.join(', ')}`),
  body('cookingTime')
    .notEmpty()
    .withMessage('cookingTime is required')
    .isInt({ min: 1, max: 1440 })
    .withMessage('cookingTime must be a positive integer (minutes)'),
  body('preparationTime')
    .optional()
    .isInt({ min: 0, max: 1440 })
    .withMessage('preparationTime must be a non-negative integer'),
  body('servings')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('servings must be a positive integer')
];

const updateRecipeValidation = [
  ...recipeIdParam,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Title must be between 2 and 150 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters'),
  body('cuisine')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Cuisine must be between 2 and 80 characters'),
  body('dietType')
    .optional()
    .trim()
    .isIn(DIET_TYPES)
    .withMessage(`dietType must be one of: ${DIET_TYPES.join(', ')}`),
  body('cookingTime')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('cookingTime must be a positive integer'),
  body('preparationTime')
    .optional()
    .isInt({ min: 0, max: 1440 })
    .withMessage('preparationTime must be a non-negative integer'),
  body('servings')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('servings must be a positive integer')
];

const recipeQueryValidation = [
  query('maxCookingTime')
    .optional()
    .isInt({ min: 1 })
    .withMessage('maxCookingTime must be a positive integer'),
  query('sort')
    .optional()
    .isIn(['rating', 'newest'])
    .withMessage('sort must be rating or newest'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
];

module.exports = {
  DIET_TYPES,
  recipeIdParam,
  createRecipeValidation,
  updateRecipeValidation,
  recipeQueryValidation
};
