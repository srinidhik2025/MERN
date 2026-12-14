const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { upload, verifyUploadedFileMagic } = require('../middleware/upload');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/', asyncHandler(userController.listUsers));
router.put('/profile', protect, asyncHandler(userController.updateProfile));
router.post(
  '/avatar',
  protect,
  upload.single('avatar'),
  verifyUploadedFileMagic,
  asyncHandler(userController.uploadAvatar)
);
router.get('/:id', asyncHandler(userController.getUserProfile));

module.exports = router;
