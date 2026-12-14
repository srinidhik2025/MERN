const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/public', asyncHandler(analyticsController.getPublicStats));
router.get('/dashboard', protect, asyncHandler(analyticsController.getDashboardAnalytics));

module.exports = router;
