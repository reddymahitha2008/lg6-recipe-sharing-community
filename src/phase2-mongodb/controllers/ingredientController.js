const Ingredient = require('../models/Ingredient');
const { Recipe } = require('../models/Recipe');
const RecipeIngredient = require('../models/RecipeIngredient');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function createIngredient(req, res, next) {
  try {
    const ingredient = await Ingredient.create({
      name: req.body.name,
      defaultUnit: req.body.defaultUnit,
      density: req.body.density !== undefined && req.body.density !== null ? Number(req.body.density) : null
    });
    return sendSuccess(res, 201, 'Ingredient created successfully', { ingredient });
  } catch (err) {
    return next(err);
  }
}

async function getAllIngredients(req, res, next) {
  try {
    const ingredients = await Ingredient.find().sort({ name: 1 });
    return sendSuccess(res, 200, 'Ingredients retrieved successfully', { ingredients });
  } catch (err) {
    return next(err);
  }
}

async function getIngredientById(req, res, next) {
  try {
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) {
      return next(new AppError('Ingredient not found', 404));
    }
    return sendSuccess(res, 200, 'Ingredient retrieved successfully', { ingredient });
  } catch (err) {
    return next(err);
  }
}

async function updateIngredient(req, res, next) {
  try {
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) {
      return next(new AppError('Ingredient not found', 404));
    }

    if (req.body.name !== undefined) ingredient.name = req.body.name;
    if (req.body.defaultUnit !== undefined) ingredient.defaultUnit = req.body.defaultUnit;
    if (req.body.density !== undefined) {
      ingredient.density = req.body.density === null ? null : Number(req.body.density);
    }

    await ingredient.save();
    return sendSuccess(res, 200, 'Ingredient updated successfully', { ingredient });
  } catch (err) {
    return next(err);
  }
}

async function deleteIngredient(req, res, next) {
  try {
    const inUse = await RecipeIngredient.exists({ ingredient: req.params.id });
    if (inUse) {
      return next(new AppError('Ingredient is currently referenced by one or more recipes', 400));
    }

    const deleted = await Ingredient.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new AppError('Ingredient not found', 404));
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function addRecipeIngredient(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      String(recipe.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to modify ingredients for this recipe', 403));
    }

    const ingredient = await Ingredient.findById(req.body.ingredientId);
    if (!ingredient) {
      return next(new AppError('Ingredient not found', 404));
    }

    const recipeIngredient = await RecipeIngredient.create({
      recipe: recipe._id,
      ingredient: ingredient._id,
      quantity: Number(req.body.quantity),
      unit: req.body.unit
    });

    await Recipe.findByIdAndUpdate(recipe._id, {
      $addToSet: { ingredients: recipeIngredient._id }
    });

    await recipeIngredient.populate('ingredient', 'name defaultUnit density');
    return sendSuccess(res, 201, 'Recipe ingredient added successfully', { recipeIngredient });
  } catch (err) {
    return next(err);
  }
}

async function getRecipeIngredients(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ingredients = await RecipeIngredient.find({ recipe: recipe._id }).populate(
      'ingredient',
      'name defaultUnit density'
    );
    return sendSuccess(res, 200, 'Recipe ingredients retrieved successfully', {
      recipeId: recipe._id,
      ingredients
    });
  } catch (err) {
    return next(err);
  }
}

async function updateRecipeIngredient(req, res, next) {
  try {
    const existing = await RecipeIngredient.findById(req.params.id).populate('recipe', 'author');
    if (!existing) {
      return next(new AppError('Recipe ingredient not found', 404));
    }

    if (
      String(existing.recipe.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this recipe ingredient', 403));
    }

    if (req.body.quantity !== undefined) existing.quantity = Number(req.body.quantity);
    if (req.body.unit !== undefined) existing.unit = req.body.unit;
    await existing.save();
    await existing.populate('ingredient', 'name defaultUnit density');

    return sendSuccess(res, 200, 'Recipe ingredient updated successfully', {
      recipeIngredient: existing
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteRecipeIngredient(req, res, next) {
  try {
    const existing = await RecipeIngredient.findById(req.params.id).populate('recipe', 'author');
    if (!existing) {
      return next(new AppError('Recipe ingredient not found', 404));
    }

    if (
      String(existing.recipe.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe ingredient', 403));
    }

    await Recipe.findByIdAndUpdate(existing.recipe._id, {
      $pull: { ingredients: existing._id }
    });
    await RecipeIngredient.findByIdAndDelete(existing._id);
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
