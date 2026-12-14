const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const notificationService = require('../services/notificationService');

const onlineUsers = new Map(); // userId -> Set<socketId>

function parseCookies(cookieHeader = '') {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function initSockets(io) {
  notificationService.setSocketIO(io);

  // Authenticate every WebSocket handshake using JWT cookie or auth token
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || '');
      const token =
        cookies[env.cookieName] ||
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Unauthorized socket connection'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.sub).select('fullName email role isActive isBanned');
      if (!user || !user.isActive || user.isBanned) {
        return next(new Error('Unauthorized user'));
      }

      socket.user = {
        id: String(user._id),
        fullName: user.fullName,
        role: user.role,
      };
      return next();
    } catch (err) {
      return next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    io.emit('presence:online_users', Array.from(onlineUsers.keys()));
    logger.debug('Socket connected', { userId, socketId: socket.id });

    socket.on('chat:join', async (conversationId) => {
      if (!conversationId) return;
      try {
        const convo = await Conversation.findById(conversationId).select('participants');
        if (convo && convo.participants.some((p) => String(p) === userId)) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch {
        // Ignore invalid room join
      }
    });

    socket.on('chat:leave', (conversationId) => {
      if (conversationId) socket.leave(`conversation:${conversationId}`);
    });

    socket.on('chat:typing', ({ conversationId, isTyping }) => {
      if (!conversationId) return;
      socket.to(`conversation:${conversationId}`).emit('chat:typing', {
        conversationId,
        userId,
        fullName: socket.user.fullName,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
        }
      }
      io.emit('presence:online_users', Array.from(onlineUsers.keys()));
    });
  });

  return io;
}

module.exports = { initSockets, onlineUsers };
