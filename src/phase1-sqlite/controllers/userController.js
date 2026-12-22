const UserModel = require('../models/userModel');
const RecipeModel = require('../models/recipeModel');
const AppError = require('../../shared/utils/errors');
const { sendSuccess } = require('../../shared/utils/response');

function getAllUsers(req, res, next) {
  try {
    const users = UserModel.findAll();
    return sendSuccess(res, 200, 'Users retrieved successfully', { users });
  } catch (err) {
    return next(err);
  }
}

function getUserById(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (req.user.role !== 'admin' && req.user.role !== 'moderator' && req.user.id !== userId) {
      return next(new AppError('You do not have permission to view this user profile', 403));
    }

    const user = UserModel.findById(userId);
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    return sendSuccess(res, 200, 'User retrieved successfully', { user });
  } catch (err) {
    return next(err);
  }
}

function updateUser(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const targetUser = UserModel.findById(targetId);
    if (!targetUser) {
      return next(new AppError('User not found', 404));
    }

    const isSelf = req.user.id === targetId;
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

    const updated = UserModel.update(targetId, {
      name: req.body.name,
      email: req.body.email,
      role: isAdmin ? req.body.role : undefined
    });

    return sendSuccess(res, 200, 'User updated successfully', { user: updated });
  } catch (err) {
    return next(err);
  }
}

function deleteUser(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const targetUser = UserModel.findById(targetId);
    if (!targetUser) {
      return next(new AppError('User not found', 404));
    }

    if (req.user.role !== 'admin' && req.user.id !== targetId) {
      return next(new AppError('You do not have permission to delete this user', 403));
    }

    if (req.user.role === 'moderator' && targetUser.role === 'admin') {
      return next(new AppError('Moderators cannot delete administrator accounts', 403));
    }

    UserModel.delete(targetId);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

function getUserRecipes(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const user = UserModel.findById(userId);
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    const recipes = RecipeModel.findByUserId(userId);
    return sendSuccess(res, 200, 'User recipes retrieved successfully', {
      user: { id: user.id, name: user.name },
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
