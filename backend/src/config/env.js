const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillswap',
  jwtSecret: process.env.JWT_SECRET || 'skillswap-dev-secret-fallback-min-32-chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'skillswap_token',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  redisUrl: process.env.REDIS_URL || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  ai: {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  pinecone: {
    apiKey: process.env.PINECONE_API_KEY || '',
    indexHost: process.env.PINECONE_INDEX_HOST || '',
  },
  allowedExternalDomains: (
    process.env.ALLOWED_EXTERNAL_DOMAINS ||
    'meet.google.com,zoom.us,teams.microsoft.com,github.com,res.cloudinary.com,docs.google.com'
  )
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean),
};

module.exports = env;
