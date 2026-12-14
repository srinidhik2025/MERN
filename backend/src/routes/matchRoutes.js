const express = require('express');
const matchController = require('../controllers/matchController');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/', protect, asyncHandler(matchController.getMatches));
router.get('/advice', protect, asyncHandler(matchController.getPartnerAdvice));

module.exports = router;
