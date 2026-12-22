const app = require('./app');
const config = require('./config/env');
const { connectMongo, disconnectMongo } = require('./database/connection');
const { logInfo, logError } = require('../shared/utils/logger');

async function start() {
  try {
    await connectMongo();
    console.log('Connected to MongoDB');

    const server = app.listen(config.port, () => {
      const msg = `Phase 2 (MongoDB) server listening on port ${config.port}`;
      console.log(msg);
      logInfo(msg);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectMongo();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start Phase 2 (MongoDB) server:', err.message);
    await logError('Phase 2 startup failure', { error: err.message });
    process.exit(1);
  }
}

start();
