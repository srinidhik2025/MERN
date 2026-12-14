const LearningResource = require('../models/LearningResource');
const storageService = require('../services/storageService');
const ragService = require('../services/ragService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex } = require('../utils/sanitize');
const { recordAudit } = require('../utils/auditLogger');

function canAccessResource(resource, user) {
  if (!resource) return false;
  if (user.role === 'admin') return true;
  if (String(resource.uploader._id || resource.uploader) === String(user._id)) return true;
  if (resource.visibility === 'public') return true;
  if (
    resource.visibility === 'shared' &&
    (resource.sharedWith || []).some((id) => String(id) === String(user._id))
  ) {
    return true;
  }
  return false;
}

exports.listResources = async (req, res) => {
  const { q = '', category = '', scope = 'accessible' } = req.query;

  let filter = {};
  if (scope === 'mine') {
    filter.uploader = req.user._id;
  } else {
    filter.$or = [
      { uploader: req.user._id },
      { visibility: 'public' },
      { visibility: 'shared', sharedWith: req.user._id },
    ];
  }

  if (category && category !== 'All') filter.skillCategory = category;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$and = [{ $or: [{ title: rx }, { description: rx }, { skillName: rx }] }];
  }

  const resources = await LearningResource.find(filter)
    .populate('uploader', 'fullName avatar college')
    .populate('sharedWith', 'fullName email')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Learning resources retrieved',
    data: { resources },
  });
};

exports.uploadResource = async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach a PDF or image file (max 5 MB)', 400, 'FILE_REQUIRED');
  }

  const {
    title,
    description = '',
    skillCategory = 'Programming & Tech',
    skillName = '',
    visibility = 'private',
    sharedWith = [],
    indexForRag = 'true',
  } = req.body;

  const isPdf = req.file.mimetype === 'application/pdf';
  const resourceType = isPdf ? 'pdf' : 'image';

  const stored = await storageService.storeFile(req.file, {
    folder: 'skillswap/resources',
    resourceType,
  });

  let sharedIds = [];
  if (typeof sharedWith === 'string' && sharedWith.trim()) {
    sharedIds = sharedWith.split(',').map((s) => s.trim()).filter(Boolean);
  } else if (Array.isArray(sharedWith)) {
    sharedIds = sharedWith;
  }

  const resource = await LearningResource.create({
    uploader: req.user._id,
    title: title || req.file.originalname,
    description,
    skillCategory,
    skillName,
    fileUrl: stored.fileUrl,
    publicId: stored.publicId,
    localFilePath: stored.localFilePath,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    resourceType,
    visibility,
    sharedWith: sharedIds,
  });

  let ragInfo = null;
  if (isPdf && indexForRag !== 'false') {
    const text = await ragService.extractTextFromBuffer(
      req.file.buffer,
      req.file.mimetype,
      `${title || req.file.originalname}. ${description}`
    );
    if (text) {
      ragInfo = await ragService.indexDocumentForRag({ resource, text });
    }
  }

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'RESOURCE_UPLOADED',
    entityType: 'learning_resource',
    entityId: resource._id,
    description: `Uploaded ${resourceType} resource "${resource.title}"`,
    req,
  });

  const populated = await LearningResource.findById(resource._id).populate('uploader', 'fullName avatar');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Learning resource uploaded successfully',
    data: { resource: populated, rag: ragInfo },
  });
};

exports.updatePermissions = async (req, res) => {
  const { visibility, sharedWith = [] } = req.body;
  const resource = await LearningResource.findById(req.params.id);

  if (!resource) {
    throw new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND');
  }
  if (String(resource.uploader) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Only the uploader can change sharing permissions', 403, 'FORBIDDEN');
  }

  resource.visibility = visibility;
  resource.sharedWith = sharedWith;
  await resource.save();

  return sendSuccess(res, {
    message: 'Resource sharing permissions updated',
    data: { resource },
  });
};

exports.recordDownload = async (req, res) => {
  const resource = await LearningResource.findById(req.params.id);
  if (!resource) {
    throw new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND');
  }
  if (!canAccessResource(resource, req.user)) {
    throw new AppError('You do not have access to this resource', 403, 'FORBIDDEN');
  }

  resource.downloads += 1;
  await resource.save();

  return sendSuccess(res, {
    message: 'Download authorized',
    data: { fileUrl: resource.fileUrl, fileName: resource.fileName, downloads: resource.downloads },
  });
};

exports.deleteResource = async (req, res) => {
  const resource = await LearningResource.findById(req.params.id).select('+localFilePath');
  if (!resource) {
    throw new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND');
  }
  if (String(resource.uploader) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Not authorized to delete this resource', 403, 'FORBIDDEN');
  }

  await storageService.deleteStoredFile({
    publicId: resource.publicId,
    localFilePath: resource.localFilePath,
    resourceType: resource.resourceType,
  });

  if (resource.indexedInRag && resource.ragNamespace) {
    await ragService.deleteResourceVectors(resource.ragNamespace, resource._id);
  }

  await resource.deleteOne();

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'RESOURCE_DELETED',
    entityType: 'learning_resource',
    entityId: resource._id,
    description: `Deleted resource "${resource.title}"`,
    req,
  });

  return sendSuccess(res, { message: 'Resource deleted successfully' });
};
