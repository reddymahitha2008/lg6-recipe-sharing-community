const User = require('../models/User');
const { Recipe } = require('../models/Recipe');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

async function getAllUsers(req, res, next) {
  try {
    const users = await User.find().select('name email role createdAt updatedAt').sort({ createdAt: 1 });
    return sendSuccess(res, 200, 'Users retrieved successfully', { users });
  } catch (err) {
    return next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const userId = req.params.id;
    if (
      req.user.role !== 'admin' &&
      req.user.role !== 'moderator' &&
      String(req.user._id) !== userId
    ) {
      return next(new AppError('You do not have permission to view this user profile', 403));
    }

    const user = await User.findById(userId).select('name email role createdAt updatedAt');
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    return sendSuccess(res, 200, 'User retrieved successfully', { user });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const targetId = req.params.id;
    const targetUser = await User.findById(targetId).select('name email role');
    if (!targetUser) {
      return next(new AppError('User not found', 404));
    }

    const isSelf = String(req.user._id) === targetId;
    const isAdmin = req.user.role === 'admin';
    const isModerator = req.user.role === 'moderator';

    if (!isAdmin && !isSelf) {
      return next(new AppError('You do not have permission to update this user', 403));
    }

    if (isModerator && targetUser.role === 'admin') {
      return next(new AppError('Moderators cannot manage administrator accounts', 403));
    }

    if (req.body.role !== undefined && !isAdmin) {
      return next(new AppError('Only administrators can modify user roles', 403));
    }

    // Explicit field picking prevents mass assignment
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.email !== undefined) updates.email = req.body.email;
    if (isAdmin && req.body.role !== undefined) updates.role = req.body.role;

    const updated = await User.findByIdAndUpdate(targetId, updates, {
      new: true,
      runValidators: true
    }).select('name email role createdAt updatedAt');

    return sendSuccess(res, 200, 'User updated successfully', { user: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const targetId = req.params.id;
    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return next(new AppError('User not found', 404));
    }

    if (req.user.role !== 'admin' && String(req.user._id) !== targetId) {
      return next(new AppError('You do not have permission to delete this user', 403));
    }

    if (req.user.role === 'moderator' && targetUser.role === 'admin') {
      return next(new AppError('Moderators cannot delete administrator accounts', 403));
    }

    await User.findByIdAndDelete(targetId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function getUserRecipes(req, res, next) {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId).select('name');
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const recipes = await Recipe.find({ author: userId })
      .populate('author', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'User recipes retrieved successfully', {
      user,
      recipes
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getUserRecipes
};
