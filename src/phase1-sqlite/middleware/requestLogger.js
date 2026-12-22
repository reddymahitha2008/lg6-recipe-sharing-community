const morgan = require('morgan');
const { logInfo } = require('../../shared/utils/logger');

const stream = {
  write: (message) => {
    // Fire-and-forget asynchronous file logging
    logInfo(message.trim());
  }
};

const requestLogger = morgan(':method :url :status :res[content-length] - :response-time ms', {
  stream
});

module.exports = requestLogger;
