const Review = require('../models/Review');
const LearningSession = require('../models/LearningSession');
const User = require('../models/User');
const notificationService = require('../services/notificationService');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { recordAudit } = require('../utils/auditLogger');

exports.createReview = async (req, res) => {
  const { sessionId, rating, comment, skillPracticed = '' } = req.body;

  const session = await LearningSession.findById(sessionId);
  if (!session) {
    throw new AppError('Learning session not found', 404, 'SESSION_NOT_FOUND');
  }

  if (session.status !== 'completed') {
    throw new AppError('You can only review completed learning sessions', 400, 'SESSION_NOT_COMPLETED');
  }

  const isOrganizer = String(session.organizer) === String(req.user._id);
  const isParticipant = String(session.participant) === String(req.user._id);
  if (!isOrganizer && !isParticipant) {
    throw new AppError('You were not part of this learning session', 403, 'FORBIDDEN');
  }

  const existing = await Review.findOne({ session: session._id, reviewer: req.user._id });
  if (existing) {
    throw new AppError('You have already submitted a review for this session', 409, 'DUPLICATE_REVIEW');
  }

  const revieweeId = isOrganizer ? session.participant : session.organizer;

  const review = await Review.create({
    session: session._id,
    exchange: session.exchange,
    reviewer: req.user._id,
    reviewee: revieweeId,
    rating,
    comment,
    skillPracticed: skillPracticed || session.skillTopic,
  });

  // Recalculate average rating for reviewee
  const stats = await Review.aggregate([
    { $match: { reviewee: revieweeId } },
    {
      $group: {
        _id: '$reviewee',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats[0]) {
    await User.findByIdAndUpdate(revieweeId, {
      $set: {
        averageRating: Number(stats[0].avgRating.toFixed(2)),
        reviewCount: stats[0].count,
      },
    });
  }

  await notificationService.createAndEmitNotification({
    recipient: revieweeId,
    sender: req.user._id,
    type: 'new_review',
    title: 'New Peer Review Received',
    message: `${req.user.fullName} rated your "${session.title}" session ${rating}/5 stars.`,
    link: '/profile',
    metadata: { reviewId: review._id, rating },
  });

  await recordAudit({
    userId: req.user._id,
    actorRole: req.user.role,
    action: 'REVIEW_SUBMITTED',
    entityType: 'review',
    entityId: review._id,
    description: `Submitted ${rating}/5 review for session ${session._id}`,
    req,
  });

  const populated = await Review.findById(review._id)
    .populate('reviewer', 'fullName avatar college')
    .populate('reviewee', 'fullName avatar');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted successfully',
    data: { review: populated },
  });
};

exports.listUserReviews = async (req, res) => {
  const userId = req.params.userId || req.user._id;
  const reviews = await Review.find({ reviewee: userId })
    .populate('reviewer', 'fullName avatar college')
    .populate('session', 'title skillTopic scheduledAt')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Reviews retrieved',
    data: { reviews },
  });
};

exports.listMySubmittedReviews = async (req, res) => {
  const reviews = await Review.find({ reviewer: req.user._id })
    .populate('reviewee', 'fullName avatar')
    .populate('session', 'title skillTopic scheduledAt')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    message: 'Submitted reviews retrieved',
    data: { reviews },
  });
};
