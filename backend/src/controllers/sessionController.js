const LearningSession = require('../models/LearningSession');
const SkillExchange = require('../models/SkillExchange');
const notificationService = require('../services/notificationService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { validateExternalUrl } = require('../utils/ssrfGuard');
const { recordAudit } = require('../utils/auditLogger');

async function hasSchedulingConflict({ userIds, startTime, durationMinutes, excludeSessionId = null }) {
  const newStart = new Date(startTime).getTime();
  const newEnd = newStart + durationMinutes * 60 * 1000;

  // Check active sessions within a +/- 6 hour window for the participants
  const windowStart = new Date(newStart - 6 * 60 * 60 * 1000);
  const windowEnd = new Date(newEnd + 6 * 60 * 60 * 1000);

  const query = {
    $or: [{ organizer: { $in: userIds } }, { participant: { $in: userIds } }],
    status: { $in: ['scheduled', 'rescheduled'] },
    scheduledAt: { $gte: windowStart, $lte: windowEnd },
  };
  if (excludeSessionId) {
    query._id = { $ne: excludeSessionId };
  }

  const nearbySessions = await LearningSession.find(query).lean();
  for (const s of nearbySessions) {
    const existingStart = new Date(s.scheduledAt).getTime();
    const existingEnd = existingStart + (s.durationMinutes || 60) * 60 * 1000;
    if (newStart < existingEnd && newEnd > existingStart) {
      return s;
    }
  }
  return null;
}

exports.listSessions = async (req, res) => {
  const { scope = 'all', status = '' } = req.query;
  const userId = req.user._id;

  const filter = {
    $or: [{ organizer: userId }, { participant: userId }],
  };

  if (scope === 'upcoming') {
    filter.scheduledAt = { $gte: new Date(Date.now() - 60 * 60 * 1000) };
    filter.status = { $in: ['scheduled', 'rescheduled'] };
  } else if (scope === 'history') {
    filter.$and = [
      {
        $or: [
          { scheduledAt: { $lt: new Date() } },
          { status: { $in: ['completed', 'cancelled'] } },
        ],
      },
    ];
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  const sessions = await LearningSession.find(filter)
    .populate('organizer', 'fullName avatar email')
    .populate('participant', 'fullName avatar email')
    .populate('exchange', 'initiatorTeaches partnerTeaches status')
    .sort({ scheduledAt: scope === 'history' ? -1 : 1 });

  return sendSuccess(res, {
    message: 'Learning sessions retrieved',
    data: { sessions },
  });
};

exports.bookSession = async (req, res) => {
  const {
    exchangeId,
    title,
    skillTopic,
    scheduledAt,
    durationMinutes = 60,
    mode = 'online',
    meetingLinkOrLocation = '',
    notes = '',
  } = req.body;

  const exchange = await SkillExchange.findById(exchangeId);
  if (!exchange) {
    throw new AppError('Skill exchange not found', 404, 'EXCHANGE_NOT_FOUND');
  }

  const isMember = exchange.participants.some((p) => String(p) === String(req.user._id));
  if (!isMember) {
    throw new AppError('You are not a participant in this skill exchange', 403, 'FORBIDDEN');
  }

  const scheduledDate = new Date(scheduledAt);
  if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() < Date.now() - 5 * 60 * 1000) {
    throw new AppError('Session must be scheduled for a valid future date and time', 400, 'INVALID_SESSION_TIME');
  }

  let validatedLocation = meetingLinkOrLocation;
  if (mode === 'online' && meetingLinkOrLocation && /^https?:\/\//i.test(meetingLinkOrLocation)) {
    validatedLocation = validateExternalUrl(meetingLinkOrLocation, { enforceAllowlist: true });
  }

  const partnerId = exchange.participants.find((p) => String(p) !== String(req.user._id));

  const conflict = await hasSchedulingConflict({
    userIds: [req.user._id, partnerId],
    startTime: scheduledDate,
    durationMinutes,
  });

  if (conflict) {
    throw new AppError(
      `Scheduling conflict detected with session "${conflict.title}" at ${new Date(conflict.scheduledAt).toLocaleString()}`,
      409,
      'BOOKING_CONFLICT'
    );
  }

  const session = await LearningSession.create({
    exchange: exchange._id,
    organizer: req.user._id,
    participant: partnerId,
    title,
    skillTopic,
    scheduledAt: scheduledDate,
    durationMinutes,
    mode,
    meetingLinkOrLocation: validatedLocation,
    notes,
  });

  await notificationService.createAndEmitNotification({
    recipient: partnerId,
    sender: req.user._id,
    type: 'session_scheduled',
    title: 'New Learning Session Scheduled',
    message: `${req.user.fullName} scheduled "${title}" (${skillTopic}) for ${scheduledDate.toLocaleString()}.`,
    link: '/sessions',
    metadata: { sessionId: session._id },
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'SESSION_BOOKED',
    entityType: 'learning_session',
    entityId: session._id,
    description: `Booked session "${title}"`,
    req,
  });

  const populated = await LearningSession.findById(session._id)
    .populate('organizer', 'fullName avatar email')
    .populate('participant', 'fullName avatar email');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Learning session booked successfully',
    data: { session: populated },
  });
};

exports.rescheduleSession = async (req, res) => {
  const { scheduledAt, durationMinutes, reason = 'Schedule adjustment' } = req.body;
  const session = await LearningSession.findById(req.params.id);

  if (!session) {
    throw new AppError('Learning session not found', 404, 'SESSION_NOT_FOUND');
  }

  const isMember =
    String(session.organizer) === String(req.user._id) ||
    String(session.participant) === String(req.user._id);
  if (!isMember) {
    throw new AppError('Not authorized to modify this session', 403, 'FORBIDDEN');
  }

  if (['completed', 'cancelled'].includes(session.status)) {
    throw new AppError(`Cannot reschedule a ${session.status} session`, 400, 'INVALID_SESSION_STATUS');
  }

  const newDate = new Date(scheduledAt);
  if (Number.isNaN(newDate.getTime()) || newDate.getTime() < Date.now()) {
    throw new AppError('New date must be in the future', 400, 'INVALID_SESSION_TIME');
  }

  const nextDuration = durationMinutes || session.durationMinutes;
  const conflict = await hasSchedulingConflict({
    userIds: [session.organizer, session.participant],
    startTime: newDate,
    durationMinutes: nextDuration,
    excludeSessionId: session._id,
  });

  if (conflict) {
    throw new AppError('Scheduling conflict with another session at that time', 409, 'BOOKING_CONFLICT');
  }

  session.rescheduleHistory.push({
    previousDate: session.scheduledAt,
    newDate,
    reason,
    changedBy: req.user._id,
  });
  session.scheduledAt = newDate;
  session.durationMinutes = nextDuration;
  session.status = 'rescheduled';
  await session.save();

  const otherUserId =
    String(session.organizer) === String(req.user._id) ? session.participant : session.organizer;

  await notificationService.createAndEmitNotification({
    recipient: otherUserId,
    sender: req.user._id,
    type: 'session_rescheduled',
    title: 'Session Rescheduled',
    message: `${req.user.fullName} rescheduled "${session.title}" to ${newDate.toLocaleString()}.`,
    link: '/sessions',
    metadata: { sessionId: session._id },
  });

  return sendSuccess(res, {
    message: 'Session rescheduled successfully',
    data: { session },
  });
};

exports.updateSessionStatus = async (req, res) => {
  const { status } = req.body; // 'completed' | 'cancelled'
  const session = await LearningSession.findById(req.params.id);

  if (!session) {
    throw new AppError('Learning session not found', 404, 'SESSION_NOT_FOUND');
  }

  const isMember =
    String(session.organizer) === String(req.user._id) ||
    String(session.participant) === String(req.user._id);
  if (!isMember) {
    throw new AppError('Not authorized to update this session', 403, 'FORBIDDEN');
  }

  session.status = status;
  await session.save();

  const otherUserId =
    String(session.organizer) === String(req.user._id) ? session.participant : session.organizer;

  await notificationService.createAndEmitNotification({
    recipient: otherUserId,
    sender: req.user._id,
    type: status === 'completed' ? 'session_completed' : 'session_cancelled',
    title: status === 'completed' ? 'Session Completed' : 'Session Cancelled',
    message: `${req.user.fullName} marked "${session.title}" as ${status}.`,
    link: '/sessions',
    metadata: { sessionId: session._id },
  });

  return sendSuccess(res, {
    message: `Session marked as ${status}`,
    data: { session },
  });
};
