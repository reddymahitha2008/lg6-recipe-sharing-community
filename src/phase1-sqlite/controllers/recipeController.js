const fs = require('fs/promises');
const path = require('path');
const RecipeModel = require('../models/recipeModel');
const RecipeIngredientModel = require('../models/recipeIngredientModel');
const StepModel = require('../models/stepModel');
const RatingModel = require('../models/ratingModel');
const exportService = require('../services/exportService');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function safeUnlink(relativeOrAbsPath) {
  if (!relativeOrAbsPath) return;
  try {
    const resolved = path.isAbsolute(relativeOrAbsPath)
      ? relativeOrAbsPath
      : path.resolve(process.cwd(), relativeOrAbsPath);
    await fs.unlink(resolved);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}

function createRecipe(req, res, next) {
  try {
    const recipe = RecipeModel.create({
      userId: req.user.id,
      title: req.body.title,
      description: req.body.description,
      cuisine: req.body.cuisine,
      dietType: req.body.dietType,
      cookingTime: Number(req.body.cookingTime),
      preparationTime: req.body.preparationTime !== undefined ? Number(req.body.preparationTime) : 0,
      servings: req.body.servings !== undefined ? Number(req.body.servings) : 1
    });

    return sendSuccess(res, 201, 'Recipe created successfully', { recipe });
  } catch (err) {
    return next(err);
  }
}

function getRecipes(req, res, next) {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 10;

    const { recipes, total } = RecipeModel.findAll({
      title: req.query.title,
      ingredient: req.query.ingredient,
      cuisine: req.query.cuisine,
      dietType: req.query.dietType,
      maxCookingTime: req.query.maxCookingTime,
      sort: req.query.sort || 'newest',
      page,
      limit
    });

    const totalPages = Math.ceil(total / limit) || 1;
    return sendSuccess(res, 200, 'Recipes retrieved successfully', {
      recipes,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecipes: total,
        limit
      }
    });
  } catch (err) {
    return next(err);
  }
}

function getRecipeById(req, res, next) {
  try {
    const recipe = RecipeModel.findById(Number(req.params.id));
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }
    return sendSuccess(res, 200, 'Recipe retrieved successfully', { recipe });
  } catch (err) {
    return next(err);
  }
}

function getRecipeDetails(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ingredients = RecipeIngredientModel.findByRecipeId(recipeId);
    const steps = StepModel.findByRecipeId(recipeId);
    const ratings = RatingModel.findByRecipeId(recipeId);

    return sendSuccess(res, 200, 'Recipe details retrieved successfully', {
      recipe: {
        ...recipe,
        ingredients,
        steps,
        ratings
      }
    });
  } catch (err) {
    return next(err);
  }
}

function updateRecipe(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const existing = RecipeModel.findById(recipeId);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this recipe', 403));
    }

    const updated = RecipeModel.update(recipeId, {
      title: req.body.title,
      description: req.body.description,
      cuisine: req.body.cuisine,
      dietType: req.body.dietType,
      cookingTime: req.body.cookingTime !== undefined ? Number(req.body.cookingTime) : undefined,
      preparationTime: req.body.preparationTime !== undefined ? Number(req.body.preparationTime) : undefined,
      servings: req.body.servings !== undefined ? Number(req.body.servings) : undefined
    });

    return sendSuccess(res, 200, 'Recipe updated successfully', { recipe: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteRecipe(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const existing = RecipeModel.findById(recipeId);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe', 403));
    }

    await safeUnlink(existing.image_path);
    RecipeModel.delete(recipeId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function uploadImage(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const existing = RecipeModel.findById(recipeId);
    if (!existing) {
      if (req.file) {
        await safeUnlink(req.file.path);
      }
      return next(new AppError('Recipe not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      if (req.file) {
        await safeUnlink(req.file.path);
      }
      return next(new AppError('You do not have permission to upload an image for this recipe', 403));
    }

    if (!req.file) {
      return next(new AppError('Image file is required (field name: image)', 400));
    }

    if (existing.image_path) {
      await safeUnlink(existing.image_path);
    }

    const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');
    const updated = RecipeModel.updateImagePath(recipeId, relativePath);

    return sendSuccess(res, 200, 'Recipe image uploaded successfully', {
      recipe: updated,
      imagePath: relativePath
    });
  } catch (err) {
    if (req.file) {
      await safeUnlink(req.file.path).catch(() => {});
    }
    return next(err);
  }
}

async function getImage(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const existing = RecipeModel.findById(recipeId);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }
    if (!existing.image_path) {
      return next(new AppError('Recipe does not have an image', 404));
    }

    const absPath = path.resolve(process.cwd(), existing.image_path);
    await fs.access(absPath);
    return res.sendFile(absPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return next(new AppError('Image file not found on disk', 404));
    }
    return next(err);
  }
}

async function deleteImage(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const existing = RecipeModel.findById(recipeId);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe image', 403));
    }

    if (!existing.image_path) {
      return next(new AppError('Recipe does not have an image to delete', 404));
    }

    await safeUnlink(existing.image_path);
    RecipeModel.updateImagePath(recipeId, null);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function exportRecipes(req, res, next) {
  try {
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="recipes-export.jsonl"');
    await exportService.streamRecipesAsJsonl(res);
  } catch (err) {
    if (!res.headersSent) {
      return next(err);
    }
    res.end();
  }
}

module.exports = {
  createRecipe,
  getRecipes,
  getRecipeById,
  getRecipeDetails,
  updateRecipe,
  deleteRecipe,
  uploadImage,
  getImage,
  deleteImage,
  exportRecipes
};
