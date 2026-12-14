const Skill = require('../models/Skill');
const LearningResource = require('../models/LearningResource');
const aiService = require('../services/aiService');
const matchingService = require('../services/matchingService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

exports.recommendSkills = async (req, res) => {
  const availableSkills = await Skill.find({ isApproved: true }).limit(30).lean();
  const result = await aiService.recommendSkills({ user: req.user, availableSkills });

  return sendSuccess(res, {
    message: 'AI skill recommendations generated',
    data: { recommendations: result.text, provider: result.provider },
  });
};

exports.generateLearningPath = async (req, res) => {
  const { skill, level = 'Beginner', weeks = 4, goal = '' } = req.body;
  const result = await aiService.generateLearningPath({ skill, level, weeks, goal });

  return sendSuccess(res, {
    message: 'AI learning path generated',
    data: { learningPath: result.text, provider: result.provider },
  });
};

exports.generateObjectives = async (req, res) => {
  const { skill, level = 'Intermediate' } = req.body;
  const result = await aiService.generateLearningObjectives({ skill, level });

  return sendSuccess(res, {
    message: 'AI learning objectives generated',
    data: { objectives: result.text, provider: result.provider },
  });
};

exports.summarizeResource = async (req, res) => {
  const { resourceId, rawText = '', title = 'Learning Material' } = req.body;
  let content = rawText;
  let docTitle = title;

  if (resourceId) {
    const resource = await LearningResource.findById(resourceId).select('+extractedText');
    if (!resource) {
      throw new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND');
    }
    const allowed =
      String(resource.uploader) === String(req.user._id) ||
      resource.visibility === 'public' ||
      (resource.visibility === 'shared' && resource.sharedWith.some((id) => String(id) === String(req.user._id))) ||
      req.user.role === 'admin';
    if (!allowed) {
      throw new AppError('Access denied for this resource', 403, 'FORBIDDEN');
    }
    docTitle = resource.title;
    content = resource.extractedText || resource.description || resource.title;
  }

  if (!content) {
    throw new AppError('Please provide a resourceId or text content to summarize', 400, 'CONTENT_REQUIRED');
  }

  const result = await aiService.summarizeResource({ title: docTitle, content });
  return sendSuccess(res, {
    message: 'Resource summary generated',
    data: { summary: result.text, title: docTitle, provider: result.provider },
  });
};

exports.generateSkillDescription = async (req, res) => {
  const { title, category = 'Programming & Tech', proficiency = 'Intermediate', type = 'teach' } = req.body;
  const result = await aiService.generateSkillDescription({ title, category, proficiency, type });

  return sendSuccess(res, {
    message: 'Skill description generated',
    data: { description: result.text, provider: result.provider },
  });
};

exports.askAssistant = async (req, res) => {
  const { question, context = '' } = req.body;
  const result = await aiService.answerLearningQuestion({ question, context });

  return sendSuccess(res, {
    message: 'AI tutor response generated',
    data: { answer: result.text, provider: result.provider },
  });
};

exports.recommendPartners = async (req, res) => {
  const matches = await matchingService.findMatchesForUser(req.user._id, { limit: 5 });
  const result = await aiService.recommendPartnersWithAI({ user: req.user, matches });

  return sendSuccess(res, {
    message: 'AI learning partner recommendations generated',
    data: { advice: result.text, matches, provider: result.provider },
  });
};
