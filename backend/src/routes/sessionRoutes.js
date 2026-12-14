const express = require('express');
const sessionController = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { bookSessionSchema, rescheduleSessionSchema, sessionStatusSchema } = require('../utils/schemas');

const router = express.Router();

router.use(protect);

router.get('/', asyncHandler(sessionController.listSessions));
router.post('/', validate(bookSessionSchema), asyncHandler(sessionController.bookSession));
router.patch('/:id/reschedule', validate(rescheduleSessionSchema), asyncHandler(sessionController.rescheduleSession));
router.patch('/:id/status', validate(sessionStatusSchema), asyncHandler(sessionController.updateSessionStatus));

module.exports = router;
