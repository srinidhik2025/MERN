const express = require('express');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../middleware/errorHandler');
const { messageSchema } = require('../utils/schemas');

const router = express.Router();

router.use(protect);

router.get('/conversations', asyncHandler(chatController.listConversations));
router.post('/conversations', asyncHandler(chatController.getOrCreateConversation));
router.get('/conversations/:id/messages', asyncHandler(chatController.getMessages));
router.post('/conversations/:id/messages', validate(messageSchema), asyncHandler(chatController.sendMessage));

module.exports = router;
