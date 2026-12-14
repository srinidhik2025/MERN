const Skill = require('../models/Skill');
const Review = require('../models/Review');
const cache = require('../config/redis');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex } = require('../utils/sanitize');
const { recordAudit } = require('../utils/auditLogger');

exports.listSkills = async (req, res) => {
  const {
    q = '',
    category = '',
    type = '',
    proficiency = '',
    location = '',
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const cacheKey = `skills:list:${JSON.stringify({ q, category, type, proficiency, location, sort, page, limit })}`;
  const cached = await cache.get(cacheKey);
  if (cached) {
    return sendSuccess(res, {
      message: 'Skills retrieved (cached)',
      data: cached.data,
      meta: cached.meta,
    });
  }

  const filter = { isApproved: true };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { tags: rx }];
  }
  if (category && category !== 'All') filter.category = category;
  if (type && ['teach', 'learn'].includes(type)) filter.type = type;
  if (proficiency && proficiency !== 'All') filter.proficiency = proficiency;
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');

  const sortMap = {
    newest: { createdAt: -1 },
    popular: { views: -1, createdAt: -1 },
    title: { title: 1 },
  };
  const sortObj = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [skills, total] = await Promise.all([
    Skill.find(filter)
      .populate('owner', 'fullName avatar college location averageRating reviewCount experienceLevel availability')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Skill.countDocuments(filter),
  ]);

  const payload = {
    data: { skills },
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };

  await cache.set(cacheKey, payload, 45);
  return sendSuccess(res, { message: 'Skills retrieved', ...payload });
};

exports.getCategories = async (req, res) => {
  const counts = await Skill.aggregate([
    { $match: { isApproved: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const categories = Skill.CATEGORIES.map((name) => {
    const found = counts.find((c) => c._id === name);
    return { name, count: found ? found.count : 0 };
  });

  return sendSuccess(res, {
    message: 'Skill categories retrieved',
    data: { categories },
  });
};

exports.getMySkills = async (req, res) => {
  const skills = await Skill.find({ owner: req.user._id }).sort({ createdAt: -1 });
  return sendSuccess(res, {
    message: 'My skills retrieved',
    data: { skills },
  });
};

exports.getSkillById = async (req, res) => {
  const skill = await Skill.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  ).populate('owner', 'fullName email avatar bio college location experienceLevel availability averageRating reviewCount skillsToTeach skillsToLearn');

  if (!skill) {
    throw new AppError('Skill not found', 404, 'SKILL_NOT_FOUND');
  }

  const [ownerSkills, reviews] = await Promise.all([
    Skill.find({ owner: skill.owner._id, _id: { $ne: skill._id }, isApproved: true }).limit(6),
    Review.find({ reviewee: skill.owner._id })
      .populate('reviewer', 'fullName avatar')
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  return sendSuccess(res, {
    message: 'Skill details retrieved',
    data: { skill, ownerSkills, reviews },
  });
};

exports.createSkill = async (req, res) => {
  const { title, category, type, proficiency, description, tags = [], location, mode = 'both' } = req.body;

  const skill = await Skill.create({
    owner: req.user._id,
    title,
    category,
    type,
    proficiency,
    description,
    tags,
    location: location || req.user.location || 'Remote',
    mode,
  });

  // Sync with user's quick profile skill arrays
  const targetField = type === 'teach' ? 'skillsToTeach' : 'skillsToLearn';
  const entry =
    type === 'teach'
      ? { name: title, category, proficiency }
      : { name: title, category, targetLevel: proficiency };

  const existsOnProfile = (req.user[targetField] || []).some(
    (s) => s.name.toLowerCase() === title.toLowerCase()
  );
  if (!existsOnProfile) {
    req.user[targetField].push(entry);
    await req.user.save();
  }

  await Promise.all([cache.delPattern('skills:'), cache.delPattern('matches:')]);

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'SKILL_CREATED',
    entityType: 'skill',
    entityId: skill._id,
    description: `Created ${type} skill "${title}"`,
    req,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Skill created successfully',
    data: { skill },
  });
};

exports.updateSkill = async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new AppError('Skill not found', 404, 'SKILL_NOT_FOUND');
  }

  const isOwner = String(skill.owner) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to edit this skill', 403, 'FORBIDDEN');
  }

  const updatable = ['title', 'category', 'type', 'proficiency', 'description', 'tags', 'location', 'mode'];
  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      skill[field] = req.body[field];
    }
  }
  await skill.save();

  await Promise.all([cache.delPattern('skills:'), cache.delPattern('matches:')]);

  return sendSuccess(res, {
    message: 'Skill updated successfully',
    data: { skill },
  });
};

exports.deleteSkill = async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) {
    throw new AppError('Skill not found', 404, 'SKILL_NOT_FOUND');
  }

  const isOwner = String(skill.owner) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to delete this skill', 403, 'FORBIDDEN');
  }

  await skill.deleteOne();
  await Promise.all([cache.delPattern('skills:'), cache.delPattern('matches:')]);

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'SKILL_DELETED',
    entityType: 'skill',
    entityId: skill._id,
    description: `Deleted skill "${skill.title}"`,
    req,
  });

  return sendSuccess(res, { message: 'Skill deleted successfully' });
};
