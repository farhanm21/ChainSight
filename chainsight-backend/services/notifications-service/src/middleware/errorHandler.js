const { logger } = require('../utils/logger');
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  logger.error(`${req.method} ${req.path} → ${status}: ${err.message}`);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
}
module.exports = { errorHandler };
