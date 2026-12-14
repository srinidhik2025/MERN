const User = require('../models/User');
const Skill = require('../models/Skill');
const SkillExchange = require('../models/SkillExchange');
const ExchangeRequest = require('../models/ExchangeRequest');
const LearningSession = require('../models/LearningSession');
const LearningResource = require('../models/LearningResource');
const cache = require('../config/redis');
const { sendSuccess } = require('../utils/apiResponse');

exports.getPublicStats = async (req, res) => {
  const cached = await cache.get('analytics:public');
  if (cached) {
    return sendSuccess(res, { message: 'Platform statistics retrieved', data: cached });
  }

  const [totalUsers, totalSkills, completedExchanges, totalSessions, popularCategories, featuredProviders] =
    await Promise.all([
      User.countDocuments({ isActive: true, isBanned: false }),
      Skill.countDocuments({ isApproved: true }),
      SkillExchange.countDocuments({ status: 'completed' }),
      LearningSession.countDocuments(),
      Skill.aggregate([
        { $match: { isApproved: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      User.find({ isActive: true, isBanned: false })
        .select('fullName avatar bio college location experienceLevel averageRating reviewCount skillsToTeach skillsToLearn')
        .sort({ averageRating: -1, completedExchangesCount: -1 })
        .limit(6)
        .lean(),
    ]);

  const data = {
    totalUsers,
    totalSkills,
    completedExchanges,
    totalSessions,
    popularCategories: popularCategories.map((c) => ({ category: c._id, count: c.count })),
    featuredProviders,
  };

  await cache.set('analytics:public', data, 60);
  return sendSuccess(res, { message: 'Platform statistics retrieved', data });
};

exports.getDashboardAnalytics = async (req, res) => {
  const userId = req.user._id;
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const [
    totalUsers,
    activeUsers,
    availableSkills,
    totalExchanges,
    completedExchanges,
    upcomingSessions,
    pendingRequests,
    popularSkills,
    monthlySessions,
    monthlyExchanges,
    myStats,
  ] = await Promise.all([
    User.countDocuments({ isBanned: false }),
    User.countDocuments({ isActive: true, isBanned: false, lastActiveAt: { $gte: sevenDaysAgo } }),
    Skill.countDocuments({ isApproved: true }),
    SkillExchange.countDocuments(),
    SkillExchange.countDocuments({ status: 'completed' }),
    LearningSession.countDocuments({
      scheduledAt: { $gte: new Date() },
      status: { $in: ['scheduled', 'rescheduled'] },
    }),
    ExchangeRequest.countDocuments({ status: 'pending' }),
    Skill.aggregate([
      { $match: { isApproved: true } },
      { $group: { _id: '$title', count: { $sum: 1 }, views: { $sum: '$views' } } },
      { $sort: { count: -1, views: -1 } },
      { $limit: 8 },
    ]),
    LearningSession.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    SkillExchange.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          exchanges: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Promise.all([
      Skill.countDocuments({ owner: userId }),
      SkillExchange.countDocuments({ participants: userId, status: 'active' }),
      SkillExchange.countDocuments({ participants: userId, status: 'completed' }),
      LearningSession.countDocuments({
        $or: [{ organizer: userId }, { participant: userId }],
        scheduledAt: { $gte: new Date() },
        status: { $in: ['scheduled', 'rescheduled'] },
      }),
      LearningSession.countDocuments({
        $or: [{ organizer: userId }, { participant: userId }],
        status: 'completed',
      }),
      ExchangeRequest.countDocuments({ recipient: userId, status: 'pending' }),
      LearningResource.countDocuments({ uploader: userId }),
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = new Map();
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    monthlyMap.set(key, {
      label: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
      sessions: 0,
      exchanges: 0,
    });
  }
  for (const s of monthlySessions) {
    const key = `${s._id.year}-${s._id.month}`;
    if (monthlyMap.has(key)) monthlyMap.get(key).sessions = s.sessions;
  }
  for (const e of monthlyExchanges) {
    const key = `${e._id.year}-${e._id.month}`;
    if (monthlyMap.has(key)) monthlyMap.get(key).exchanges = e.exchanges;
  }

  return sendSuccess(res, {
    message: 'Analytics retrieved',
    data: {
      platform: {
        totalUsers,
        activeUsers,
        availableSkills,
        totalExchanges,
        completedExchanges,
        upcomingSessions,
        pendingRequests,
      },
      popularSkills: popularSkills.map((s) => ({
        name: s._id,
        count: s.count,
        views: s.views,
      })),
      monthlyActivity: Array.from(monthlyMap.values()),
      personal: {
        mySkillsCount: myStats[0],
        activeExchanges: myStats[1],
        completedExchanges: myStats[2],
        upcomingSessions: myStats[3],
        completedSessions: myStats[4],
        incomingRequests: myStats[5],
        uploadedResources: myStats[6],
      },
    },
  });
};
