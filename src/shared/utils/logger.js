const fs = require('fs/promises');
const path = require('path');

const LOG_DIR = path.resolve(process.cwd(), 'logs');
const APP_LOG_PATH = path.join(LOG_DIR, 'app.log');
const ERROR_LOG_PATH = path.join(LOG_DIR, 'error.log');

let logDirReady = false;

async function ensureLogDir() {
  if (!logDirReady) {
    await fs.mkdir(LOG_DIR, { recursive: true });
    logDirReady = true;
  }
}

/**
 * Append a formatted log line asynchronously without blocking the event loop.
 * @param {string} filePath
 * @param {string} level
 * @param {string} message
 * @param {object} [meta]
 */
async function writeLog(filePath, level, message, meta = null) {
  try {
    await ensureLogDir();
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
    const line = `[${timestamp}] [${level}] ${message}${metaStr}\n`;
    await fs.appendFile(filePath, line, 'utf8');
  } catch (err) {
    // Fallback to stderr if log file write fails, never crash the server
    console.error('Logger write failed:', err.message);
  }
}

async function logInfo(message, meta = null) {
  await writeLog(APP_LOG_PATH, 'INFO', message, meta);
}

async function logError(message, meta = null) {
  await writeLog(ERROR_LOG_PATH, 'ERROR', message, meta);
  await writeLog(APP_LOG_PATH, 'ERROR', message, meta);
}

module.exports = {
  logInfo,
  logError,
  APP_LOG_PATH,
  ERROR_LOG_PATH
};
