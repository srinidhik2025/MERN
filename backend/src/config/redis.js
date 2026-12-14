const Redis = require('ioredis');
const env = require('./env');
const logger = require('./logger');

class CacheClient {
  constructor() {
    this.memoryStore = new Map();
    this.client = null;
    this.useRedis = false;

    if (env.redisUrl) {
      try {
        this.client = new Redis(env.redisUrl, {
          maxRetriesPerRequest: 2,
          lazyConnect: true,
          enableOfflineQueue: false,
        });
        this.client.on('connect', () => {
          this.useRedis = true;
          logger.info('Redis cache connected');
        });
        this.client.on('error', (err) => {
          this.useRedis = false;
          logger.warn('Redis unavailable, falling back to in-memory cache', { error: err.message });
        });
        this.client.connect().catch(() => {
          this.useRedis = false;
        });
      } catch {
        this.useRedis = false;
      }
    }
  }

  async get(key) {
    if (this.useRedis && this.client) {
      try {
        const raw = await this.client.get(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        // Fallback to memory
      }
    }
    const entry = this.memoryStore.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memoryStore.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key, value, ttlSeconds = 120) {
    if (this.useRedis && this.client) {
      try {
        await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        return;
      } catch {
        // Fallback to memory
      }
    }
    this.memoryStore.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async delPattern(prefix) {
    if (this.useRedis && this.client) {
      try {
        const keys = await this.client.keys(`${prefix}*`);
        if (keys.length) await this.client.del(...keys);
      } catch {
        // ignore
      }
    }
    for (const key of this.memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryStore.delete(key);
      }
    }
  }

  async health() {
    return {
      backend: this.useRedis ? 'redis' : 'in-memory',
      connected: true,
    };
  }
}

module.exports = new CacheClient();
