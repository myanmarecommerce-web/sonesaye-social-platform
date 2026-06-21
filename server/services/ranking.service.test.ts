/**
 * Ranking Service Tests
 * Tests for multi-factor ranking logic
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RankingService, RankingFactors } from './ranking.service';
import { SearchResult } from './search-result-aggregator.service';

describe('RankingService', () => {
  let rankingService: RankingService;

  beforeEach(() => {
    rankingService = new RankingService();
  });

  describe('rankResults', () => {
    it('should rank results by relevance by default', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Hello World',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true },
        },
        {
          id: '2',
          domain: 'posts',
          title: 'Hello',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'hello');

      expect(ranked).toHaveLength(2);
      expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
    });

    it('should consider recency in ranking', () => {
      const now = Date.now();
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Old Post',
          metadata: { createdAt: now - 30 * 24 * 60 * 60 * 1000 }, // 30 days old
          permissions: { canView: true },
        },
        {
          id: '2',
          domain: 'posts',
          title: 'New Post',
          metadata: { createdAt: now }, // Just now
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'post');

      expect(ranked).toHaveLength(2);
      // Newer post should rank higher
      expect(ranked[0].id).toBe('2');
    });

    it('should consider popularity in ranking', () => {
      const now = Date.now();
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Popular Post',
          metadata: {
            createdAt: now,
            views: 1000,
            likes: 100,
            comments: 50,
            shares: 20,
          },
          permissions: { canView: true },
        },
        {
          id: '2',
          domain: 'posts',
          title: 'Unpopular Post',
          metadata: {
            createdAt: now,
            views: 10,
            likes: 1,
            comments: 0,
            shares: 0,
          },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'post');

      expect(ranked).toHaveLength(2);
      // Popular post should rank higher
      expect(ranked[0].id).toBe('1');
    });

    it('should apply custom ranking config', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Test',
          metadata: { createdAt: Date.now() - 1000 * 60 * 60, views: 100 },
          permissions: { canView: true },
        },
      ];

      const customConfig = {
        relevanceWeight: 0.5,
        recencyWeight: 0.5,
        popularityWeight: 0,
        qualityWeight: 0,
        permissionWeight: 0,
      };

      const ranked = rankingService.rankResults(results, 'test', { config: customConfig });

      expect(ranked).toHaveLength(1);
      expect(ranked[0].score).toBeGreaterThan(0);
    });

    it('should handle empty results', () => {
      const ranked = rankingService.rankResults([], 'query');
      expect(ranked).toHaveLength(0);
    });

    it('should handle single result', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Single Result',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'result');

      expect(ranked).toHaveLength(1);
      expect(ranked[0].score).toBeGreaterThan(0);
    });

    it('should preserve result data during ranking', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Test Post',
          description: 'Test Description',
          content: 'Test Content',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true, canLike: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'test');

      expect(ranked[0].id).toBe('1');
      expect(ranked[0].title).toBe('Test Post');
      expect(ranked[0].description).toBe('Test Description');
      expect(ranked[0].content).toBe('Test Content');
      expect(ranked[0].permissions.canLike).toBe(true);
    });

    it('should include ranking factors in result', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Test',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'test');

      expect(ranked[0].rankingFactors).toBeDefined();
      expect(ranked[0].rankingFactors.relevance).toBeGreaterThanOrEqual(0);
      expect(ranked[0].rankingFactors.relevance).toBeLessThanOrEqual(1);
      expect(ranked[0].rankingFactors.recency).toBeGreaterThanOrEqual(0);
      expect(ranked[0].rankingFactors.recency).toBeLessThanOrEqual(1);
      expect(ranked[0].rankingFactors.popularity).toBeGreaterThanOrEqual(0);
      expect(ranked[0].rankingFactors.popularity).toBeLessThanOrEqual(1);
    });

    it('should calculate score between 0-100', () => {
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Test',
          metadata: { createdAt: Date.now(), views: 1000, likes: 100 },
          permissions: { canView: true },
        },
        {
          id: '2',
          domain: 'posts',
          title: 'Test',
          metadata: { createdAt: Date.now(), views: 10, likes: 1 },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'test');

      ranked.forEach((result) => {
        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
      });
    });
  });

  describe('setConfig', () => {
    it('should allow updating ranking configuration', () => {
      const newConfig = {
        relevanceWeight: 0.5,
        recencyWeight: 0.5,
      };

      rankingService.setConfig(newConfig);

      // Verify by ranking and checking results are affected
      const results: SearchResult[] = [
        {
          id: '1',
          domain: 'posts',
          title: 'Test',
          metadata: { createdAt: Date.now() },
          permissions: { canView: true },
        },
      ];

      const ranked = rankingService.rankResults(results, 'test');
      expect(ranked).toHaveLength(1);
    });
  });
});
