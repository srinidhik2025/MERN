const express = require('express');
const resourceController = require('../controllers/resourceController');
const { protect } = require('../middleware/auth');
const { upload, verifyUploadedFileMagic } = require('../middleware/upload');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

router.get('/', asyncHandler(resourceController.listResources));
router.post(
  '/',
  upload.single('file'),
  verifyUploadedFileMagic,
  asyncHandler(resourceController.uploadResource)
);
router.patch('/:id/permissions', asyncHandler(resourceController.updatePermissions));
router.post('/:id/download', asyncHandler(resourceController.recordDownload));
router.delete('/:id', asyncHandler(resourceController.deleteResource));

module.exports = router;
