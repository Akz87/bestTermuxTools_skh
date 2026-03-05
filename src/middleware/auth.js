/**
 * i-Sultan OS — Authentication Middleware
 *
 * Protects dashboard and API endpoints.
 * In production, this validates JWT tokens or session cookies.
 * For the prototype, it uses a simple API key header.
 */

const config = require('../config');
const { createLogger } = require('../utils/logger');
const log = createLogger('AUTH');

const API_KEY = process.env.ISULTAN_API_KEY || 'dev-key-change-in-production';

/**
 * Middleware: require API key in x-api-key header.
 * In development mode, allows requests without a key.
 */
function requireAuth(req, res, next) {
  if (config.env === 'development') {
    return next();
  }

  const key = req.headers['x-api-key'];
  if (!key || key !== API_KEY) {
    log.warn(`Unauthorized request: ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Unauthorized — provide x-api-key header' });
  }

  next();
}

module.exports = { requireAuth };
