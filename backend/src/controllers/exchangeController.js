const ExchangeRequest = require('../models/ExchangeRequest');
const SkillExchange = require('../models/SkillExchange');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const notificationService = require('../services/notificationService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/auditLogger');

exports.sendRequest = async (req, res) => {
  const { recipientId, offeredSkill, requestedSkill, offeredSkillRef, requestedSkillRef, message = '' } = req.body;

  if (String(recipientId) === String(req.user._id)) {
    throw new AppError('You cannot send an exchange request to yourself', 400, 'SELF_REQUEST');
  }

  const recipient = await User.findById(recipientId);
  if (!recipient || !recipient.isActive || recipient.isBanned) {
    throw new AppError('Recipient user not found', 404, 'RECIPIENT_NOT_FOUND');
  }

  const duplicate = await ExchangeRequest.findOne({
    sender: req.user._id,
    recipient: recipientId,
    status: 'pending',
    offeredSkill,
    requestedSkill,
  });

  if (duplicate) {
    throw new AppError('You already have a pending request for this exact skill exchange', 409, 'DUPLICATE_REQUEST');
  }

  const requestDoc = await ExchangeRequest.create({
    sender: req.user._id,
    recipient: recipientId,
    offeredSkill,
    requestedSkill,
    offeredSkillRef,
    requestedSkillRef,
    message,
  });

  await notificationService.createAndEmitNotification({
    recipient: recipientId,
    sender: req.user._id,
    type: 'exchange_request',
    title: 'New Skill Exchange Request',
    message: `${req.user.fullName} wants to teach you ${offeredSkill} in exchange for ${requestedSkill}.`,
    link: '/requests',
    metadata: { requestId: requestDoc._id },
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'EXCHANGE_REQUEST_SENT',
    entityType: 'exchange_request',
    entityId: requestDoc._id,
    description: `Sent exchange request to ${recipient.email}`,
    req,
  });

  const populated = await ExchangeRequest.findById(requestDoc._id)
    .populate('sender', 'fullName avatar college location averageRating')
    .populate('recipient', 'fullName avatar college location averageRating');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Exchange request sent',
    data: { request: populated },
  });
};

exports.listRequests = async (req, res) => {
  const { type = 'all', status = '' } = req.query;
  const userId = req.user._id;

  let filter = {};
  if (type === 'sent') {
    filter.sender = userId;
  } else if (type === 'received') {
    filter.recipient = userId;
  } else {
    filter.$or = [{ sender: userId }, { recipient: userId }];
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  const requests = await ExchangeRequest.find(filter)
    .populate('sender', 'fullName avatar college location averageRating skillsToTeach')
    .populate('recipient', 'fullName avatar college location averageRating skillsToTeach')
    .populate('exchange')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Exchange requests retrieved',
    data: { requests },
  });
};

exports.respondToRequest = async (req, res) => {
  const { action } = req.body; // 'accept' | 'reject'
  const requestDoc = await ExchangeRequest.findById(req.params.id).populate('sender recipient');

  if (!requestDoc) {
    throw new AppError('Exchange request not found', 404, 'REQUEST_NOT_FOUND');
  }

  if (String(requestDoc.recipient._id) !== String(req.user._id)) {
    throw new AppError('Only the recipient can respond to this request', 403, 'FORBIDDEN');
  }

  if (requestDoc.status !== 'pending') {
    throw new AppError(`Request is already ${requestDoc.status}`, 400, 'INVALID_STATUS');
  }

  requestDoc.respondedAt = new Date();

  if (action === 'reject') {
    requestDoc.status = 'rejected';
    await requestDoc.save();

    await notificationService.createAndEmitNotification({
      recipient: requestDoc.sender._id,
      sender: req.user._id,
      type: 'request_rejected',
      title: 'Exchange Request Declined',
      message: `${req.user.fullName} declined your exchange request for ${requestDoc.requestedSkill}.`,
      link: '/requests',
      metadata: { requestId: requestDoc._id },
    });

    return sendSuccess(res, {
      message: 'Exchange request rejected',
      data: { request: requestDoc },
    });
  }

  // Accept flow: create SkillExchange and Conversation
  requestDoc.status = 'accepted';

  const exchange = await SkillExchange.create({
    participants: [requestDoc.sender._id, requestDoc.recipient._id],
    initiator: requestDoc.sender._id,
    partner: requestDoc.recipient._id,
    request: requestDoc._id,
    initiatorTeaches: requestDoc.offeredSkill,
    partnerTeaches: requestDoc.requestedSkill,
    status: 'active',
  });

  requestDoc.exchange = exchange._id;
  await requestDoc.save();

  const sortedPair = [String(requestDoc.sender._id), String(requestDoc.recipient._id)].sort().join('_');
  await Conversation.findOneAndUpdate(
    { participantKey: sortedPair },
    {
      $setOnInsert: {
        participants: [requestDoc.sender._id, requestDoc.recipient._id],
        participantKey: sortedPair,
        exchange: exchange._id,
        unreadCounts: {
          [String(requestDoc.sender._id)]: 0,
          [String(requestDoc.recipient._id)]: 0,
        },
      },
    },
    { upsert: true, new: true }
  );

  await notificationService.createAndEmitNotification({
    recipient: requestDoc.sender._id,
    sender: req.user._id,
    type: 'request_accepted',
    title: 'Exchange Request Accepted!',
    message: `${req.user.fullName} accepted your skill exchange (${requestDoc.offeredSkill} ↔ ${requestDoc.requestedSkill}).`,
    link: '/sessions',
    metadata: { requestId: requestDoc._id, exchangeId: exchange._id },
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'EXCHANGE_ACCEPTED',
    entityType: 'skill_exchange',
    entityId: exchange._id,
    description: `Exchange started between ${requestDoc.sender.email} and ${requestDoc.recipient.email}`,
    req,
  });

  return sendSuccess(res, {
    message: 'Exchange request accepted and workspace created',
    data: { request: requestDoc, exchange },
  });
};

exports.cancelRequest = async (req, res) => {
  const requestDoc = await ExchangeRequest.findById(req.params.id);
  if (!requestDoc) {
    throw new AppError('Exchange request not found', 404, 'REQUEST_NOT_FOUND');
  }
  if (String(requestDoc.sender) !== String(req.user._id)) {
    throw new AppError('Only the sender can cancel this request', 403, 'FORBIDDEN');
  }
  if (requestDoc.status !== 'pending') {
    throw new AppError(`Cannot cancel a ${requestDoc.status} request`, 400, 'INVALID_STATUS');
  }

  requestDoc.status = 'cancelled';
  requestDoc.respondedAt = new Date();
  await requestDoc.save();

  return sendSuccess(res, {
    message: 'Exchange request cancelled',
    data: { request: requestDoc },
  });
};

exports.listExchanges = async (req, res) => {
  const exchanges = await SkillExchange.find({ participants: req.user._id })
    .populate('initiator', 'fullName avatar college location averageRating')
    .populate('partner', 'fullName avatar college location averageRating')
    .sort({ updatedAt: -1 });

  return sendSuccess(res, {
    message: 'Skill exchanges retrieved',
    data: { exchanges },
  });
};

exports.completeExchange = async (req, res) => {
  const exchange = await SkillExchange.findById(req.params.id);
  if (!exchange) {
    throw new AppError('Skill exchange not found', 404, 'EXCHANGE_NOT_FOUND');
  }

  const isParticipant = exchange.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant) {
    throw new AppError('Not authorized for this exchange', 403, 'FORBIDDEN');
  }

  if (exchange.status === 'completed') {
    return sendSuccess(res, { message: 'Exchange already completed', data: { exchange } });
  }

  exchange.status = 'completed';
  exchange.completedAt = new Date();
  if (!exchange.completedBy.some((id) => String(id) === String(req.user._id))) {
    exchange.completedBy.push(req.user._id);
  }
  await exchange.save();

  await ExchangeRequest.findByIdAndUpdate(exchange.request, { status: 'completed' });
  await User.updateMany(
    { _id: { $in: exchange.participants } },
    { $inc: { completedExchangesCount: 1 } }
  );

  return sendSuccess(res, {
    message: 'Skill exchange marked as completed',
    data: { exchange },
  });
};
