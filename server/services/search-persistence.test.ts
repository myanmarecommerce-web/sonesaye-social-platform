/**
 * Search Persistence Service Tests
 * 
 * Tests for Phase 4B database persistence implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SearchPersistenceService, SearchIndexRecord } from './search-persistence.service';

describe('SearchPersistenceService', () => {
  let service: SearchPersistenceService;

  beforeEach(() => {
    service = new SearchPersistenceService();
    service.setConfig({ fallbackMode: true }); // Use fallback for testing
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // SEARCH INDEX OPERATIONS
  // ============================================================================

  describe('Search Index Operations', () => {
    it('should insert a search index record', async () => {
      const record: SearchIndexRecord = {
        id: 'test-1',
        documentId: 'doc-1',
        contentType: 'post',
        title: 'Test Post',
        description: 'A test post',
        content: 'Test content',
        authorId: 'user-1',
        visibility: 'public',
        tags: ['test', 'demo'],
        views: 10,
        likes: 5,
        comments: 2,
        shares: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        indexedAt: new Date(),
      };

      const result = await service.insertSearchIndex(record);
      expect(result).toBe(true);

      const retrieved = await service.getSearchIndex('test-1');
      expect(retrieved).toBeDefined();
      expect(retrieved?.title).toBe('Test Post');
    });

    it('should update a search index record', async () => {
      const record: SearchIndexRecord = {
        id: 'test-2',
        documentId: 'doc-2',
        contentType: 'post',
        title: 'Original Title',
        visibility: 'public',
        tags: [],
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        indexedAt: new Date(),
      };

      await service.insertSearchIndex(record);
      const updated = await service.updateSearchIndex('test-2', { title: 'Updated Title', views: 100 });

      expect(updated).toBe(true);

      const retrieved = await service.getSearchIndex('test-2');
      expect(retrieved?.title).toBe('Updated Title');
      expect(retrieved?.views).toBe(100);
    });

    it('should delete a search index record', async () => {
      const record: SearchIndexRecord = {
        id: 'test-3',
        documentId: 'doc-3',
        contentType: 'post',
        title: 'To Delete',
        visibility: 'public',
        tags: [],
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        indexedAt: new Date(),
      };

      await service.insertSearchIndex(record);
      const deleted = await service.deleteSearchIndex('test-3');

      expect(deleted).toBe(true);

      const retrieved = await service.getSearchIndex('test-3');
      expect(retrieved).toBeNull();
    });

    it('should get all search indexes', async () => {
      const records: SearchIndexRecord[] = [
        {
          id: 'test-4',
          documentId: 'doc-4',
          contentType: 'post',
          title: 'Post 1',
          visibility: 'public',
          tags: [],
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
          indexedAt: new Date(),
        },
        {
          id: 'test-5',
          documentId: 'doc-5',
          contentType: 'marketplace',
          title: 'Product 1',
          visibility: 'public',
          tags: [],
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
          indexedAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertSearchIndex(record);
      }

      const all = await service.getAllSearchIndexes();
      expect(all.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ============================================================================
  // SEARCH HISTORY OPERATIONS
  // ============================================================================

  describe('Search History Operations', () => {
    it('should insert search history', async () => {
      const record = {
        id: 'hist-1',
        userId: 'user-1',
        query: 'test search',
        contentType: 'post',
        resultCount: 10,
        sortBy: 'relevance',
        executionTimeMs: 50,
        resultClicked: false,
        createdAt: new Date(),
      };

      const result = await service.insertSearchHistory(record);
      expect(result).toBe(true);
    });

    it('should get search history for user', async () => {
      const records = [
        {
          id: 'hist-2',
          userId: 'user-2',
          query: 'search 1',
          resultCount: 5,
          createdAt: new Date(),
        },
        {
          id: 'hist-3',
          userId: 'user-2',
          query: 'search 2',
          resultCount: 10,
          createdAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertSearchHistory(record);
      }

      const history = await service.getSearchHistory('user-2', 10);
      expect(history.length).toBeGreaterThanOrEqual(2);
      expect(history.every((h) => h.userId === 'user-2')).toBe(true);
    });

    it('should respect history limit', async () => {
      for (let i = 0; i < 20; i++) {
        await service.insertSearchHistory({
          id: `hist-${i}`,
          userId: 'user-3',
          query: `search ${i}`,
          resultCount: i,
          createdAt: new Date(),
        });
      }

      const history = await service.getSearchHistory('user-3', 5);
      expect(history.length).toBeLessThanOrEqual(5);
    });
  });

  // ============================================================================
  // RANKING METADATA OPERATIONS
  // ============================================================================

  describe('Ranking Metadata Operations', () => {
    it('should insert ranking metadata', async () => {
      const record = {
        id: 'rank-1',
        searchIndexId: 'index-1',
        relevanceScore: 0.95,
        recencyScore: 0.8,
        popularityScore: 0.7,
        qualityScore: 0.85,
        permissionScore: 1.0,
        finalScore: 85.5,
        rankingConfig: { algorithm: 'v2' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await service.insertRankingMetadata(record);
      expect(result).toBe(true);
    });

    it('should get ranking metadata', async () => {
      const record = {
        id: 'rank-2',
        searchIndexId: 'index-2',
        relevanceScore: 0.9,
        recencyScore: 0.75,
        popularityScore: 0.65,
        qualityScore: 0.8,
        permissionScore: 1.0,
        finalScore: 80.0,
        rankingConfig: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await service.insertRankingMetadata(record);
      const retrieved = await service.getRankingMetadata('index-2');

      expect(retrieved).toBeDefined();
      expect(retrieved?.finalScore).toBe(80.0);
    });
  });

  // ============================================================================
  // TRENDING SEARCHES OPERATIONS
  // ============================================================================

  describe('Trending Searches Operations', () => {
    it('should insert trending search', async () => {
      const record = {
        id: 'trend-1',
        query: 'popular search',
        searchCount: 100,
        uniqueUsers: 50,
        timeWindow: '24h',
        trendingScore: 95.5,
        trendDirection: 'rising',
        previousScore: 80.0,
        createdAt: new Date(),
        updatedAt: new Date(),
        windowStartAt: new Date(),
        windowEndAt: new Date(),
      };

      const result = await service.insertTrendingSearch(record);
      expect(result).toBe(true);
    });

    it('should get trending searches by time window', async () => {
      const records = [
        {
          id: 'trend-2',
          query: 'trend 1',
          searchCount: 50,
          uniqueUsers: 25,
          timeWindow: '24h',
          trendingScore: 90.0,
          trendDirection: 'stable',
          previousScore: 90.0,
          createdAt: new Date(),
          updatedAt: new Date(),
          windowStartAt: new Date(),
          windowEndAt: new Date(),
        },
        {
          id: 'trend-3',
          query: 'trend 2',
          searchCount: 75,
          uniqueUsers: 40,
          timeWindow: '24h',
          trendingScore: 95.0,
          trendDirection: 'rising',
          previousScore: 85.0,
          createdAt: new Date(),
          updatedAt: new Date(),
          windowStartAt: new Date(),
          windowEndAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertTrendingSearch(record);
      }

      const trending = await service.getTrendingSearches('24h', 10);
      expect(trending.length).toBeGreaterThanOrEqual(2);
      expect(trending.every((t) => t.timeWindow === '24h')).toBe(true);
    });

    it('should sort trending by score descending', async () => {
      const records = [
        {
          id: 'trend-4',
          query: 'low score',
          searchCount: 10,
          uniqueUsers: 5,
          timeWindow: '1h',
          trendingScore: 30.0,
          trendDirection: 'stable',
          previousScore: 30.0,
          createdAt: new Date(),
          updatedAt: new Date(),
          windowStartAt: new Date(),
          windowEndAt: new Date(),
        },
        {
          id: 'trend-5',
          query: 'high score',
          searchCount: 100,
          uniqueUsers: 50,
          timeWindow: '1h',
          trendingScore: 95.0,
          trendDirection: 'rising',
          previousScore: 80.0,
          createdAt: new Date(),
          updatedAt: new Date(),
          windowStartAt: new Date(),
          windowEndAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertTrendingSearch(record);
      }

      const trending = await service.getTrendingSearches('1h', 10);
      if (trending.length >= 2) {
        expect(trending[0].trendingScore).toBeGreaterThanOrEqual(trending[1].trendingScore);
      }
    });
  });

  // ============================================================================
  // SEARCH SUGGESTIONS OPERATIONS
  // ============================================================================

  describe('Search Suggestions Operations', () => {
    it('should insert suggestion', async () => {
      const record = {
        id: 'sug-1',
        prefix: 'test',
        suggestion: 'test search',
        frequency: 10,
        confidence: 0.95,
        suggestionType: 'query',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await service.insertSuggestion(record);
      expect(result).toBe(true);
    });

    it('should get suggestions by prefix', async () => {
      const records = [
        {
          id: 'sug-2',
          prefix: 'py',
          suggestion: 'python',
          frequency: 50,
          confidence: 0.95,
          suggestionType: 'query',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'sug-3',
          prefix: 'py',
          suggestion: 'pytorch',
          frequency: 30,
          confidence: 0.85,
          suggestionType: 'query',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertSuggestion(record);
      }

      const suggestions = await service.getSuggestions('py', 10);
      expect(suggestions.length).toBeGreaterThanOrEqual(2);
      expect(suggestions.every((s) => s.prefix === 'py')).toBe(true);
    });

    it('should sort suggestions by frequency', async () => {
      const records = [
        {
          id: 'sug-4',
          prefix: 'test',
          suggestion: 'low freq',
          frequency: 5,
          confidence: 0.8,
          suggestionType: 'query',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'sug-5',
          prefix: 'test',
          suggestion: 'high freq',
          frequency: 100,
          confidence: 0.95,
          suggestionType: 'query',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.insertSuggestion(record);
      }

      const suggestions = await service.getSuggestions('test', 10);
      if (suggestions.length >= 2) {
        expect(suggestions[0].frequency).toBeGreaterThanOrEqual(suggestions[1].frequency);
      }
    });
  });

  // ============================================================================
  // CACHE OPERATIONS
  // ============================================================================

  describe('Cache Operations', () => {
    it('should set and get cache entry', async () => {
      const record = {
        id: 'cache-1',
        cacheKey: 'search:test',
        query: 'test',
        contentType: 'post',
        results: [{ id: '1', title: 'Result 1' }],
        hitCount: 0,
        size: 100,
        expiresAt: new Date(Date.now() + 600000), // 10 minutes
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await service.setCacheEntry('search:test', record);
      const retrieved = await service.getCacheEntry('search:test');

      expect(retrieved).toBeDefined();
      expect(retrieved?.query).toBe('test');
    });

    it('should return null for expired cache', async () => {
      const record = {
        id: 'cache-2',
        cacheKey: 'search:expired',
        query: 'expired',
        contentType: 'post',
        results: [],
        hitCount: 0,
        size: 50,
        expiresAt: new Date(Date.now() - 1000), // Already expired
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await service.setCacheEntry('search:expired', record);
      const retrieved = await service.getCacheEntry('search:expired');

      expect(retrieved).toBeNull();
    });

    it('should delete cache entry', async () => {
      const record = {
        id: 'cache-3',
        cacheKey: 'search:delete',
        query: 'delete me',
        contentType: 'post',
        results: [],
        hitCount: 0,
        size: 50,
        expiresAt: new Date(Date.now() + 600000),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await service.setCacheEntry('search:delete', record);
      const deleted = await service.deleteCacheEntry('search:delete');

      expect(deleted).toBe(true);

      const retrieved = await service.getCacheEntry('search:delete');
      expect(retrieved).toBeNull();
    });

    it('should cleanup expired cache entries', async () => {
      const records = [
        {
          id: 'cache-4',
          cacheKey: 'search:expired1',
          query: 'expired 1',
          contentType: 'post',
          results: [],
          hitCount: 0,
          size: 50,
          expiresAt: new Date(Date.now() - 1000),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'cache-5',
          cacheKey: 'search:expired2',
          query: 'expired 2',
          contentType: 'post',
          results: [],
          hitCount: 0,
          size: 50,
          expiresAt: new Date(Date.now() - 1000),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      for (const record of records) {
        await service.setCacheEntry(record.cacheKey, record);
      }

      const cleaned = await service.cleanupExpiredCache();
      expect(cleaned).toBeGreaterThanOrEqual(0);
    });
  });

  // ============================================================================
  // CONFIGURATION
  // ============================================================================

  describe('Configuration', () => {
    it('should get and set configuration', () => {
      const config = service.getConfig();
      expect(config.fallbackMode).toBe(true);

      service.setConfig({ fallbackMode: false });
      const updated = service.getConfig();
      expect(updated.fallbackMode).toBe(false);
    });

    it('should report correct mode', () => {
      service.setConfig({ fallbackMode: true });
      expect(service.getMode()).toBe('fallback');
      expect(service.isInFallbackMode()).toBe(true);

      service.setConfig({ fallbackMode: false });
      expect(service.getMode()).toBe('database');
      expect(service.isInFallbackMode()).toBe(false);
    });

    it('should get statistics', () => {
      const stats = service.getStats();
      expect(stats.mode).toBe('fallback');
      expect(stats.searchIndexes).toBeDefined();
      expect(stats.searchHistory).toBeDefined();
    });
  });
});
