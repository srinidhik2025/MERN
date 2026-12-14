const matchingService = require('../services/matchingService');
const aiService = require('../services/aiService');
const { sendSuccess } = require('../utils/apiResponse');

exports.getMatches = async (req, res) => {
  const mutualOnly = req.query.mutualOnly === 'true';
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const matches = await matchingService.findMatchesForUser(req.user._id, {
    limit,
    mutualOnly,
  });

  return sendSuccess(res, {
    message: 'Skill matches computed',
    data: { matches },
    meta: { total: matches.length, mutualCount: matches.filter((m) => m.isMutualMatch).length },
  });
};

exports.getPartnerAdvice = async (req, res) => {
  const matches = await matchingService.findMatchesForUser(req.user._id, { limit: 5 });
  const advice = await aiService.recommendPartnersWithAI({ user: req.user, matches });

  return sendSuccess(res, {
    message: 'Partner recommendations generated',
    data: {
      matches,
      aiAdvice: advice.text,
      provider: advice.provider,
    },
  });
};
