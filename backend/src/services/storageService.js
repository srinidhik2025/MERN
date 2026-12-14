const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(LOCAL_UPLOAD_DIR)) {
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
}

function uploadBufferToCloudinary(buffer, folder, resourceType) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType === 'pdf' ? 'raw' : 'image',
        use_filename: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          fileUrl: result.secure_url,
          publicId: result.public_id,
          localFilePath: '',
        });
      }
    );
    stream.end(buffer);
  });
}

async function storeFile(file, { folder = 'skillswap/resources', resourceType = 'pdf' } = {}) {
  if (isCloudinaryConfigured) {
    return uploadBufferToCloudinary(file.buffer, folder, resourceType);
  }

  const ext = path.extname(file.originalname || '').toLowerCase() || (resourceType === 'pdf' ? '.pdf' : '.png');
  const safeName = `${uuidv4()}${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, safeName);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    fileUrl: `/uploads/${safeName}`,
    publicId: safeName,
    localFilePath: fullPath,
  };
}

async function deleteStoredFile({ publicId, localFilePath, resourceType = 'pdf' }) {
  if (isCloudinaryConfigured && publicId) {
    try {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType === 'pdf' ? 'raw' : 'image',
      });
    } catch {
      // Ignore deletion errors for missing remote assets
    }
  }
  if (localFilePath && fs.existsSync(localFilePath)) {
    try {
      await fs.promises.unlink(localFilePath);
    } catch {
      // Ignore
    }
  }
}

module.exports = { storeFile, deleteStoredFile, LOCAL_UPLOAD_DIR };
