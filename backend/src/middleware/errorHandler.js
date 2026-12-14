const logger = require('../config/logger');
const { sendError } = require('../utils/apiResponse');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'INTERNAL_ERROR';
  let details = err.details || null;

  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File size exceeds the maximum 5 MB limit';
    code = 'FILE_TOO_LARGE';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    code = 'MONGOOSE_VALIDATION_ERROR';
    details = Object.values(err.errors || {}).map((e) => ({
      path: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = `Duplicate value for ${fields.join(', ') || 'unique field'}`;
    code = 'DUPLICATE_KEY';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
    code = 'INVALID_ID';
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      error: err.message,
      stack: err.stack,
    });
  }

  return sendError(res, {
    statusCode,
    message,
    code,
    details,
  });
}

module.exports = { asyncHandler, notFoundHandler, errorHandler };
