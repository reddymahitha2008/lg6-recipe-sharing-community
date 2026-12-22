const express = require('express');
const ingredientController = require('../controllers/ingredientController');
const { authenticateToken } = require('../middleware/auth');
const { idParam, updateRecipeIngredientValidation } = require('../validators/ingredientValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.put(
  '/:id',
  authenticateToken,
  updateRecipeIngredientValidation,
  validate,
  ingredientController.updateRecipeIngredient
);
router.delete(
  '/:id',
  authenticateToken,
  idParam,
  validate,
  ingredientController.deleteRecipeIngredient
);

module.exports = router;
