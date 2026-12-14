const mongoose = require('mongoose');

const exchangeRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    offeredSkill: {
      type: String,
      required: true,
      trim: true,
    },
    requestedSkill: {
      type: String,
      required: true,
      trim: true,
    },
    offeredSkillRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
    },
    requestedSkillRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
    },
    message: {
      type: String,
      default: '',
      maxlength: 800,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    respondedAt: {
      type: Date,
    },
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillExchange',
    },
  },
  {
    timestamps: true,
  }
);

exchangeRequestSchema.index({ sender: 1, recipient: 1, status: 1 });

module.exports = mongoose.model('ExchangeRequest', exchangeRequestSchema);
