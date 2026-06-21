/**
 * Search Performance Optimizer
 * 
 * Optimizes search performance through intelligent caching, query optimization,
 * and performance monitoring
 */

export interface PerformanceMetrics {
  cacheHitRate: number; // 0-1
  averageResponseTime: number; // ms
  p95ResponseTime: number; // ms
  p99ResponseTime: number; // ms
  queriesPerSecond: number;
  cacheSize: number; // bytes
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // milliseconds
  hits: number;
  lastAccessed: number;
}

/**
 * Intelligent cache with TTL, LRU eviction, and performance tracking
 */
export class SearchPerformanceOptimizer {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private responseTimes: number[] = [];
  private cacheHits = 0;
  private cacheMisses = 0;
  private queryCount = 0;
  private readonly MAX_CACHE_SIZE = 100 * 1024 * 1024; // 100MB
  private readonly MAX_RESPONSE_TIMES = 1000;
  private currentCacheSize = 0;

  /**
   * Get cached value with automatic TTL expiration
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.cacheMisses++;
      return null;
    }

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.currentCacheSize -= this.estimateSize(entry.data);
      this.cacheMisses++;
      return null;
    }

    // Update access metadata
    entry.hits++;
    entry.lastAccessed = Date.now();
    this.cacheHits++;

    return entry.data as T;
  }

  /**
   * Set cache value with TTL
   */
  set<T>(key: string, value: T, ttlMs: number = 60000): void {
    const size = this.estimateSize(value);

    // Remove old entry if exists
    const oldEntry = this.cache.get(key);
    if (oldEntry) {
      this.currentCacheSize -= this.estimateSize(oldEntry.data);
    }

    // Evict LRU entries if needed
    while (this.currentCacheSize + size > this.MAX_CACHE_SIZE && this.cache.size > 0) {
      this.evictLRU();
    }

    // Add new entry
    this.cache.set(key, {
      data: value,
      timestamp: Date.now(),
      ttl: ttlMs,
      hits: 0,
      lastAccessed: Date.now(),
    });

    this.currentCacheSize += size;
  }

  /**
   * Record response time for performance tracking
   */
  recordResponseTime(timeMs: number): void {
    this.responseTimes.push(timeMs);
    this.queryCount++;

    // Keep only last N response times
    if (this.responseTimes.length > this.MAX_RESPONSE_TIMES) {
      this.responseTimes.shift();
    }
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    const totalRequests = this.cacheHits + this.cacheMisses;
    const cacheHitRate = totalRequests > 0 ? this.cacheHits / totalRequests : 0;

    const sortedTimes = [...this.responseTimes].sort((a, b) => a - b);
    const avgTime = sortedTimes.length > 0 ? sortedTimes.reduce((a, b) => a + b, 0) / sortedTimes.length : 0;
    const p95Time = sortedTimes.length > 0 ? sortedTimes[Math.floor(sortedTimes.length * 0.95)] : 0;
    const p99Time = sortedTimes.length > 0 ? sortedTimes[Math.floor(sortedTimes.length * 0.99)] : 0;

    const uptime = 60; // seconds
    const qps = this.queryCount / uptime;

    return {
      cacheHitRate,
      averageResponseTime: avgTime,
      p95ResponseTime: p95Time,
      p99ResponseTime: p99Time,
      queriesPerSecond: qps,
      cacheSize: this.currentCacheSize,
    };
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    this.currentCacheSize = 0;
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.queryCount = 0;
    this.responseTimes = [];
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      entries: this.cache.size,
      sizeBytes: this.currentCacheSize,
      hits: this.cacheHits,
      misses: this.cacheMisses,
      hitRate: this.cacheHits + this.cacheMisses > 0 ? this.cacheHits / (this.cacheHits + this.cacheMisses) : 0,
      queries: this.queryCount,
    };
  }

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    let lruKey: string | null = null;
    let lruTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < lruTime) {
        lruTime = entry.lastAccessed;
        lruKey = key;
      }
    }

    if (lruKey) {
      const entry = this.cache.get(lruKey);
      if (entry) {
        this.currentCacheSize -= this.estimateSize(entry.data);
      }
      this.cache.delete(lruKey);
    }
  }

  /**
   * Estimate object size in bytes (rough estimation)
   */
  private estimateSize(obj: any): number {
    if (typeof obj === 'string') {
      return obj.length * 2; // UTF-16
    }

    if (typeof obj === 'number') {
      return 8;
    }

    if (typeof obj === 'boolean') {
      return 4;
    }

    if (Array.isArray(obj)) {
      return obj.reduce((sum, item) => sum + this.estimateSize(item), 0) + 100;
    }

    if (typeof obj === 'object' && obj !== null) {
      return Object.entries(obj).reduce((sum, [key, value]) => sum + this.estimateSize(key) + this.estimateSize(value), 0) + 100;
    }

    return 100; // default
  }
}

/**
 * Query optimization service
 */
export class QueryOptimizer {
  /**
   * Generate cache key from search parameters
   */
  static generateCacheKey(query: string, type?: string, filters?: Record<string, any>): string {
    const parts = [query];

    if (type) {
      parts.push(`type:${type}`);
    }

    if (filters && Object.keys(filters).length > 0) {
      const filterStr = Object.entries(filters)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${JSON.stringify(v)}`)
        .join('|');
      parts.push(`filters:${filterStr}`);
    }

    return parts.join('::');
  }

  /**
   * Determine optimal TTL based on query characteristics
   */
  static determineTTL(query: string, resultCount: number): number {
    // Trending queries: shorter TTL (5 min)
    if (query.length < 5) {
      return 5 * 60 * 1000;
    }

    // Popular queries (many results): medium TTL (15 min)
    if (resultCount > 100) {
      return 15 * 60 * 1000;
    }

    // Specific queries (few results): longer TTL (30 min)
    if (resultCount < 10) {
      return 30 * 60 * 1000;
    }

    // Default: 20 minutes
    return 20 * 60 * 1000;
  }

  /**
   * Check if query should be cached
   */
  static shouldCache(query: string, resultCount: number): boolean {
    // Don't cache very short queries (likely typos)
    if (query.length < 2) {
      return false;
    }

    // Don't cache empty results
    if (resultCount === 0) {
      return false;
    }

    // Cache everything else
    return true;
  }
}

/**
 * Singleton instance
 */
export const searchPerformanceOptimizer = new SearchPerformanceOptimizer();
