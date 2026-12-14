const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/auditLogger');

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, email: user.email },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, getCookieOptions());
}

exports.register = async (req, res) => {
  const {
    fullName,
    email,
    password,
    college = '',
    location = '',
    bio = '',
    experienceLevel = 'Intermediate',
    skillsToTeach = [],
    skillsToLearn = [],
  } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);

  const user = await User.create({
    fullName,
    email: email.toLowerCase(),
    passwordHash,
    role: 'member',
    college,
    location,
    bio,
    experienceLevel,
    skillsToTeach,
    skillsToLearn,
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAudit({
    userId: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    entityType: 'user',
    entityId: user._id,
    description: `${user.email} registered`,
    req,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { user: user.toSafeObject() },
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isBanned || !user.isActive) {
    throw new AppError('Account is suspended or inactive', 403, 'ACCOUNT_RESTRICTED');
  }

  user.lastActiveAt = new Date();
  await user.save();

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAudit({
    userId: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user._id,
    description: `${user.email} logged in`,
    req,
  });

  return sendSuccess(res, {
    message: 'Login successful',
    data: { user: user.toSafeObject() },
  });
};

exports.logout = async (req, res) => {
  if (req.user) {
    await recordAudit({
      userId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user._id,
      description: `${req.user.email} logged out`,
      req,
    });
  }

  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  });

  return sendSuccess(res, { message: 'Logged out successfully' });
};

exports.me = async (req, res) => {
  return sendSuccess(res, {
    message: 'Authenticated user retrieved',
    data: { user: req.user.toSafeObject() },
  });
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    // Do not leak email existence
    return sendSuccess(res, {
      message: 'If an account matches that email, password reset instructions have been generated.',
      data: { resetRequested: true },
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await recordAudit({
    userId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'user',
    entityId: user._id,
    description: `Password reset initiated for ${user.email}`,
    req,
  });

  return sendSuccess(res, {
    message: 'Password reset token generated. Valid for 30 minutes.',
    data: {
      resetRequested: true,
      ...(env.isProd ? {} : { devResetToken: rawToken }),
    },
  });
};

exports.resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +passwordHash');

  if (!user) {
    throw new AppError('Reset token is invalid or has expired', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  await recordAudit({
    userId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_COMPLETED',
    entityType: 'user',
    entityId: user._id,
    description: `Password reset completed for ${user.email}`,
    req,
  });

  return sendSuccess(res, { message: 'Password updated successfully. You can now log in.' });
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();

  await recordAudit({
    userId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'user',
    entityId: user._id,
    description: `Password changed by ${user.email}`,
    req,
  });

  return sendSuccess(res, { message: 'Password changed successfully' });
};
