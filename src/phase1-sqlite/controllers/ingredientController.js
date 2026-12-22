const IngredientModel = require('../models/ingredientModel');
const RecipeModel = require('../models/recipeModel');
const RecipeIngredientModel = require('../models/recipeIngredientModel');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function createIngredient(req, res, next) {
  try {
    const ingredient = IngredientModel.create({
      name: req.body.name,
      defaultUnit: req.body.defaultUnit,
      density: req.body.density !== undefined && req.body.density !== null ? Number(req.body.density) : null
    });
    return sendSuccess(res, 201, 'Ingredient created successfully', { ingredient });
  } catch (err) {
    return next(err);
  }
}

function getAllIngredients(req, res, next) {
  try {
    const ingredients = IngredientModel.findAll();
    return sendSuccess(res, 200, 'Ingredients retrieved successfully', { ingredients });
  } catch (err) {
    return next(err);
  }
}

function getIngredientById(req, res, next) {
  try {
    const ingredient = IngredientModel.findById(Number(req.params.id));
    if (!ingredient) {
      return next(new AppError('Ingredient not found', 404));
    }
    return sendSuccess(res, 200, 'Ingredient retrieved successfully', { ingredient });
  } catch (err) {
    return next(err);
  }
}

function updateIngredient(req, res, next) {
  try {
    const id = Number(req.params.id);
    const updated = IngredientModel.update(id, {
      name: req.body.name,
      defaultUnit: req.body.defaultUnit,
      density: req.body.density !== undefined ? (req.body.density === null ? null : Number(req.body.density)) : undefined
    });
    if (!updated) {
      return next(new AppError('Ingredient not found', 404));
    }
    return sendSuccess(res, 200, 'Ingredient updated successfully', { ingredient: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteIngredient(req, res, next) {
  try {
    const deleted = IngredientModel.delete(Number(req.params.id));
    if (!deleted) {
      return next(new AppError('Ingredient not found', 404));
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

function addRecipeIngredient(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      recipe.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to modify ingredients for this recipe', 403));
    }

    const ingredient = IngredientModel.findById(Number(req.body.ingredientId));
    if (!ingredient) {
      return next(new AppError('Ingredient not found', 404));
    }

    const recipeIngredient = RecipeIngredientModel.create({
      recipeId,
      ingredientId: Number(req.body.ingredientId),
      quantity: Number(req.body.quantity),
      unit: req.body.unit
    });

    return sendSuccess(res, 201, 'Recipe ingredient added successfully', { recipeIngredient });
  } catch (err) {
    return next(err);
  }
}

function getRecipeIngredients(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ingredients = RecipeIngredientModel.findByRecipeId(recipeId);
    return sendSuccess(res, 200, 'Recipe ingredients retrieved successfully', {
      recipeId,
      ingredients
    });
  } catch (err) {
    return next(err);
  }
}

function updateRecipeIngredient(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = RecipeIngredientModel.findById(id);
    if (!existing) {
      return next(new AppError('Recipe ingredient not found', 404));
    }

    if (
      existing.recipe_owner_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this recipe ingredient', 403));
    }

    const updated = RecipeIngredientModel.update(id, {
      quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : undefined,
      unit: req.body.unit
    });

    return sendSuccess(res, 200, 'Recipe ingredient updated successfully', { recipeIngredient: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteRecipeIngredient(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = RecipeIngredientModel.findById(id);
    if (!existing) {
      return next(new AppError('Recipe ingredient not found', 404));
    }

    if (
      existing.recipe_owner_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe ingredient', 403));
    }

    RecipeIngredientModel.delete(id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createIngredient,
  getAllIngredients,
  getIngredientById,
  updateIngredient,
  deleteIngredient,
  addRecipeIngredient,
  getRecipeIngredients,
  updateRecipeIngredient,
  deleteRecipeIngredient
};
