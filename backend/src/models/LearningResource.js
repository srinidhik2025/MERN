const mongoose = require('mongoose');

const learningResourceSchema = new mongoose.Schema(
  {
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      default: '',
      maxlength: 1200,
    },
    skillCategory: {
      type: String,
      default: 'Programming & Tech',
      index: true,
    },
    skillName: {
      type: String,
      default: '',
      trim: true,
    },
    fileUrl: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      default: '',
    },
    localFilePath: {
      type: String,
      default: '',
      select: false,
    },
    fileName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
      max: 5 * 1024 * 1024,
    },
    resourceType: {
      type: String,
      enum: ['pdf', 'image'],
      required: true,
    },
    visibility: {
      type: String,
      enum: ['private', 'shared', 'public'],
      default: 'private',
      index: true,
    },
    sharedWith: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    extractedText: {
      type: String,
      default: '',
      select: false,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    indexedInRag: {
      type: Boolean,
      default: false,
      index: true,
    },
    ragNamespace: {
      type: String,
      default: '',
    },
    downloads: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

learningResourceSchema.index({ title: 'text', description: 'text', skillName: 'text' });

module.exports = mongoose.model('LearningResource', learningResourceSchema);
