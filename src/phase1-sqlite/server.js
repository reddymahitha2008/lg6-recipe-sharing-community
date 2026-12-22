const app = require('./app');
const config = require('./config/env');
const { getDb, closeDb } = require('./database/connection');
const { logInfo } = require('../shared/utils/logger');

getDb();

const server = app.listen(config.port, () => {
  const msg = `Phase 1 (SQLite) server listening on port ${config.port}`;
  console.log(msg);
  logInfo(msg);
});

function shutdown() {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
