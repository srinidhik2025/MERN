const mongoose = require('mongoose');

const SKILL_CATEGORIES = [
  'Programming & Tech',
  'UI/UX & Design',
  'Data Science & AI',
  'Web & Mobile Dev',
  'Business & Marketing',
  'Languages',
  'Music & Arts',
  'Academics & Science',
  'Career & Soft Skills',
  'Other',
];

const skillSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      default: 'Programming & Tech',
      index: true,
    },
    type: {
      type: String,
      enum: ['teach', 'learn'],
      required: true,
      index: true,
    },
    proficiency: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
      default: 'Intermediate',
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
    tags: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      default: 'Remote',
      trim: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['online', 'offline', 'both'],
      default: 'both',
    },
    isApproved: {
      type: Boolean,
      default: true,
      index: true,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

skillSchema.index({ title: 'text', description: 'text', tags: 'text' });
skillSchema.index({ type: 1, category: 1, proficiency: 1, isApproved: 1 });

skillSchema.statics.CATEGORIES = SKILL_CATEGORIES;

module.exports = mongoose.model('Skill', skillSchema);
