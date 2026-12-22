const fs = require('fs/promises');
const path = require('path');
const { Recipe } = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');
const RecipeIngredient = require('../models/RecipeIngredient');
const Step = require('../models/Step');
const Rating = require('../models/Rating');
const exportService = require('../services/exportService');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

async function createRecipe(req, res, next) {
  try {
    const recipe = await Recipe.create({
      title: req.body.title,
      description: req.body.description,
      cuisine: req.body.cuisine,
      dietType: req.body.dietType,
      cookingTime: Number(req.body.cookingTime),
      preparationTime: req.body.preparationTime !== undefined ? Number(req.body.preparationTime) : 0,
      servings: req.body.servings !== undefined ? Number(req.body.servings) : 1,
      author: req.user._id
    });

    const populated = await recipe.populate('author', 'name email role');
    return sendSuccess(res, 201, 'Recipe created successfully', { recipe: populated });
  } catch (err) {
    return next(err);
  }
}

async function getRecipes(req, res, next) {
  try {
    const {
      title,
      ingredient,
      cuisine,
      dietType,
      maxCookingTime,
      sort = 'newest',
      page = 1,
      limit = 10
    } = req.query;

    const filter = {};

    if (title) {
      filter.title = { $regex: escapeRegex(title), $options: 'i' };
    }
    if (cuisine) {
      filter.cuisine = { $regex: `^${escapeRegex(cuisine)}$`, $options: 'i' };
    }
    if (dietType) {
      filter.dietType = { $regex: `^${escapeRegex(dietType)}$`, $options: 'i' };
    }
    if (maxCookingTime) {
      filter.cookingTime = { $lte: Number(maxCookingTime) };
    }

    if (ingredient) {
      const matchingIngredients = await Ingredient.find({
        name: { $regex: escapeRegex(ingredient), $options: 'i' }
      }).select('_id');
      const ingredientIds = matchingIngredients.map((i) => i._id);
      const matchingLinks = await RecipeIngredient.find({
        ingredient: { $in: ingredientIds }
      }).select('recipe');
      const recipeIds = matchingLinks.map((ri) => ri.recipe);
      filter._id = { $in: recipeIds };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const sortOption =
      sort === 'rating'
        ? { averageRating: -1, ratingCount: -1, createdAt: -1 }
        : { createdAt: -1 };

    const [recipes, totalRecipes] = await Promise.all([
      Recipe.find(filter)
        .populate('author', 'name')
        .populate({
          path: 'ingredients',
          populate: { path: 'ingredient', select: 'name defaultUnit density' }
        })
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Recipe.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(totalRecipes / limitNum) || 1;

    return sendSuccess(res, 200, 'Recipes retrieved successfully', {
      recipes,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalRecipes,
        limit: limitNum
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getRecipeById(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id).populate('author', 'name email');
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }
    return sendSuccess(res, 200, 'Recipe retrieved successfully', { recipe });
  } catch (err) {
    return next(err);
  }
}

async function getRecipeDetails(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate('author', 'name email')
      .populate({
        path: 'ingredients',
        populate: { path: 'ingredient', select: 'name defaultUnit density' }
      })
      .populate({
        path: 'steps',
        options: { sort: { stepNumber: 1 } }
      });

    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ratings = await Rating.find({ recipe: recipe._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Recipe details retrieved successfully', {
      recipe: {
        ...recipe.toObject(),
        ratings
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function updateRecipe(req, res, next) {
  try {
    const existing = await Recipe.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      String(existing.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this recipe', 403));
    }

    // Explicit field picking prevents mass assignment
    const allowedFields = [
      'title',
      'description',
      'cuisine',
      'dietType',
      'cookingTime',
      'preparationTime',
      'servings'
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        existing[field] = req.body[field];
      }
    }

    await existing.save();
    await existing.populate('author', 'name email');
    return sendSuccess(res, 200, 'Recipe updated successfully', { recipe: existing });
  } catch (err) {
    return next(err);
  }
}

async function deleteRecipe(req, res, next) {
  try {
    const existing = await Recipe.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      String(existing.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe', 403));
    }

    await safeUnlink(existing.image);
    await Promise.all([
      RecipeIngredient.deleteMany({ recipe: existing._id }),
      Step.deleteMany({ recipe: existing._id }),
      Rating.deleteMany({ recipe: existing._id }),
      Recipe.findByIdAndDelete(existing._id)
    ]);

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function uploadImage(req, res, next) {
  try {
    const existing = await Recipe.findById(req.params.id);
    if (!existing) {
      if (req.file) await safeUnlink(req.file.path);
      return next(new AppError('Recipe not found', 404));
    }

    if (
      String(existing.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      if (req.file) await safeUnlink(req.file.path);
      return next(new AppError('You do not have permission to upload an image for this recipe', 403));
    }

    if (!req.file) {
      return next(new AppError('Image file is required (field name: image)', 400));
    }

    if (existing.image) {
      await safeUnlink(existing.image);
    }

    const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');
    existing.image = relativePath;
    await existing.save();

    return sendSuccess(res, 200, 'Recipe image uploaded successfully', {
      recipe: existing,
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
    const existing = await Recipe.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }
    if (!existing.image) {
      return next(new AppError('Recipe does not have an image', 404));
    }

    const absPath = path.resolve(process.cwd(), existing.image);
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
    const existing = await Recipe.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Recipe not found', 404));
    }

    if (
      String(existing.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this recipe image', 403));
    }

    if (!existing.image) {
      return next(new AppError('Recipe does not have an image to delete', 404));
    }

    await safeUnlink(existing.image);
    existing.image = null;
    await existing.save();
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
