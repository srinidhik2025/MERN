const { v4: uuidv4 } = require('uuid');

/**
 * Lightweight API Gateway middleware providing correlation IDs,
 * gateway version headers, and response latency metrics.
 */
function apiGatewayMiddleware(req, res, next) {
  const requestId = req.headers['x-request-id'] || uuidv4();
  const start = Date.now();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-API-Gateway', 'SkillSwap-Gateway/1.0');

  const originalEnd = res.end;
  res.end = function (...args) {
    if (!res.headersSent) {
      res.setHeader('X-Response-Time', `${Date.now() - start}ms`);
    }
    return originalEnd.apply(this, args);
  };

  next();
}

module.exports = { apiGatewayMiddleware };
