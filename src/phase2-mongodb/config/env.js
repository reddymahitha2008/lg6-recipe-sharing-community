const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/recipe_sharing_community',
  adminName: process.env.ADMIN_NAME || 'Platform Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@recipecommunity.local',
  adminPassword: process.env.ADMIN_PASSWORD
};
