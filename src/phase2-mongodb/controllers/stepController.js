const Step = require('../models/Step');
const { Recipe } = require('../models/Recipe');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function createStep(req, res, next) {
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
      return next(new AppError('You do not have permission to add steps to this recipe', 403));
    }

    const step = await Step.create({
      recipe: recipe._id,
      stepNumber: Number(req.body.stepNumber),
      instruction: req.body.instruction,
      duration: req.body.duration !== undefined ? Number(req.body.duration) : 0
    });

    await Recipe.findByIdAndUpdate(recipe._id, {
      $addToSet: { steps: step._id }
    });

    return sendSuccess(res, 201, 'Step added successfully', { step });
  } catch (err) {
    return next(err);
  }
}

async function getRecipeSteps(req, res, next) {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const steps = await Step.find({ recipe: recipe._id }).sort({ stepNumber: 1 });
    return sendSuccess(res, 200, 'Recipe steps retrieved successfully', {
      recipeId: recipe._id,
      steps
    });
  } catch (err) {
    return next(err);
  }
}

async function getStepById(req, res, next) {
  try {
    const step = await Step.findById(req.params.id);
    if (!step) {
      return next(new AppError('Step not found', 404));
    }
    return sendSuccess(res, 200, 'Step retrieved successfully', { step });
  } catch (err) {
    return next(err);
  }
}

async function updateStep(req, res, next) {
  try {
    const existing = await Step.findById(req.params.id).populate('recipe', 'author');
    if (!existing) {
      return next(new AppError('Step not found', 404));
    }

    if (
      String(existing.recipe.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to update this step', 403));
    }

    if (req.body.stepNumber !== undefined) existing.stepNumber = Number(req.body.stepNumber);
    if (req.body.instruction !== undefined) existing.instruction = req.body.instruction;
    if (req.body.duration !== undefined) existing.duration = Number(req.body.duration);
    await existing.save();

    return sendSuccess(res, 200, 'Step updated successfully', { step: existing });
  } catch (err) {
    return next(err);
  }
}

async function deleteStep(req, res, next) {
  try {
    const existing = await Step.findById(req.params.id).populate('recipe', 'author');
    if (!existing) {
      return next(new AppError('Step not found', 404));
    }

    if (
      String(existing.recipe.author) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to delete this step', 403));
    }

    await Recipe.findByIdAndUpdate(existing.recipe._id, {
      $pull: { steps: existing._id }
    });
    await Step.findByIdAndDelete(existing._id);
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
