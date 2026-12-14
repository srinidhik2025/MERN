const Activity = require('../models/Activity');
const logger = require('../config/logger');

async function recordAudit({
  userId = null,
  actorRole = 'member',
  action,
  entityType = 'system',
  entityId = null,
  description = '',
  req = null,
  metadata = {},
}) {
  try {
    const ipAddress = req?.ip || req?.headers?.['x-forwarded-for'] || 'internal';
    const userAgent = req?.headers?.['user-agent'] || 'internal';

    logger.info(`AUDIT: ${action}`, {
      userId: userId ? String(userId) : null,
      actorRole,
      entityType,
      entityId: entityId ? String(entityId) : null,
      description,
      ipAddress,
    });

    await Activity.create({
      user: userId,
      actorRole,
      action,
      entityType,
      entityId: entityId ? String(entityId) : undefined,
      description,
      ipAddress: String(ipAddress),
      userAgent: String(userAgent),
      metadata,
    });
  } catch (err) {
    logger.error('Failed to persist audit activity', { error: err.message, action });
  }
}

module.exports = { recordAudit };
