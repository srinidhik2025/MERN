const express = require('express');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const skillRoutes = require('./skillRoutes');
const matchRoutes = require('./matchRoutes');
const exchangeRoutes = require('./exchangeRoutes');
const sessionRoutes = require('./sessionRoutes');
const chatRoutes = require('./chatRoutes');
const notificationRoutes = require('./notificationRoutes');
const resourceRoutes = require('./resourceRoutes');
const aiRoutes = require('./aiRoutes');
const ragRoutes = require('./ragRoutes');
const reviewRoutes = require('./reviewRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const adminRoutes = require('./adminRoutes');
const cache = require('../config/redis');
const { sendSuccess } = require('../utils/apiResponse');

const router = express.Router();

router.get('/health', async (req, res) => {
  const cacheHealth = await cache.health();
  return sendSuccess(res, {
    message: 'SkillSwap API Gateway healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      cache: cacheHealth,
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/skills', skillRoutes);
router.use('/matches', matchRoutes);
router.use('/exchanges', exchangeRoutes);
router.use('/sessions', sessionRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);
router.use('/resources', resourceRoutes);
router.use('/ai', aiRoutes);
router.use('/rag', ragRoutes);
router.use('/reviews', reviewRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
