/**
 * Cache Utility Module
 * Provides in-memory caching with TTL support
 * In production, this should be replaced with Redis
 */

// In-memory cache store
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cacheStore = new Map<string, CacheEntry<any>>();

// Cache configuration
export const CACHE_CONFIG = {
  FEED: { ttl: 5 * 60 * 1000, key: 'feed' }, // 5 minutes
  SEARCH: { ttl: 10 * 60 * 1000, key: 'search' }, // 10 minutes
  PRODUCTS: { ttl: 15 * 60 * 1000, key: 'products' }, // 15 minutes
  PROFILE: { ttl: 10 * 60 * 1000, key: 'profile' }, // 10 minutes
  TRENDING: { ttl: 30 * 60 * 1000, key: 'trending' }, // 30 minutes
};

/**
 * Get value from cache
 */
export function getCached<T>(key: string): T | null {
  const entry = cacheStore.get(key);
  
  if (!entry) {
    return null;
  }
  
  // Check if expired
  if (Date.now() > entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  
  return entry.value as T;
}

/**
 * Set value in cache with TTL
 */
export function setCached<T>(key: string, value: T, ttlMs: number): void {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Delete cache entry
 */
export function deleteCached(key: string): void {
  cacheStore.delete(key);
}

/**
 * Delete cache entries by pattern
 */
export function deleteCachedByPattern(pattern: string): void {
  const regex = new RegExp(pattern);
  for (const key of cacheStore.keys()) {
    if (regex.test(key)) {
      cacheStore.delete(key);
    }
  }
}

/**
 * Clear all cache
 */
export function clearAllCache(): void {
  cacheStore.clear();
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  let validEntries = 0;
  let expiredEntries = 0;
  
  for (const entry of cacheStore.values()) {
    if (Date.now() > entry.expiresAt) {
      expiredEntries++;
    } else {
      validEntries++;
    }
  }
  
  return {
    totalEntries: cacheStore.size,
    validEntries,
    expiredEntries,
  };
}

/**
 * Clean up expired entries
 */
export function cleanupExpiredCache(): void {
  const now = Date.now();
  for (const [key, entry] of cacheStore.entries()) {
    if (now > entry.expiresAt) {
      cacheStore.delete(key);
    }
  }
}

/**
 * Cache wrapper for async functions
 */
export async function withCache<T>(
  key: string,
  ttlMs: number,
  fetchFn: () => Promise<T>
): Promise<T> {
  // Try to get from cache
  const cached = getCached<T>(key);
  if (cached !== null) {
    return cached;
  }
  
  // Fetch and cache
  const value = await fetchFn();
  setCached(key, value, ttlMs);
  return value;
}

/**
 * Feed cache helpers
 */
export const feedCache = {
  getUserFeed: (userId: string) => `${CACHE_CONFIG.FEED.key}:user:${userId}`,
  getHomeFeed: () => `${CACHE_CONFIG.FEED.key}:home`,
  getTrendingFeed: () => `${CACHE_CONFIG.FEED.key}:trending`,
  invalidateUserFeed: (userId: string) => deleteCached(feedCache.getUserFeed(userId)),
  invalidateAllFeeds: () => deleteCachedByPattern(`^${CACHE_CONFIG.FEED.key}:`),
};

/**
 * Search cache helpers
 */
export const searchCache = {
  getSearch: (query: string, type: string) => `${CACHE_CONFIG.SEARCH.key}:${type}:${query}`,
  invalidateSearch: (query: string) => deleteCachedByPattern(`^${CACHE_CONFIG.SEARCH.key}:.*:${query}`),
  invalidateAllSearch: () => deleteCachedByPattern(`^${CACHE_CONFIG.SEARCH.key}:`),
};

/**
 * Product cache helpers
 */
export const productCache = {
  getProduct: (productId: string) => `${CACHE_CONFIG.PRODUCTS.key}:${productId}`,
  getProductsByCategory: (categoryId: string) => `${CACHE_CONFIG.PRODUCTS.key}:category:${categoryId}`,
  getProductsByUser: (userId: string) => `${CACHE_CONFIG.PRODUCTS.key}:user:${userId}`,
  invalidateProduct: (productId: string) => deleteCached(productCache.getProduct(productId)),
  invalidateProductsByCategory: (categoryId: string) => deleteCached(productCache.getProductsByCategory(categoryId)),
  invalidateProductsByUser: (userId: string) => deleteCached(productCache.getProductsByUser(userId)),
  invalidateAllProducts: () => deleteCachedByPattern(`^${CACHE_CONFIG.PRODUCTS.key}:`),
};

/**
 * Profile cache helpers
 */
export const profileCache = {
  getProfile: (userId: string) => `${CACHE_CONFIG.PROFILE.key}:${userId}`,
  invalidateProfile: (userId: string) => deleteCached(profileCache.getProfile(userId)),
  invalidateAllProfiles: () => deleteCachedByPattern(`^${CACHE_CONFIG.PROFILE.key}:`),
};

/**
 * Trending cache helpers
 */
export const trendingCache = {
  getTrendingHashtags: () => `${CACHE_CONFIG.TRENDING.key}:hashtags`,
  getTrendingUsers: () => `${CACHE_CONFIG.TRENDING.key}:users`,
  getTrendingProducts: () => `${CACHE_CONFIG.TRENDING.key}:products`,
  invalidateAll: () => deleteCachedByPattern(`^${CACHE_CONFIG.TRENDING.key}:`),
};
