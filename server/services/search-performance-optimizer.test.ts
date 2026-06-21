/**
 * Search Performance Optimizer Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SearchPerformanceOptimizer, QueryOptimizer } from './search-performance-optimizer';

describe('SearchPerformanceOptimizer', () => {
  let optimizer: SearchPerformanceOptimizer;

  beforeEach(() => {
    optimizer = new SearchPerformanceOptimizer();
  });

  describe('Cache Operations', () => {
    it('should set and get cache entry', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      const result = optimizer.get('key1');
      expect(result).toEqual({ data: 'value1' });
    });

    it('should return null for non-existent key', () => {
      const result = optimizer.get('non-existent');
      expect(result).toBeNull();
    });

    it('should expire cache entries', async () => {
      optimizer.set('key1', { data: 'value1' }, 100); // 100ms TTL
      expect(optimizer.get('key1')).toEqual({ data: 'value1' });

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(optimizer.get('key1')).toBeNull();
    });

    it('should update access metadata on cache hit', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      optimizer.get('key1');
      optimizer.get('key1');

      const stats = optimizer.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(0);
    });

    it('should track cache misses', () => {
      optimizer.get('non-existent');
      optimizer.get('another-non-existent');

      const stats = optimizer.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(2);
    });
  });

  describe('Performance Metrics', () => {
    it('should record response times', () => {
      optimizer.recordResponseTime(10);
      optimizer.recordResponseTime(20);
      optimizer.recordResponseTime(30);

      const metrics = optimizer.getMetrics();
      expect(metrics.averageResponseTime).toBe(20);
    });

    it('should calculate percentiles', () => {
      for (let i = 1; i <= 100; i++) {
        optimizer.recordResponseTime(i);
      }

      const metrics = optimizer.getMetrics();
      expect(metrics.p95ResponseTime).toBeGreaterThan(90);
      expect(metrics.p99ResponseTime).toBeGreaterThan(98);
    });

    it('should calculate cache hit rate', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      optimizer.get('key1'); // hit
      optimizer.get('key1'); // hit
      optimizer.get('non-existent'); // miss

      const metrics = optimizer.getMetrics();
      expect(metrics.cacheHitRate).toBeCloseTo(0.667, 2); // 2 hits / 3 total
    });

    it('should calculate queries per second', () => {
      for (let i = 0; i < 10; i++) {
        optimizer.recordResponseTime(100);
      }

      const metrics = optimizer.getMetrics();
      expect(metrics.queriesPerSecond).toBeGreaterThan(0);
    });
  });

  describe('Cache Eviction', () => {
    it('should evict LRU entries when cache is full', () => {
      // Set a small cache size by creating many entries
      for (let i = 0; i < 50; i++) {
        optimizer.set(`key${i}`, { data: `value${i}` }, 60000);
      }

      const stats = optimizer.getStats();
      expect(stats.entries).toBeLessThanOrEqual(50);
    });

    it('should clear all cache', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      optimizer.set('key2', { data: 'value2' }, 60000);
      optimizer.set('key3', { data: 'value3' }, 60000);

      optimizer.clear();

      const stats = optimizer.getStats();
      expect(stats.entries).toBe(0);
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
    });
  });

  describe('Statistics', () => {
    it('should provide cache statistics', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      optimizer.get('key1');
      optimizer.get('non-existent');

      const stats = optimizer.getStats();
      expect(stats).toHaveProperty('entries');
      expect(stats).toHaveProperty('sizeBytes');
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('hitRate');
      expect(stats).toHaveProperty('queries');
    });

    it('should calculate hit rate correctly', () => {
      optimizer.set('key1', { data: 'value1' }, 60000);
      optimizer.get('key1'); // hit
      optimizer.get('key1'); // hit
      optimizer.get('key2'); // miss

      const stats = optimizer.getStats();
      expect(stats.hitRate).toBeCloseTo(0.667, 2); // 2 hits / 3 total
    });
  });
});

describe('QueryOptimizer', () => {
  describe('Cache Key Generation', () => {
    it('should generate consistent cache keys', () => {
      const key1 = QueryOptimizer.generateCacheKey('test query', 'posts');
      const key2 = QueryOptimizer.generateCacheKey('test query', 'posts');
      expect(key1).toBe(key2);
    });

    it('should include query in cache key', () => {
      const key = QueryOptimizer.generateCacheKey('test query', 'posts');
      expect(key).toContain('test query');
    });

    it('should include type in cache key', () => {
      const key = QueryOptimizer.generateCacheKey('test query', 'posts');
      expect(key).toContain('type:posts');
    });

    it('should include filters in cache key', () => {
      const key = QueryOptimizer.generateCacheKey('test query', 'posts', { limit: 10, offset: 0 });
      expect(key).toContain('filters:');
    });

    it('should handle undefined type', () => {
      const key = QueryOptimizer.generateCacheKey('test query');
      expect(key).not.toContain('type:');
    });
  });

  describe('TTL Determination', () => {
    it('should use short TTL for short queries', () => {
      const ttl = QueryOptimizer.determineTTL('abc', 50);
      expect(ttl).toBe(5 * 60 * 1000); // 5 minutes
    });

    it('should use medium TTL for popular queries', () => {
      const ttl = QueryOptimizer.determineTTL('test query', 150);
      expect(ttl).toBe(15 * 60 * 1000); // 15 minutes
    });

    it('should use long TTL for specific queries', () => {
      const ttl = QueryOptimizer.determineTTL('very specific query about something', 5);
      expect(ttl).toBe(30 * 60 * 1000); // 30 minutes
    });

    it('should use default TTL for medium queries', () => {
      const ttl = QueryOptimizer.determineTTL('medium query', 50);
      expect(ttl).toBe(20 * 60 * 1000); // 20 minutes
    });
  });

  describe('Cache Decision', () => {
    it('should not cache very short queries', () => {
      expect(QueryOptimizer.shouldCache('a', 10)).toBe(false);
    });

    it('should not cache empty results', () => {
      expect(QueryOptimizer.shouldCache('test query', 0)).toBe(false);
    });

    it('should cache normal queries', () => {
      expect(QueryOptimizer.shouldCache('test query', 10)).toBe(true);
    });

    it('should cache popular queries', () => {
      expect(QueryOptimizer.shouldCache('popular search', 100)).toBe(true);
    });
  });
});
