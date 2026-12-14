const User = require('../models/User');
const Skill = require('../models/Skill');
const Review = require('../models/Review');
const cache = require('../config/redis');
const storageService = require('../services/storageService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex } = require('../utils/sanitize');
const { recordAudit } = require('../utils/auditLogger');

exports.updateProfile = async (req, res) => {
  const allowedFields = [
    'fullName',
    'bio',
    'college',
    'location',
    'experienceLevel',
    'availability',
    'learningGoals',
    'skillsToTeach',
    'skillsToLearn',
    'notificationPreferences',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true });
  await cache.delPattern('matches:');

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'PROFILE_UPDATED',
    entityType: 'user',
    entityId: req.user._id,
    description: 'User updated profile information',
    req,
  });

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user: user.toSafeObject() },
  });
};

exports.uploadAvatar = async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file', 400, 'FILE_REQUIRED');
  }
  if (!req.file.mimetype.startsWith('image/')) {
    throw new AppError('Avatar must be an image (JPG, PNG, or WEBP)', 400, 'INVALID_AVATAR_TYPE');
  }

  const stored = await storageService.storeFile(req.file, {
    folder: 'skillswap/avatars',
    resourceType: 'image',
  });

  if (req.user.avatar?.publicId) {
    await storageService.deleteStoredFile({
      publicId: req.user.avatar.publicId,
      resourceType: 'image',
    });
  }

  req.user.avatar = { url: stored.fileUrl, publicId: stored.publicId };
  await req.user.save();

  return sendSuccess(res, {
    message: 'Profile picture updated',
    data: { user: req.user.toSafeObject() },
  });
};

exports.getUserProfile = async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash -resetPasswordToken -resetPasswordExpires');
  if (!user || user.isBanned) {
    throw new AppError('User profile not found', 404, 'USER_NOT_FOUND');
  }

  const [skills, reviews] = await Promise.all([
    Skill.find({ owner: user._id, isApproved: true }).sort({ createdAt: -1 }),
    Review.find({ reviewee: user._id })
      .populate('reviewer', 'fullName avatar college')
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  return sendSuccess(res, {
    message: 'User profile retrieved',
    data: { user, skills, reviews },
  });
};

exports.listUsers = async (req, res) => {
  const { q = '', location = '', experienceLevel = '', page = 1, limit = 12 } = req.query;
  const filter = { isActive: true, isBanned: false };

  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { fullName: rx },
      { college: rx },
      { bio: rx },
      { 'skillsToTeach.name': rx },
      { 'skillsToLearn.name': rx },
    ];
  }
  if (location) {
    filter.location = new RegExp(escapeRegex(location), 'i');
  }
  if (experienceLevel) {
    filter.experienceLevel = experienceLevel;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash -resetPasswordToken -resetPasswordExpires')
      .sort({ averageRating: -1, completedExchangesCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Users retrieved',
    data: { users },
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
};
