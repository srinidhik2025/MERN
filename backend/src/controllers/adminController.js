const User = require('../models/User');
const Skill = require('../models/Skill');
const SkillExchange = require('../models/SkillExchange');
const ExchangeRequest = require('../models/ExchangeRequest');
const LearningSession = require('../models/LearningSession');
const LearningResource = require('../models/LearningResource');
const Activity = require('../models/Activity');
const Report = require('../models/Report');
const cache = require('../config/redis');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/auditLogger');

exports.createReport = async (req, res) => {
  const { targetType, targetId, reason, details = '' } = req.body;
  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'REPORT_SUBMITTED',
    entityType: 'report',
    entityId: report._id,
    description: `Submitted report on ${targetType}:${targetId}`,
    req,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Report submitted to moderators',
    data: { report },
  });
};

exports.getAdminOverview = async (req, res) => {
  const [
    totalUsers,
    bannedUsers,
    totalSkills,
    pendingSkills,
    totalExchanges,
    activeExchanges,
    completedExchanges,
    totalSessions,
    totalResources,
    openReports,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isBanned: true }),
    Skill.countDocuments(),
    Skill.countDocuments({ isApproved: false }),
    SkillExchange.countDocuments(),
    SkillExchange.countDocuments({ status: 'active' }),
    SkillExchange.countDocuments({ status: 'completed' }),
    LearningSession.countDocuments(),
    LearningResource.countDocuments(),
    Report.countDocuments({ status: { $in: ['open', 'investigating'] } }),
  ]);

  return sendSuccess(res, {
    message: 'Admin overview retrieved',
    data: {
      stats: {
        totalUsers,
        bannedUsers,
        totalSkills,
        pendingSkills,
        totalExchanges,
        activeExchanges,
        completedExchanges,
        totalSessions,
        totalResources,
        openReports,
      },
    },
  });
};

exports.listAllUsers = async (req, res) => {
  const users = await User.find()
    .select('-passwordHash -resetPasswordToken -resetPasswordExpires')
    .sort({ createdAt: -1 })
    .limit(100);

  return sendSuccess(res, {
    message: 'All users retrieved',
    data: { users },
  });
};

exports.updateUserStatus = async (req, res) => {
  const { role, isBanned, isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (String(user._id) === String(req.user._id) && isBanned === true) {
    throw new AppError('Admins cannot ban themselves', 400, 'SELF_BAN_BLOCKED');
  }

  if (role && ['member', 'admin'].includes(role)) user.role = role;
  if (typeof isBanned === 'boolean') user.isBanned = isBanned;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  await user.save();

  await recordAudit({
    userId: req.user._id,
    actorRole: 'admin',
    action: 'ADMIN_USER_UPDATED',
    entityType: 'user',
    entityId: user._id,
    description: `Admin updated user ${user.email} (role=${user.role}, banned=${user.isBanned}, active=${user.isActive})`,
    req,
  });

  return sendSuccess(res, {
    message: 'User status updated',
    data: { user: user.toSafeObject() },
  });
};

exports.listAllSkills = async (req, res) => {
  const skills = await Skill.find()
    .populate('owner', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(150);

  return sendSuccess(res, {
    message: 'All skills retrieved',
    data: { skills },
  });
};

exports.moderateSkill = async (req, res) => {
  const { isApproved } = req.body;
  const skill = await Skill.findByIdAndUpdate(
    req.params.id,
    { $set: { isApproved: Boolean(isApproved) } },
    { new: true }
  );
  if (!skill) {
    throw new AppError('Skill not found', 404, 'SKILL_NOT_FOUND');
  }

  await cache.delPattern('skills:');
  await recordAudit({
    userId: req.user._id,
    actorRole: 'admin',
    action: 'ADMIN_SKILL_MODERATED',
    entityType: 'skill',
    entityId: skill._id,
    description: `Admin set skill "${skill.title}" isApproved=${skill.isApproved}`,
    req,
  });

  return sendSuccess(res, {
    message: 'Skill moderation updated',
    data: { skill },
  });
};

exports.listReports = async (req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'fullName email')
    .populate('reviewedBy', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(100);

  return sendSuccess(res, {
    message: 'Reports retrieved',
    data: { reports },
  });
};

exports.resolveReport = async (req, res) => {
  const { status, resolutionNotes = '' } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        status,
        resolutionNotes,
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  );
  if (!report) {
    throw new AppError('Report not found', 404, 'REPORT_NOT_FOUND');
  }

  await recordAudit({
    userId: req.user._id,
    actorRole: 'admin',
    action: 'ADMIN_REPORT_RESOLVED',
    entityType: 'report',
    entityId: report._id,
    description: `Admin updated report status to ${status}`,
    req,
  });

  return sendSuccess(res, {
    message: 'Report updated',
    data: { report },
  });
};

exports.listExchangesAdmin = async (req, res) => {
  const exchanges = await SkillExchange.find()
    .populate('initiator', 'fullName email')
    .populate('partner', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(100);

  const requests = await ExchangeRequest.find()
    .populate('sender', 'fullName email')
    .populate('recipient', 'fullName email')
    .sort({ createdAt: -1 })
    .limit(50);

  return sendSuccess(res, {
    message: 'Exchanges monitoring data retrieved',
    data: { exchanges, requests },
  });
};

exports.listActivityLogs = async (req, res) => {
  const { actorRole = '' } = req.query;
  const filter = {};
  if (actorRole) filter.actorRole = actorRole;

  const logs = await Activity.find(filter)
    .populate('user', 'fullName email role')
    .sort({ createdAt: -1 })
    .limit(150);

  return sendSuccess(res, {
    message: 'Activity and audit logs retrieved',
    data: { logs },
  });
};
