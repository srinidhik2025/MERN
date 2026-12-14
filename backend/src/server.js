const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');
const { connectDB, disconnectDB } = require('./config/db');
const { initSockets } = require('./sockets');
const { seedIfEmpty } = require('./utils/seed');

async function startServer() {
  await connectDB();

  // Auto-seed sample ecosystem data if database is completely empty in development
  if (env.nodeEnv !== 'test') {
    await seedIfEmpty();
  }

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    },
  });

  initSockets(io);

  server.listen(env.port, () => {
    logger.info(`SkillSwap server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const gracefulShutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Failed to start SkillSwap server', { error: err.message });
    process.exit(1);
  });
}

module.exports = { startServer };
