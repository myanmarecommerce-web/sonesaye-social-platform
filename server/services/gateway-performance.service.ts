/**
 * Gateway Performance Service
 * Response caching, request optimization, and performance management
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Cache Entry
 */
export interface CacheEntry {
  id: string;
  key: string;
  value: any;
  ttl: number;
  createdAt: Date;
  expiresAt: Date;
  hits: number;
  lastAccessed: Date;
}

/**
 * Gateway Performance Service
 */
export class GatewayPerformanceService {
  private static responseCache = new Map<string, CacheEntry>();
  private static requestCache = new Map<string, CacheEntry>();
  private static cacheStats = {
    hits: 0,
    misses: 0,
    evictions: 0,
  };

  private static readonly MAX_CACHE_SIZE = 10000;
  private static readonly DEFAULT_TTL = 300000; // 5 minutes

  /**
   * Get from response cache
   */
  static async getFromCache(key: string): Promise<any | null> {
    try {
      const entry = this.responseCache.get(key);

      if (!entry) {
        this.cacheStats.misses++;
        return null;
      }

      // Check if expired
      if (new Date() > entry.expiresAt) {
        this.responseCache.delete(key);
        this.cacheStats.misses++;
        return null;
      }

      // Update access stats
      entry.hits++;
      entry.lastAccessed = new Date();
      this.cacheStats.hits++;

      return entry.value;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Cache retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Set response cache
   */
  static async setCache(key: string, value: any, ttl: number = this.DEFAULT_TTL): Promise<CacheEntry> {
    try {
      // Evict if cache is full
      if (this.responseCache.size >= this.MAX_CACHE_SIZE) {
        this.evictLRU();
      }

      const id = uuidv4();
      const now = new Date();
      const entry: CacheEntry = {
        id,
        key,
        value,
        ttl,
        createdAt: now,
        expiresAt: new Date(now.getTime() + ttl),
        hits: 0,
        lastAccessed: now,
      };

      this.responseCache.set(key, entry);

      return entry;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Cache set failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Invalidate cache
   */
  static async invalidateCache(pattern?: string): Promise<number> {
    try {
      let count = 0;

      if (!pattern) {
        count = this.responseCache.size;
        this.responseCache.clear();
      } else {
        const regex = new RegExp(pattern);
        for (const [key] of this.responseCache) {
          if (regex.test(key)) {
            this.responseCache.delete(key);
            count++;
          }
        }
      }

      return count;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Cache invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Evict least recently used entry
   */
  private static evictLRU(): void {
    let lruEntry: CacheEntry | null = null;
    let lruTime = new Date();

    for (const entry of this.responseCache.values()) {
      if (entry.lastAccessed < lruTime) {
        lruTime = entry.lastAccessed;
        lruEntry = entry;
      }
    }

    if (lruEntry) {
      this.responseCache.delete(lruEntry.key);
      this.cacheStats.evictions++;
    }
  }

  /**
   * Get cache statistics
   */
  static getCacheStatistics(): {
    size: number;
    hits: number;
    misses: number;
    evictions: number;
    hitRate: number;
  } {
    const total = this.cacheStats.hits + this.cacheStats.misses;
    const hitRate = total > 0 ? (this.cacheStats.hits / total) * 100 : 0;

    return {
      size: this.responseCache.size,
      hits: this.cacheStats.hits,
      misses: this.cacheStats.misses,
      evictions: this.cacheStats.evictions,
      hitRate: Math.round(hitRate * 100) / 100,
    };
  }

  /**
   * Optimize payload
   */
  static async optimizePayload(payload: any): Promise<any> {
    try {
      // Remove null/undefined values
      if (typeof payload === 'object' && payload !== null) {
        const optimized: any = Array.isArray(payload) ? [] : {};

        for (const key in payload) {
          const value = payload[key];
          if (value !== null && value !== undefined) {
            optimized[key] = value;
          }
        }

        return optimized;
      }

      return payload;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Payload optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    cacheSize: number;
    requestCacheSize: number;
    totalCacheSize: number;
    cacheHitRate: number;
  } {
    const stats = this.getCacheStatistics();

    return {
      cacheSize: this.responseCache.size,
      requestCacheSize: this.requestCache.size,
      totalCacheSize: this.responseCache.size + this.requestCache.size,
      cacheHitRate: stats.hitRate,
    };
  }
}

/**
 * Export singleton instance
 */
export const gatewayPerformanceService = GatewayPerformanceService;
