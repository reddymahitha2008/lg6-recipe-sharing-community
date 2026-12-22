const mongoose = require('mongoose');
const config = require('../config/env');

async function connectMongo(customUri = null) {
  const uri = customUri || config.mongoUri;
  if (!uri) {
    throw new Error('MONGO_URI is not configured');
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectMongo() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectMongo,
  disconnectMongo
};
