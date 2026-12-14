const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const notificationService = require('../services/notificationService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

exports.listConversations = async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'fullName avatar email college location lastActiveAt')
    .populate('exchange', 'initiatorTeaches partnerTeaches status')
    .sort({ lastMessageAt: -1 });

  return sendSuccess(res, {
    message: 'Conversations retrieved',
    data: { conversations },
  });
};

exports.getOrCreateConversation = async (req, res) => {
  const { partnerId } = req.body;
  if (String(partnerId) === String(req.user._id)) {
    throw new AppError('Cannot start a conversation with yourself', 400, 'SELF_CHAT');
  }

  const partner = await User.findById(partnerId);
  if (!partner || !partner.isActive || partner.isBanned) {
    throw new AppError('Partner user not found', 404, 'USER_NOT_FOUND');
  }

  const participantKey = [String(req.user._id), String(partnerId)].sort().join('_');
  let conversation = await Conversation.findOne({ participantKey })
    .populate('participants', 'fullName avatar email college location lastActiveAt');

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, partnerId],
      participantKey,
      unreadCounts: {
        [String(req.user._id)]: 0,
        [String(partnerId)]: 0,
      },
    });
    conversation = await Conversation.findById(conversation._id).populate(
      'participants',
      'fullName avatar email college location lastActiveAt'
    );
  }

  return sendSuccess(res, {
    message: 'Conversation ready',
    data: { conversation },
  });
};

exports.getMessages = async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }

  const isParticipant = conversation.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant) {
    throw new AppError('Not authorized to view this conversation', 403, 'FORBIDDEN');
  }

  const messages = await Message.find({ conversation: conversation._id })
    .populate('sender', 'fullName avatar')
    .sort({ createdAt: 1 })
    .limit(200);

  // Reset unread count for current user
  conversation.unreadCounts.set(String(req.user._id), 0);
  await conversation.save();

  await Message.updateMany(
    { conversation: conversation._id, recipient: req.user._id, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id }, $set: { readAt: new Date() } }
  );

  return sendSuccess(res, {
    message: 'Messages retrieved',
    data: { messages },
  });
};

exports.sendMessage = async (req, res) => {
  const { content } = req.body;
  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    throw new AppError('Conversation not found', 404, 'CONVERSATION_NOT_FOUND');
  }

  const isParticipant = conversation.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant) {
    throw new AppError('Not authorized to send messages here', 403, 'FORBIDDEN');
  }

  const recipientId = conversation.participants.find((p) => String(p) !== String(req.user._id));

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    recipient: recipientId,
    content,
    readBy: [req.user._id],
  });

  conversation.lastMessage = message._id;
  conversation.lastMessageText = content.slice(0, 120);
  conversation.lastMessageAt = message.createdAt;
  const currentUnread = conversation.unreadCounts.get(String(recipientId)) || 0;
  conversation.unreadCounts.set(String(recipientId), currentUnread + 1);
  await conversation.save();

  const populatedMsg = await Message.findById(message._id).populate('sender', 'fullName avatar');

  const io = notificationService.getSocketIO();
  if (io) {
    io.to(`conversation:${conversation._id}`).emit('chat:message', populatedMsg);
    io.to(`user:${String(recipientId)}`).emit('chat:conversation_updated', {
      conversationId: String(conversation._id),
      lastMessage: populatedMsg,
    });
  }

  await notificationService.createAndEmitNotification({
    recipient: recipientId,
    sender: req.user._id,
    type: 'new_message',
    title: `New message from ${req.user.fullName}`,
    message: content.slice(0, 100),
    link: '/messages',
    metadata: { conversationId: conversation._id },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Message sent',
    data: { message: populatedMsg },
  });
};
