const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../../shared/utils/errors');

const SALT_ROUNDS = 10;

async function register({ name, email, password, role }) {
  if (role && role !== 'cook') {
    throw new AppError('Public registration is only permitted for the cook role', 403);
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const created = await User.create({
    name,
    email,
    password: hashedPassword,
    role: 'cook'
  });

  const user = {
    _id: created._id,
    name: created.name,
    email: created.email,
    role: created.role,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt
  };

  const token = signToken(user);
  return { user, token };
}

async function login({ email, password }) {
  const userWithPass = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!userWithPass) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, userWithPass.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = {
    _id: userWithPass._id,
    name: userWithPass.name,
    email: userWithPass.email,
    role: userWithPass.role,
    createdAt: userWithPass.createdAt,
    updatedAt: userWithPass.updatedAt
  };

  const token = signToken(user);
  return { user, token };
}

function signToken(user) {
  if (!config.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured', 500);
  }
  return jwt.sign(
    { userId: String(user._id), role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

module.exports = {
  register,
  login,
  signToken
};
