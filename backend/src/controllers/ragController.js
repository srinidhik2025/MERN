const LearningResource = require('../models/LearningResource');
const storageService = require('../services/storageService');
const ragService = require('../services/ragService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/auditLogger');

exports.uploadAndIndexDocument = async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload a PDF document (max 5 MB)', 400, 'FILE_REQUIRED');
  }
  if (req.file.mimetype !== 'application/pdf') {
    throw new AppError('Ask Your Documents only indexes PDF files', 400, 'PDF_REQUIRED');
  }

  const { title, description = '', skillCategory = 'Programming & Tech', visibility = 'private' } = req.body;

  const stored = await storageService.storeFile(req.file, {
    folder: 'skillswap/rag-docs',
    resourceType: 'pdf',
  });

  const resource = await LearningResource.create({
    uploader: req.user._id,
    title: title || req.file.originalname,
    description,
    skillCategory,
    fileUrl: stored.fileUrl,
    publicId: stored.publicId,
    localFilePath: stored.localFilePath,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    resourceType: 'pdf',
    visibility,
  });

  const extracted = await ragService.extractTextFromBuffer(
    req.file.buffer,
    req.file.mimetype,
    `${resource.title}. ${description}`
  );

  if (!extracted || extracted.length < 10) {
    throw new AppError('Could not extract readable text from the uploaded PDF', 400, 'EMPTY_PDF_TEXT');
  }

  const ragStats = await ragService.indexDocumentForRag({ resource, text: extracted });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'RAG_DOCUMENT_INDEXED',
    entityType: 'learning_resource',
    entityId: resource._id,
    description: `Indexed PDF "${resource.title}" (${ragStats.chunkCount} chunks)`,
    req,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Document indexed for RAG queries',
    data: {
      resource,
      rag: ragStats,
    },
  });
};

exports.listIndexedDocuments = async (req, res) => {
  const docs = await LearningResource.find({
    indexedInRag: true,
    $or: [
      { uploader: req.user._id },
      { visibility: 'public' },
      { visibility: 'shared', sharedWith: req.user._id },
    ],
  })
    .populate('uploader', 'fullName avatar')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Indexed RAG documents retrieved',
    data: { documents: docs },
  });
};

exports.askDocuments = async (req, res) => {
  const { question, resourceId = null } = req.body;

  const result = await ragService.askDocuments({
    userId: req.user._id,
    question,
    resourceId: resourceId || null,
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'RAG_QUERY_EXECUTED',
    entityType: 'rag',
    entityId: resourceId || 'all',
    description: `Queried learning documents: "${question.slice(0, 80)}"`,
    req,
  });

  return sendSuccess(res, {
    message: 'RAG answer generated',
    data: result,
  });
};
