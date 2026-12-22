const CollectionModel = require('../models/collectionModel');
const CollectionRecipeModel = require('../models/collectionRecipeModel');
const RecipeModel = require('../models/recipeModel');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function createCollection(req, res, next) {
  try {
    const collection = CollectionModel.create({
      userId: req.user.id,
      name: req.body.name,
      description: req.body.description !== undefined ? req.body.description : null
    });
    return sendSuccess(res, 201, 'Collection created successfully', { collection });
  } catch (err) {
    return next(err);
  }
}

function getCollections(req, res, next) {
  try {
    const collections =
      req.user.role === 'admin' || req.user.role === 'moderator'
        ? CollectionModel.findAll()
        : CollectionModel.findByUserId(req.user.id);
    return sendSuccess(res, 200, 'Collections retrieved successfully', { collections });
  } catch (err) {
    return next(err);
  }
}

function getCollectionById(req, res, next) {
  try {
    const collection = CollectionModel.findById(Number(req.params.id));
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (
      collection.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to view this collection', 403));
    }

    const recipes = CollectionRecipeModel.findRecipesByCollectionId(collection.id);
    return sendSuccess(res, 200, 'Collection retrieved successfully', {
      collection: {
        ...collection,
        recipes
      }
    });
  } catch (err) {
    return next(err);
  }
}

function updateCollection(req, res, next) {
  try {
    const collectionId = Number(req.params.id);
    const existing = CollectionModel.findById(collectionId);
    if (!existing) {
      return next(new AppError('Collection not found', 404));
    }

    if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to update this collection', 403));
    }

    const updated = CollectionModel.update(collectionId, {
      name: req.body.name,
      description: req.body.description
    });
    return sendSuccess(res, 200, 'Collection updated successfully', { collection: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteCollection(req, res, next) {
  try {
    const collectionId = Number(req.params.id);
    const existing = CollectionModel.findById(collectionId);
    if (!existing) {
      return next(new AppError('Collection not found', 404));
    }

    if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to delete this collection', 403));
    }

    CollectionModel.delete(collectionId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

function addRecipeToCollection(req, res, next) {
  try {
    const collectionId = Number(req.params.id);
    const recipeId = Number(req.body.recipeId);

    const collection = CollectionModel.findById(collectionId);
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (collection.user_id !== req.user.id && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to modify this collection', 403));
    }

    const recipe = RecipeModel.findById(recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const entry = CollectionRecipeModel.addRecipe(collectionId, recipeId);
    return sendSuccess(res, 201, 'Recipe saved to collection successfully', { entry });
  } catch (err) {
    return next(err);
  }
}

function getCollectionRecipes(req, res, next) {
  try {
    const collectionId = Number(req.params.id);
    const collection = CollectionModel.findById(collectionId);
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (
      collection.user_id !== req.user.id &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to view this collection', 403));
    }

    const recipes = CollectionRecipeModel.findRecipesByCollectionId(collectionId);
    return sendSuccess(res, 200, 'Collection recipes retrieved successfully', {
      collectionId,
      recipes
    });
  } catch (err) {
    return next(err);
  }
}

function removeRecipeFromCollection(req, res, next) {
  try {
    const collectionId = Number(req.params.id);
    const recipeId = Number(req.params.recipeId);

    const collection = CollectionModel.findById(collectionId);
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (collection.user_id !== req.user.id && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to modify this collection', 403));
    }

    const removed = CollectionRecipeModel.removeRecipe(collectionId, recipeId);
    if (!removed) {
      return next(new AppError('Recipe is not in this collection', 404));
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createCollection,
  getCollections,
  getCollectionById,
  updateCollection,
  deleteCollection,
  addRecipeToCollection,
  getCollectionRecipes,
  removeRecipeFromCollection
};
