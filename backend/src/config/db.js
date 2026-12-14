const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

let memoryServer = null;

async function connectDB(uriOverride) {
  const uri = uriOverride || env.mongodbUri;
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info('MongoDB connected successfully', { host: mongoose.connection.host });
    return mongoose.connection;
  } catch (err) {
    if (env.nodeEnv !== 'production' && env.nodeEnv !== 'test' && !uriOverride) {
      logger.warn('Local MongoDB not reachable; attempting in-memory MongoDB fallback for development');
      try {
        const fs = require('fs');
        const path = require('path');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const cachedBinary = path.resolve(__dirname, '../../../mongodb-binaries/mongod-x64-win32-7.0.24.exe');
        const opts = fs.existsSync(cachedBinary) ? { binary: { systemBinary: cachedBinary } } : {};
        memoryServer = await MongoMemoryServer.create(opts);
        const memUri = memoryServer.getUri();
        await mongoose.connect(memUri);
        logger.info('Connected to MongoMemoryServer fallback', { uri: memUri });
        return mongoose.connection;
      } catch (memErr) {
        logger.error('MongoMemoryServer fallback failed', { error: memErr.message });
      }
    }
    logger.error('MongoDB connection error', { error: err.message });
    throw err;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
