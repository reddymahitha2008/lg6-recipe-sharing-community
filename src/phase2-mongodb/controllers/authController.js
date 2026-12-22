const authService = require('../services/authService');
const { sendSuccess } = require('../../shared/utils/response');

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const result = await authService.register({ name, email, password, role });
    return sendSuccess(res, 201, 'User registered successfully', result);
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });
    return sendSuccess(res, 200, 'Login successful', result);
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    return sendSuccess(res, 200, 'Authenticated user retrieved successfully', {
      user: req.user
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe
};
