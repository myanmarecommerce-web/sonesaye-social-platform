/**
 * Cache Service Wrapper
 * 
 * Provides a unified interface for cache operations
 * Supports both in-memory cache (development) and Redis (production)
 */

import { getCached, setCached, deleteCached, deleteCachedByPattern } from './cache';

/**
 * Cache Service Interface
 */
export class CacheService {
  /**
   * Get value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      return getCached<T>(key);
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set value in cache with TTL (in seconds)
   */
  async set<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<void> {
    try {
      const ttlMs = ttlSeconds * 1000;
      setCached(key, value, ttlMs);
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
    }
  }

  /**
   * Delete single cache entry
   */
  async delete(key: string): Promise<void> {
    try {
      deleteCached(key);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
    }
  }

  /**
   * Delete cache entries by pattern (regex)
   */
  async deletePattern(pattern: string): Promise<void> {
    try {
      deleteCachedByPattern(pattern);
    } catch (error) {
      console.error(`Cache delete pattern error for pattern ${pattern}:`, error);
    }
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const value = getCached(key);
      return value !== null;
    } catch (error) {
      console.error(`Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Increment numeric value
   */
  async increment(key: string, amount: number = 1): Promise<number> {
    try {
      const current = getCached<number>(key) || 0;
      const newValue = current + amount;
      setCached(key, newValue, 3600 * 1000); // 1 hour default
      return newValue;
    } catch (error) {
      console.error(`Cache increment error for key ${key}:`, error);
      return 0;
    }
  }

  /**
   * Append to list in cache
   */
  async append<T>(key: string, value: T, ttlSeconds: number = 3600): Promise<void> {
    try {
      const current = getCached<T[]>(key) || [];
      current.push(value);
      const ttlMs = ttlSeconds * 1000;
      setCached(key, current, ttlMs);
    } catch (error) {
      console.error(`Cache append error for key ${key}:`, error);
    }
  }

  /**
   * Get list from cache
   */
  async getList<T>(key: string): Promise<T[]> {
    try {
      return getCached<T[]>(key) || [];
    } catch (error) {
      console.error(`Cache getList error for key ${key}:`, error);
      return [];
    }
  }
}

// Export singleton instance
export const cacheService = new CacheService();

// Export helper for cache-aside pattern
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  try {
    // Try to get from cache
    const cached = await cacheService.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch and cache
    const value = await fetchFn();
    await cacheService.set(key, value, ttlSeconds);
    return value;
  } catch (error) {
    console.error(`withCache error for key ${key}:`, error);
    // On error, still try to fetch
    return fetchFn();
  }
}
