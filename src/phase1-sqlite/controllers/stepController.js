const StepModel = require('../models/stepModel');
const RecipeModel = require('../models/recipeModel');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function createStep(req, res, next) {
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
      return next(new AppError('You do not have permission to add steps to this recipe', 403));
    }

    const step = StepModel.create({
      recipeId,
      stepNumber: Number(req.body.stepNumber),
      instruction: req.body.instruction,
      duration: req.body.duration !== undefined ? Number(req.body.duration) : 0
    });

    return sendSuccess(res, 201, 'Step added successfully', { step });
  } catch (err) {
    return next(err);
  }
}

function getRecipeSteps(req, res, next) {
  try {
    const recipeId = Number(req.params.id);
    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const steps = StepModel.findByRecipeId(recipeId);
    return sendSuccess(res, 200, 'Recipe steps retrieved successfully', { recipeId, steps });
  } catch (err) {
    return next(err);
  }
}

function getStepById(req, res, next) {
  try {
    const step = StepModel.findById(Number(req.params.id));
    if (!step) {
      return next(new AppError('Step not found', 404));
    }
    return sendSuccess(res, 200, 'Step retrieved successfully', { step });
  } catch (err) {
    return next(err);
  }
}

function updateStep(req, res, next) {
  try {
    const stepId = Number(req.params.id);
    const existing = StepModel.findById(stepId);
    if (!existing) {
      return next(new AppError('Step not found', 404));
    }

    if (
      existing.recipe_owner_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this step', 403));
    }

    const updated = StepModel.update(stepId, {
      stepNumber: req.body.stepNumber !== undefined ? Number(req.body.stepNumber) : undefined,
      instruction: req.body.instruction,
      duration: req.body.duration !== undefined ? Number(req.body.duration) : undefined
    });

    return sendSuccess(res, 200, 'Step updated successfully', { step: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteStep(req, res, next) {
  try {
    const stepId = Number(req.params.id);
    const existing = StepModel.findById(stepId);
    if (!existing) {
      return next(new AppError('Step not found', 404));
    }

    if (
      existing.recipe_owner_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this step', 403));
    }

    StepModel.delete(stepId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createStep,
  getRecipeSteps,
  getStepById,
  updateStep,
  deleteStep
};
