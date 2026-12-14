const multer = require('multer');
const path = require('path');
const AppError = require('../utils/AppError');

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

function hasValidMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ALLOWED_MIME_TYPES[file.mimetype];
    if (!allowedExts || !allowedExts.includes(ext)) {
      return cb(
        new AppError(
          'Unsupported file type. Only PDF, JPG, PNG, and WEBP files up to 5 MB are allowed.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

function verifyUploadedFileMagic(req, res, next) {
  if (!req.file) return next();
  if (!hasValidMagicBytes(req.file.buffer, req.file.mimetype)) {
    return next(
      new AppError(
        'File signature does not match declared MIME type',
        400,
        'FILE_SIGNATURE_MISMATCH'
      )
    );
  }
  return next();
}

module.exports = {
  upload,
  verifyUploadedFileMagic,
  MAX_FILE_SIZE,
  hasValidMagicBytes,
};
