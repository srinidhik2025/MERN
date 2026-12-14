const express = require('express');
const ragController = require('../controllers/ragController');
const { protect } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');
const { upload, verifyUploadedFileMagic } = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { ragAskSchema } = require('../utils/schemas');

const router = express.Router();

router.use(protect);

router.get('/documents', asyncHandler(ragController.listIndexedDocuments));
router.post(
  '/upload',
  aiLimiter,
  upload.single('file'),
  verifyUploadedFileMagic,
  asyncHandler(ragController.uploadAndIndexDocument)
);
router.post('/ask', aiLimiter, validate(ragAskSchema), asyncHandler(ragController.askDocuments));

module.exports = router;
