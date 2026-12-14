const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

function extractToken(req) {
  if (req.cookies && req.cookies[env.cookieName]) {
    return req.cookies[env.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      const code = err.name === 'TokenExpiredError' ? 'SESSION_EXPIRED' : 'INVALID_TOKEN';
      return next(new AppError('Session invalid or expired. Please log in again.', 401, code));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError('User account no longer exists', 401, 'USER_NOT_FOUND'));
    }
    if (user.isBanned || !user.isActive) {
      return next(new AppError('Account is suspended or deactivated', 403, 'ACCOUNT_RESTRICTED'));
    }

    req.user = user;
    // Softly update lastActiveAt without blocking response
    User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } }).catch(() => {});
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (user && !user.isBanned && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('Insufficient permissions for this resource', 403, 'FORBIDDEN')
      );
    }
    return next();
  };
}

module.exports = {
  protect,
  optionalAuth,
  requireRole,
  extractToken,
};
