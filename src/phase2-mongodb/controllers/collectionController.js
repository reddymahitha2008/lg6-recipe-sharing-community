const Collection = require('../models/Collection');
const { Recipe } = require('../models/Recipe');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function createCollection(req, res, next) {
  try {
    const collection = await Collection.create({
      user: req.user._id,
      name: req.body.name,
      description: req.body.description !== undefined ? req.body.description : null
    });
    return sendSuccess(res, 201, 'Collection created successfully', { collection });
  } catch (err) {
    return next(err);
  }
}

async function getCollections(req, res, next) {
  try {
    const filter =
      req.user.role === 'admin' || req.user.role === 'moderator'
        ? {}
        : { user: req.user._id };

    const collections = await Collection.find(filter)
      .populate('user', 'name')
      .sort({ createdAt: -1 });
    return sendSuccess(res, 200, 'Collections retrieved successfully', { collections });
  } catch (err) {
    return next(err);
  }
}

async function getCollectionById(req, res, next) {
  try {
    const collection = await Collection.findById(req.params.id)
      .populate('user', 'name')
      .populate({
        path: 'recipes',
        populate: { path: 'author', select: 'name' }
      });

    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (
      String(collection.user._id) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to view this collection', 403));
    }

    return sendSuccess(res, 200, 'Collection retrieved successfully', { collection });
  } catch (err) {
    return next(err);
  }
}

async function updateCollection(req, res, next) {
  try {
    const existing = await Collection.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Collection not found', 404));
    }

    if (String(existing.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to update this collection', 403));
    }

    if (req.body.name !== undefined) existing.name = req.body.name;
    if (req.body.description !== undefined) existing.description = req.body.description;
    await existing.save();

    return sendSuccess(res, 200, 'Collection updated successfully', { collection: existing });
  } catch (err) {
    return next(err);
  }
}

async function deleteCollection(req, res, next) {
  try {
    const existing = await Collection.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Collection not found', 404));
    }

    if (String(existing.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to delete this collection', 403));
    }

    await Collection.findByIdAndDelete(existing._id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function addRecipeToCollection(req, res, next) {
  try {
    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (String(collection.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to modify this collection', 403));
    }

    const recipe = await Recipe.findById(req.body.recipeId);
    if (!recipe) {
      return next(new AppError('Recipe not found', 404));
    }

    const alreadySaved = collection.recipes.some((r) => String(r) === String(recipe._id));
    if (alreadySaved) {
      return next(new AppError('Recipe is already in this collection', 409));
    }

    collection.recipes.push(recipe._id);
    await collection.save();

    return sendSuccess(res, 201, 'Recipe saved to collection successfully', { collection });
  } catch (err) {
    return next(err);
  }
}

async function getCollectionRecipes(req, res, next) {
  try {
    const collection = await Collection.findById(req.params.id).populate({
      path: 'recipes',
      populate: { path: 'author', select: 'name' }
    });

    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (
      String(collection.user) !== String(req.user._id) &&
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator'
    ) {
      return next(new AppError('You do not have permission to view this collection', 403));
    }

    return sendSuccess(res, 200, 'Collection recipes retrieved successfully', {
      collectionId: collection._id,
      recipes: collection.recipes
    });
  } catch (err) {
    return next(err);
  }
}

async function removeRecipeFromCollection(req, res, next) {
  try {
    const collection = await Collection.findById(req.params.id);
    if (!collection) {
      return next(new AppError('Collection not found', 404));
    }

    if (String(collection.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return next(new AppError('You do not have permission to modify this collection', 403));
    }

    const beforeLen = collection.recipes.length;
    collection.recipes = collection.recipes.filter((r) => String(r) !== req.params.recipeId);
    if (collection.recipes.length === beforeLen) {
      return next(new AppError('Recipe is not in this collection', 404));
    }

    await collection.save();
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
