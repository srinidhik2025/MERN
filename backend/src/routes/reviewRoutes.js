const express = require('express');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { reviewSchema } = require('../utils/schemas');

const router = express.Router();

router.get('/user/:userId', asyncHandler(reviewController.listUserReviews));
router.get('/mine', protect, asyncHandler(reviewController.listMySubmittedReviews));
router.post('/', protect, validate(reviewSchema), asyncHandler(reviewController.createReview));

module.exports = router;
