import { eventBus } from '../utils/eventBus.js';
import { logger } from '../utils/logger.js';

class PubSubService {
  constructor() {
    this.isRedis = false;
    this.subscriber = null;
    this.publisher = null;
    this.subscribers = new Map(); // channel -> Set of callbacks
  }

  async init() {
    // If REDIS_URL is provided, attempt connection
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      try {
        const { default: Redis } = await import('ioredis');
        this.publisher = new Redis(redisUrl);
        this.subscriber = new Redis(redisUrl);

        this.subscriber.on('message', (channel, message) => {
          this._handleIncoming(channel, message);
        });

        this.isRedis = true;
        logger.info('[PubSub] Connected to Redis Pub/Sub cluster', { url: redisUrl });
        return;
      } catch (err) {
        logger.warn('[PubSub] Redis not reachable, falling back to In-Memory Pub/Sub bus', { error: err.message });
      }
    }

    // Default: High-performance in-memory pub/sub using Node EventEmitter
    this.isRedis = false;
    logger.info('[PubSub] Running with In-Memory Pub/Sub adapter (Single-instance mode)');
  }

  subscribe(channel, callback) {
    if (!this.subscribers.has(channel)) {
      this.subscribers.set(channel, new Set());
      if (this.isRedis && this.subscriber) {
        this.subscriber.subscribe(channel);
      }
    }
    this.subscribers.get(channel).add(callback);

    // If memory mode, also bind to eventBus
    if (!this.isRedis) {
      eventBus.on(`channel:${channel}`, callback);
    }

    return () => this.unsubscribe(channel, callback);
  }

  unsubscribe(channel, callback) {
    if (this.subscribers.has(channel)) {
      this.subscribers.get(channel).delete(callback);
      if (this.subscribers.get(channel).size === 0) {
        this.subscribers.delete(channel);
        if (this.isRedis && this.subscriber) {
          this.subscriber.unsubscribe(channel);
        }
      }
    }
    if (!this.isRedis) {
      eventBus.off(`channel:${channel}`, callback);
    }
  }

  async publish(channel, data) {
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    if (this.isRedis && this.publisher) {
      await this.publisher.publish(channel, payload);
    } else {
      // Local broadcast
      eventBus.emitSafe(`channel:${channel}`, data);
    }
  }

  _handleIncoming(channel, message) {
    try {
      const data = JSON.parse(message);
      const cbs = this.subscribers.get(channel);
      if (cbs) {
        for (const cb of cbs) {
          cb(data);
        }
      }
    } catch {
      const cbs = this.subscribers.get(channel);
      if (cbs) {
        for (const cb of cbs) {
          cb(message);
        }
      }
    }
  }
}

export const pubsub = new PubSubService();
