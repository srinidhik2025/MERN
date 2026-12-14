const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['member', 'admin'],
      default: 'member',
      index: true,
    },
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    bio: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    college: {
      type: String,
      default: '',
      trim: true,
      maxlength: 150,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
      index: true,
    },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
      default: 'Intermediate',
    },
    availability: {
      days: { type: [String], default: ['Monday', 'Wednesday', 'Saturday'] },
      timeSlot: { type: String, default: 'Evening (6 PM - 9 PM)' },
      timezone: { type: String, default: 'Asia/Kolkata' },
      mode: { type: String, enum: ['online', 'offline', 'both'], default: 'both' },
    },
    learningGoals: {
      type: String,
      default: '',
      maxlength: 600,
    },
    skillsToTeach: [
      {
        name: { type: String, required: true, trim: true },
        category: { type: String, default: 'Technology' },
        proficiency: {
          type: String,
          enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
          default: 'Intermediate',
        },
      },
    ],
    skillsToLearn: [
      {
        name: { type: String, required: true, trim: true },
        category: { type: String, default: 'Technology' },
        targetLevel: {
          type: String,
          enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
          default: 'Intermediate',
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    completedExchangesCount: {
      type: Number,
      default: 0,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
    notificationPreferences: {
      emailAlerts: { type: Boolean, default: true },
      sessionReminders: { type: Boolean, default: true },
      matchSuggestions: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ fullName: 'text', bio: 'text', college: 'text', location: 'text' });

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plainPassword) {
  return bcrypt.hash(plainPassword, 12);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
