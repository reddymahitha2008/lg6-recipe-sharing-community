const Rating = require('../models/Rating');
const { Recipe } = require('../models/Recipe');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function recalculateRecipeRating(recipeId) {
  const stats = await Rating.aggregate([
    { $match: { recipe: recipeId } },
    {
      $group: {
        _id: '$recipe',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    await Recipe.findByIdAndUpdate(recipeId, {
      averageRating: Number(stats[0].avgRating.toFixed(2)),
      ratingCount: stats[0].count
    });
  } else {
    await Recipe.findByIdAndUpdate(recipeId, {
      averageRating: 0,
      ratingCount: 0
    });
  }
}

async function createRating(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const rating = await Rating.create({
      user: req.user._id,
      recipe: recipe._id,
      rating: Number(req.body.rating),
      review: req.body.review !== undefined ? req.body.review : null
    });

    await recalculateRecipeRating(recipe._id);
    await rating.populate('user', 'name');
    return sendSuccess(res, 201, 'Rating submitted successfully', { rating });
  } catch (err) {
    return next(err);
  }
}

async function getRecipeRatings(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ratings = await Rating.find({ recipe: recipe._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Recipe ratings retrieved successfully', {
      recipeId: recipe._id,
      ratings
    });
  } catch (err) {
    return next(err);
  }
}

async function getRatingById(req, res, next) {
  try {
    const rating = await Rating.findById(req.params.id).populate('user', 'name');
    if (!rating) {
      return next(new AppError('Rating not found', 404));
    }
    return sendSuccess(res, 200, 'Rating retrieved successfully', { rating });
  } catch (err) {
    return next(err);
  }
}

async function updateRating(req, res, next) {
  try {
    const existing = await Rating.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Rating not found', 404));
    }

    if (
      String(existing.user) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this rating', 403));
    }

    if (req.body.rating !== undefined) existing.rating = Number(req.body.rating);
    if (req.body.review !== undefined) existing.review = req.body.review;
    await existing.save();
    await recalculateRecipeRating(existing.recipe);
    await existing.populate('user', 'name');

    return sendSuccess(res, 200, 'Rating updated successfully', { rating: existing });
  } catch (err) {
    return next(err);
  }
}

async function deleteRating(req, res, next) {
  try {
    const existing = await Rating.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Rating not found', 404));
    }

    if (
      String(existing.user) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this rating', 403));
    }

    const recipeId = existing.recipe;
    await Rating.findByIdAndDelete(existing._id);
    await recalculateRecipeRating(recipeId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createRating,
  getRecipeRatings,
  getRatingById,
  updateRating,
  deleteRating
};
