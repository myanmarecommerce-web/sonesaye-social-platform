/**
 * Search Intelligence Tests
 * 
 * Comprehensive tests for Phase 4C services
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { rankingIntelligenceService, RankingSignals } from './ranking-intelligence.service';
import { fuzzySearchService } from './fuzzy-search.service';
import { searchAnalyticsService } from './search-analytics.service';

// ============================================================================
// RANKING INTELLIGENCE TESTS
// ============================================================================

describe('RankingIntelligenceService', () => {
  beforeEach(() => {
    rankingIntelligenceService.setWeights({
      relevance: 0.25,
      recency: 0.15,
      engagement: 0.35,
      quality: 0.20,
      diversity: 0.05,
    });
  });

  describe('Score Calculation', () => {
    it('should calculate score from signals', () => {
      const signals: RankingSignals = {
        relevanceScore: 0.9,
        recencyScore: 0.8,
        clickThroughRate: 0.7,
        durationScore: 0.6,
        shareScore: 0.5,
        likeScore: 0.4,
        commentScore: 0.3,
        authorReputationScore: 0.85,
        contentQualityScore: 0.75,
        freshness: 0.8,
        userAffinityScore: 0,
        userHistoryScore: 0,
        diversityScore: 0.5,
        spamScore: 0,
        trustScore: 1,
      };

      const score = rankingIntelligenceService.calculateScore(signals);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should apply spam penalty', () => {
      const signals: RankingSignals = {
        relevanceScore: 0.9,
        recencyScore: 0.8,
        clickThroughRate: 0.7,
        durationScore: 0.6,
        shareScore: 0.5,
        likeScore: 0.4,
        commentScore: 0.3,
        authorReputationScore: 0.85,
        contentQualityScore: 0.75,
        freshness: 0.8,
        userAffinityScore: 0,
        userHistoryScore: 0,
        diversityScore: 0.5,
        spamScore: 0.9, // High spam score
        trustScore: 1,
      };

      const score = rankingIntelligenceService.calculateScore(signals);
      expect(score).toBeLessThan(50); // Should be penalized heavily
    });

    it('should boost exact matches', () => {
      const baseScore = 75;
      const boosted = rankingIntelligenceService.boostScore(baseScore, { exact: true });
      expect(boosted).toBe(baseScore * 1.2);
    });

    it('should penalize duplicates', () => {
      const baseScore = 75;
      const penalized = rankingIntelligenceService.penalizeScore(baseScore, { duplicate: true });
      expect(penalized).toBe(baseScore * 0.8);
    });
  });

  describe('Engagement Score', () => {
    it('should calculate engagement score', () => {
      const score = rankingIntelligenceService.calculateEngagementScore(
        10, // clicks
        120, // duration (2 min)
        5, // shares
        20, // likes
        3, // comments
        100, // impressions
      );

      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('should handle zero impressions', () => {
      const score = rankingIntelligenceService.calculateEngagementScore(0, 0, 0, 0, 0, 0);
      expect(score).toBe(0);
    });
  });

  describe('Freshness Score', () => {
    it('should give high score to recent content', () => {
      const now = Date.now();
      const oneHourAgo = now - 60 * 60 * 1000;

      const score = rankingIntelligenceService.calculateFreshnessScore(oneHourAgo, now);
      expect(score).toBeGreaterThan(0.7);
    });

    it('should give low score to old content', () => {
      const now = Date.now();
      const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

      const score = rankingIntelligenceService.calculateFreshnessScore(thirtyDaysAgo, now);
      expect(score).toBeLessThan(0.2);
    });
  });

  describe('Content Quality Score', () => {
    it('should calculate quality score', () => {
      const score = rankingIntelligenceService.calculateContentQualityScore(
        50, // title length
        5000, // content length
        3, // media count
        0.8, // readability
      );

      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('should penalize short content', () => {
      const score = rankingIntelligenceService.calculateContentQualityScore(5, 100, 0, 0.5);
      // Title: 5/50 = 0.1, Content: 100/1000 = 0.1, Media: 0, Readability: 0.5*0.3 = 0.15 = 0.35
      expect(score).toBeLessThan(0.4);
    });
  });

  describe('Author Reputation Score', () => {
    it('should calculate reputation score', () => {
      const score = rankingIntelligenceService.calculateAuthorReputationScore(
        10000, // followers
        true, // verified
        0.8, // historical quality
      );

      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('should boost verified authors', () => {
      const verifiedScore = rankingIntelligenceService.calculateAuthorReputationScore(1000, true, 0.5);
      const unverifiedScore = rankingIntelligenceService.calculateAuthorReputationScore(1000, false, 0.5);

      expect(verifiedScore).toBeGreaterThan(unverifiedScore);
    });
  });

  describe('Weight Management', () => {
    it('should get and set weights', () => {
      const newWeights = { relevance: 0.5, recency: 0.5 };
      rankingIntelligenceService.setWeights(newWeights);

      const weights = rankingIntelligenceService.getWeights();
      expect(weights.relevance).toBe(0.5);
      expect(weights.recency).toBe(0.5);
    });

    it('should provide weight explanation', () => {
      const explanation = rankingIntelligenceService.getWeightExplanation();
      expect(explanation).toContain('Ranking Weights Distribution');
      expect(explanation).toContain('Relevance');
      expect(explanation).toContain('Engagement');
    });
  });
});

// ============================================================================
// FUZZY SEARCH TESTS
// ============================================================================

describe('FuzzySearchService', () => {
  describe('String Similarity', () => {
    it('should find exact matches', () => {
      const matches = fuzzySearchService.findMatches('python', ['python', 'java', 'javascript']);
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matched).toBe('python');
    });

    it('should find typos', () => {
      const matches = fuzzySearchService.findMatches('pyton', ['python', 'java', 'javascript']);
      expect(matches.length).toBeGreaterThan(0);
      expect(matches[0].matched).toBe('python');
    });

    it('should handle multiple typos', () => {
      const matches = fuzzySearchService.findMatches('pythn', ['python', 'java', 'javascript']);
      expect(matches.length).toBeGreaterThan(0);
    });

    it('should not match very different strings', () => {
      const matches = fuzzySearchService.findMatches('xyz', ['python', 'java', 'javascript']);
      expect(matches.length).toBe(0);
    });
  });

  describe('Query Correction', () => {
    it('should correct typos in query', () => {
      const result = fuzzySearchService.correctQuery('pyton progaming', ['python', 'programming']);
      expect(result.correctedQuery).toBeDefined();
      expect(result.correctedQuery).toContain('python');
    });

    it('should provide confidence score', () => {
      const result = fuzzySearchService.correctQuery('pyton', ['python']);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should not correct correct queries', () => {
      const result = fuzzySearchService.correctQuery('python programming', ['python', 'programming']);
      expect(result.correctedQuery).toBeUndefined();
    });
  });

  describe('Suggestions', () => {
    it('should generate suggestions for typo', () => {
      const suggestions = fuzzySearchService.generateSuggestions('pyton', ['python', 'java', 'javascript']);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toBe('python');
    });

    it('should limit suggestions count', () => {
      const suggestions = fuzzySearchService.generateSuggestions('p', ['python', 'perl', 'php', 'pascal', 'prolog'], 2);
      expect(suggestions.length).toBeLessThanOrEqual(2);
    });
  });

  describe('Phonetic Matching', () => {
    it('should find phonetically similar words', () => {
      const matches = fuzzySearchService.findPhoneticMatches('cat', ['cat', 'dog', 'kit']);
      expect(matches.length).toBeGreaterThan(0);
    });
  });

  describe('Normalization', () => {
    it('should normalize query', () => {
      const normalized = fuzzySearchService.normalizeQuery('  Hello  WORLD  !!!  ');
      expect(normalized).toBe('hello world');
    });
  });

  describe('Similarity Checking', () => {
    it('should check if strings are similar', () => {
      expect(fuzzySearchService.isSimilar('python', 'pyton', 0.8)).toBe(true);
      expect(fuzzySearchService.isSimilar('python', 'java', 0.8)).toBe(false);
    });

    it('should calculate distance ratio', () => {
      const ratio = fuzzySearchService.getDistanceRatio('python', 'pyton');
      expect(ratio).toBeGreaterThan(0);
      expect(ratio).toBeLessThan(1);
    });
  });
});

// ============================================================================
// SEARCH ANALYTICS TESTS
// ============================================================================

describe('SearchAnalyticsService', () => {
  beforeEach(() => {
    searchAnalyticsService.clearMetrics();
  });

  describe('Metric Recording', () => {
    it('should record search metric', () => {
      searchAnalyticsService.recordSearch('test query', 10, 50);
      expect(searchAnalyticsService.getMetricsCount()).toBe(1);
    });

    it('should record multiple metrics', () => {
      searchAnalyticsService.recordSearch('query 1', 5, 30);
      searchAnalyticsService.recordSearch('query 2', 10, 50);
      searchAnalyticsService.recordSearch('query 3', 15, 70);

      expect(searchAnalyticsService.getMetricsCount()).toBe(3);
    });

    it('should handle options', () => {
      searchAnalyticsService.recordSearch('test', 10, 50, {
        contentType: 'post',
        userId: 'user-1',
        cacheHit: true,
        resultClicked: true,
        clickPosition: 1,
      });

      expect(searchAnalyticsService.getMetricsCount()).toBe(1);
    });
  });

  describe('Analytics Calculation', () => {
    beforeEach(() => {
      searchAnalyticsService.recordSearch('query 1', 10, 50, { contentType: 'post', userId: 'user-1' });
      searchAnalyticsService.recordSearch('query 2', 20, 100, { contentType: 'marketplace', userId: 'user-2' });
      searchAnalyticsService.recordSearch('query 1', 15, 75, { contentType: 'post', userId: 'user-1' });
    });

    it('should calculate total searches', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.totalSearches).toBe(3);
    });

    it('should calculate unique users', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.uniqueUsers).toBe(2);
    });

    it('should calculate average result count', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.averageResultCount).toBeCloseTo((10 + 20 + 15) / 3, 1);
    });

    it('should calculate average execution time', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.averageExecutionTimeMs).toBeCloseTo((50 + 100 + 75) / 3, 1);
    });

    it('should identify top queries', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.topQueries.length).toBeGreaterThan(0);
      expect(analytics.topQueries[0].query).toBe('query 1'); // Most frequent
    });

    it('should calculate content type distribution', () => {
      const analytics = searchAnalyticsService.getAnalytics();
      expect(analytics.contentTypeDistribution['post']).toBe(2);
      expect(analytics.contentTypeDistribution['marketplace']).toBe(1);
    });
  });

  describe('Performance Metrics', () => {
    beforeEach(() => {
      for (let i = 0; i < 100; i++) {
        searchAnalyticsService.recordSearch(`query ${i}`, 10, 10 + i * 5);
      }
    });

    it('should calculate percentiles', () => {
      const perf = searchAnalyticsService.getPerformanceMetrics();
      expect(perf.p50).toBeGreaterThan(0);
      expect(perf.p95).toBeGreaterThan(perf.p50);
      expect(perf.p99).toBeGreaterThan(perf.p95);
    });

    it('should calculate min/max', () => {
      const perf = searchAnalyticsService.getPerformanceMetrics();
      expect(perf.min).toBeLessThanOrEqual(perf.max);
      expect(perf.avg).toBeGreaterThan(perf.min);
      expect(perf.avg).toBeLessThan(perf.max);
    });
  });

  describe('Slow Query Detection', () => {
    beforeEach(() => {
      searchAnalyticsService.recordSearch('fast query', 10, 50);
      searchAnalyticsService.recordSearch('slow query 1', 10, 2000);
      searchAnalyticsService.recordSearch('slow query 2', 10, 1500);
    });

    it('should identify slow queries', () => {
      const slowQueries = searchAnalyticsService.getSlowQueries(1000);
      expect(slowQueries.length).toBe(2);
    });

    it('should respect threshold', () => {
      const slowQueries = searchAnalyticsService.getSlowQueries(2500);
      expect(slowQueries.length).toBe(0);
    });

    it('should limit results', () => {
      const slowQueries = searchAnalyticsService.getSlowQueries(1000, 1);
      expect(slowQueries.length).toBeLessThanOrEqual(1);
    });
  });

  describe('Click-Through Analysis', () => {
    beforeEach(() => {
      searchAnalyticsService.recordSearch('query 1', 10, 50, { resultClicked: true });
      searchAnalyticsService.recordSearch('query 1', 10, 50, { resultClicked: false });
      searchAnalyticsService.recordSearch('query 2', 10, 50, { resultClicked: true });
    });

    it('should calculate click rates', () => {
      const mostClicked = searchAnalyticsService.getMostClickedQueries(10);
      expect(mostClicked.length).toBeGreaterThan(0);

      const query1 = mostClicked.find((q) => q.query === 'query 1');
      expect(query1).toBeDefined();
      expect(query1?.clickRate).toBeCloseTo(0.5, 1); // 1 click out of 2
    });
  });

  describe('Metrics Management', () => {
    it('should clear metrics', () => {
      searchAnalyticsService.recordSearch('test', 10, 50);
      expect(searchAnalyticsService.getMetricsCount()).toBe(1);

      searchAnalyticsService.clearMetrics();
      expect(searchAnalyticsService.getMetricsCount()).toBe(0);
    });

    it('should provide summary', () => {
      searchAnalyticsService.recordSearch('test', 10, 50);
      const summary = searchAnalyticsService.getSummary();

      expect(summary.metrics).toBeDefined();
      expect(summary.performance).toBeDefined();
      expect(summary.topQueries).toBeDefined();
    });
  });
});
