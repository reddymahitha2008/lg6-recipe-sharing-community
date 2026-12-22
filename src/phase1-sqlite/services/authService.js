const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const UserModel = require('../models/userModel');
const AppError = require('../../shared/utils/errors');

const SALT_ROUNDS = 10;

async function register({ name, email, password, role }) {
  if (role && role !== 'cook') {
    throw new AppError('Public registration is only permitted for the cook role', 403);
  }

  const existing = UserModel.findByEmailWithPassword(email);
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = UserModel.create({
    name,
    email,
    passwordHash,
    role: 'cook'
  });

  const token = signToken(user);
  return { user, token };
}

async function login({ email, password }) {
  const userWithHash = UserModel.findByEmailWithPassword(email);
  if (!userWithHash) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, userWithHash.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = {
    id: userWithHash.id,
    name: userWithHash.name,
    email: userWithHash.email,
    role: userWithHash.role,
    created_at: userWithHash.created_at,
    updated_at: userWithHash.updated_at
  };

  const token = signToken(user);
  return { user, token };
}

function signToken(user) {
  if (!config.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured', 500);
  }
  return jwt.sign(
    { userId: user.id, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

module.exports = {
  register,
  login,
  signToken
};
