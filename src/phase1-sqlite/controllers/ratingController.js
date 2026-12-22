const RatingModel = require('../models/ratingModel');
const RecipeModel = require('../models/recipeModel');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function createRating(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const rating = RatingModel.create({
      userId: req.user.id,
      recipeId,
      rating: Number(req.body.rating),
      review: req.body.review !== undefined ? req.body.review : null
    });

    return sendSuccess(res, 201, 'Rating submitted successfully', { rating });
  } catch (err) {
    return next(err);
  }
}

function getRecipeRatings(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const ratings = RatingModel.findByRecipeId(recipeId);
    return sendSuccess(res, 200, 'Recipe ratings retrieved successfully', { recipeId, ratings });
  } catch (err) {
    return next(err);
  }
}

function getRatingById(req, res, next) {
  try {
    const rating = RatingModel.findById(Number(req.params.id));
    if (!rating) {
      return next(new AppError('Rating not found', 404));
    }
    return sendSuccess(res, 200, 'Rating retrieved successfully', { rating });
  } catch (err) {
    return next(err);
  }
}

function updateRating(req, res, next) {
  try {
    const ratingId = Number(req.params.id);
    const existing = RatingModel.findById(ratingId);
    if (!existing) {
      return next(new AppError('Rating not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this rating', 403));
    }

    const updated = RatingModel.update(ratingId, {
      rating: req.body.rating !== undefined ? Number(req.body.rating) : undefined,
      review: req.body.review
    });

    return sendSuccess(res, 200, 'Rating updated successfully', { rating: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteRating(req, res, next) {
  try {
    const ratingId = Number(req.params.id);
    const existing = RatingModel.findById(ratingId);
    if (!existing) {
      return next(new AppError('Rating not found', 404));
    }

    if (
      existing.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this rating', 403));
    }

    RatingModel.delete(ratingId);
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
