const mongoose = require('mongoose');

const learningSessionSchema = new mongoose.Schema(
  {
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillExchange',
      required: true,
      index: true,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    skillTopic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 15,
      max: 240,
      default: 60,
    },
    mode: {
      type: String,
      enum: ['online', 'offline'],
      default: 'online',
    },
    meetingLinkOrLocation: {
      type: String,
      default: '',
      maxlength: 400,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ['scheduled', 'rescheduled', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    rescheduleHistory: [
      {
        previousDate: Date,
        newDate: Date,
        reason: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

learningSessionSchema.index({ organizer: 1, scheduledAt: 1 });
learningSessionSchema.index({ participant: 1, scheduledAt: 1 });

module.exports = mongoose.model('LearningSession', learningSessionSchema);
