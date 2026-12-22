const express = require('express');
const recipeController = require('../controllers/recipeController');
const ingredientController = require('../controllers/ingredientController');
const stepController = require('../controllers/stepController');
const ratingController = require('../controllers/ratingController');
const { authenticateToken } = require('../middleware/auth');
const { uploadRecipeImage } = require('../middleware/upload');
const {
  recipeIdParam,
  createRecipeValidation,
  updateRecipeValidation,
  recipeQueryValidation
} = require('../validators/recipeValidator');
const { addRecipeIngredientValidation } = require('../validators/ingredientValidator');
const { createStepValidation } = require('../validators/stepValidator');
const { createRatingValidation } = require('../validators/ratingValidator');
const validate = require('../validators/validate');

const router = express.Router();

// Streaming JSONL export (must be before /:id)
router.get('/export', recipeController.exportRecipes);

// Core recipe CRUD + advanced search
router.post('/', authenticateToken, createRecipeValidation, validate, recipeController.createRecipe);
router.get('/', recipeQueryValidation, validate, recipeController.getRecipes);
router.get('/:id', recipeIdParam, validate, recipeController.getRecipeById);
router.get('/:id/details', recipeIdParam, validate, recipeController.getRecipeDetails);
router.put('/:id', authenticateToken, updateRecipeValidation, validate, recipeController.updateRecipe);
router.delete('/:id', authenticateToken, recipeIdParam, validate, recipeController.deleteRecipe);

// Recipe image upload/get/delete
router.post(
  '/:id/image',
  authenticateToken,
  recipeIdParam,
  validate,
  uploadRecipeImage.single('image'),
  recipeController.uploadImage
);
router.get('/:id/image', recipeIdParam, validate, recipeController.getImage);
router.delete('/:id/image', authenticateToken, recipeIdParam, validate, recipeController.deleteImage);

// Nested recipe ingredients
router.post(
  '/:id/ingredients',
  authenticateToken,
  addRecipeIngredientValidation,
  validate,
  ingredientController.addRecipeIngredient
);
router.get('/:id/ingredients', recipeIdParam, validate, ingredientController.getRecipeIngredients);

// Nested steps
router.post('/:id/steps', authenticateToken, createStepValidation, validate, stepController.createStep);
router.get('/:id/steps', recipeIdParam, validate, stepController.getRecipeSteps);

// Nested ratings
router.post('/:id/ratings', authenticateToken, createRatingValidation, validate, ratingController.createRating);
router.get('/:id/ratings', recipeIdParam, validate, ratingController.getRecipeRatings);

module.exports = router;
