const express = require('express');
const ingredientController = require('../controllers/ingredientController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  idParam,
  createIngredientValidation,
  updateIngredientValidation
} = require('../validators/ingredientValidator');
const validate = require('../validators/validate');

const router = express.Router();

router.post(
  '/',
  authenticateToken,
  authorizeRoles('admin', 'moderator'),
  createIngredientValidation,
  validate,
  ingredientController.createIngredient
);
router.get('/', ingredientController.getAllIngredients);
router.get('/:id', idParam, validate, ingredientController.getIngredientById);
router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('admin', 'moderator'),
  updateIngredientValidation,
  validate,
  ingredientController.updateIngredient
);
router.delete(
  '/:id',
  authenticateToken,
  authorizeRoles('admin'),
  idParam,
  validate,
  ingredientController.deleteIngredient
);

module.exports = router;
