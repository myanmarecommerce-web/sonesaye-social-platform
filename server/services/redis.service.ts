/**
 * Redis Service
 * Centralized Redis caching and session management
 */

import Redis from 'ioredis';
import { logger } from '../_core/logger';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
}

export interface RateLimitOptions {
  maxRequests: number;
  windowMs: number; // in milliseconds
}

class RedisService {
  private client: Redis;
  private isConnected = false;

  constructor() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    const redisPassword = process.env.REDIS_PASSWORD;

    this.client = new Redis(redisUrl, {
      password: redisPassword,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      enableOfflineQueue: true,
      lazyConnect: false,
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      this.isConnected = true;
      logger.info('Redis connected');
    });

    this.client.on('error', (error: Error) => {
      logger.error('Redis error:', error);
      this.isConnected = false;
    });

    this.client.on('close', () => {
      this.isConnected = false;
      logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis reconnecting...');
    });
  }

  /**
   * Get Redis client instance
   */
  getClient(): Redis {
    return this.client;
  }

  /**
   * Check if Redis is connected
   */
  isReady(): boolean {
    return this.isConnected;
  }

  /**
   * Set cache value
   */
  async set(key: string, value: any, options?: CacheOptions): Promise<void> {
    try {
      const prefix = options?.prefix || 'cache:';
      const fullKey = `${prefix}${key}`;
      const ttl = options?.ttl || 3600; // Default 1 hour

      const serialized = JSON.stringify(value);
      await this.client.setex(fullKey, ttl, serialized);
    } catch (error) {
      logger.error(`Redis set error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get cache value
   */
  async get<T>(key: string, prefix?: string): Promise<T | null> {
    try {
      const fullKey = `${prefix || 'cache:'}${key}`;
      const value = await this.client.get(fullKey);

      if (!value) {
        return null;
      }

      return JSON.parse(value) as T;
    } catch (error) {
      logger.error(`Redis get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Delete cache value
   */
  async delete(key: string, prefix?: string): Promise<void> {
    try {
      const fullKey = `${prefix || 'cache:'}${key}`;
      await this.client.del(fullKey);
    } catch (error) {
      logger.error(`Redis delete error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Delete multiple cache values
   */
  async deleteMany(keys: string[], prefix?: string): Promise<void> {
    try {
      const fullKeys = keys.map((key) => `${prefix || 'cache:'}${key}`);
      if (fullKeys.length > 0) {
        await this.client.del(...fullKeys);
      }
    } catch (error) {
      logger.error('Redis deleteMany error:', error);
      throw error;
    }
  }

  /**
   * Clear all cache with prefix
   */
  async clearPrefix(prefix: string): Promise<void> {
    try {
      const keys = await this.client.keys(`${prefix}*`);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      logger.error(`Redis clearPrefix error for prefix ${prefix}:`, error);
      throw error;
    }
  }

  /**
   * Increment counter
   */
  async increment(key: string, amount = 1, prefix?: string): Promise<number> {
    try {
      const fullKey = `${prefix || 'counter:'}${key}`;
      return await this.client.incrby(fullKey, amount);
    } catch (error) {
      logger.error(`Redis increment error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Decrement counter
   */
  async decrement(key: string, amount = 1, prefix?: string): Promise<number> {
    try {
      const fullKey = `${prefix || 'counter:'}${key}`;
      return await this.client.decrby(fullKey, amount);
    } catch (error) {
      logger.error(`Redis decrement error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Add to set
   */
  async addToSet(key: string, value: string, prefix?: string): Promise<void> {
    try {
      const fullKey = `${prefix || 'set:'}${key}`;
      await this.client.sadd(fullKey, value);
    } catch (error) {
      logger.error(`Redis addToSet error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Remove from set
   */
  async removeFromSet(key: string, value: string, prefix?: string): Promise<void> {
    try {
      const fullKey = `${prefix || 'set:'}${key}`;
      await this.client.srem(fullKey, value);
    } catch (error) {
      logger.error(`Redis removeFromSet error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get set members
   */
  async getSetMembers(key: string, prefix?: string): Promise<string[]> {
    try {
      const fullKey = `${prefix || 'set:'}${key}`;
      return await this.client.smembers(fullKey);
    } catch (error) {
      logger.error(`Redis getSetMembers error for key ${key}:`, error);
      return [];
    }
  }

  /**
   * Push to list
   */
  async pushToList(key: string, value: string, prefix?: string): Promise<void> {
    try {
      const fullKey = `${prefix || 'list:'}${key}`;
      await this.client.rpush(fullKey, value);
    } catch (error) {
      logger.error(`Redis pushToList error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get list range
   */
  async getListRange(key: string, start = 0, stop = -1, prefix?: string): Promise<string[]> {
    try {
      const fullKey = `${prefix || 'list:'}${key}`;
      return await this.client.lrange(fullKey, start, stop);
    } catch (error) {
      logger.error(`Redis getListRange error for key ${key}:`, error);
      return [];
    }
  }

  /**
   * Rate limiting - check if request is allowed
   */
  async checkRateLimit(
    key: string,
    options: RateLimitOptions
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    try {
      const fullKey = `ratelimit:${key}`;
      const current = await this.client.incr(fullKey);

      if (current === 1) {
        await this.client.pexpire(fullKey, options.windowMs);
      }

      const ttl = await this.client.pttl(fullKey);
      const allowed = current <= options.maxRequests;

      return {
        allowed,
        remaining: Math.max(0, options.maxRequests - current),
        resetAt: Date.now() + ttl,
      };
    } catch (error) {
      logger.error(`Redis rate limit check error for key ${key}:`, error);
      return { allowed: true, remaining: options.maxRequests, resetAt: Date.now() };
    }
  }

  /**
   * Session management - set session
   */
  async setSession(sessionId: string, data: any, ttl = 86400): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.set(key, data, { ttl, prefix: '' });
    } catch (error) {
      logger.error(`Redis setSession error for sessionId ${sessionId}:`, error);
      throw error;
    }
  }

  /**
   * Session management - get session
   */
  async getSession<T>(sessionId: string): Promise<T | null> {
    try {
      const key = `session:${sessionId}`;
      return await this.get<T>(key, '');
    } catch (error) {
      logger.error(`Redis getSession error for sessionId ${sessionId}:`, error);
      return null;
    }
  }

  /**
   * Session management - delete session
   */
  async deleteSession(sessionId: string): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.delete(key, '');
    } catch (error) {
      logger.error(`Redis deleteSession error for sessionId ${sessionId}:`, error);
      throw error;
    }
  }

  /**
   * Publish message to channel
   */
  async publish(channel: string, message: any): Promise<void> {
    try {
      await this.client.publish(channel, JSON.stringify(message));
    } catch (error) {
      logger.error(`Redis publish error for channel ${channel}:`, error);
      throw error;
    }
  }

  /**
   * Subscribe to channel
   */
  async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    try {
      const subscriber = this.client.duplicate();
      await subscriber.subscribe(channel);

      subscriber.on('message', (chan: string, message: string) => {
        if (chan === channel) {
          try {
            callback(JSON.parse(message));
          } catch (error) {
            logger.error(`Error parsing message from channel ${channel}:`, error);
          }
        }
      });
    } catch (error) {
      logger.error(`Redis subscribe error for channel ${channel}:`, error);
      throw error;
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      logger.error('Redis health check failed:', error);
      return false;
    }
  }

  /**
   * Disconnect from Redis
   */
  async disconnect(): Promise<void> {
    try {
      await this.client.quit();
      this.isConnected = false;
      logger.info('Redis disconnected');
    } catch (error) {
      logger.error('Redis disconnect error:', error);
      throw error;
    }
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<Record<string, any>> {
    try {
      const info = await this.client.info();
      const dbSize = await this.client.dbsize();

      return {
        connected: this.isConnected,
        dbSize,
        info: info.split('\r\n').slice(0, 10),
      };
    } catch (error) {
      logger.error('Redis getStats error:', error);
      return { connected: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}

// Export singleton instance
export const redisService = new RedisService();
