import { describe, it, expect, beforeEach } from "vitest";
import { SearchResultAggregatorService, SearchResult } from "./search-result-aggregator.service";
import { RankingService } from "./ranking.service";
import { SummarizationEngine } from "./summarization.service";
import { RecommendationEngine } from "./recommendation.service";
import { SourceAttributionService } from "./source-attribution.service";
import { UsageAnalyticsService } from "./usage-analytics.service";

/**
 * End-to-End Integration Tests for Ask Sonesaye Pipeline
 *
 * Tests the complete flow from raw search results to final AI response
 */
describe("Ask Sonesaye Pipeline - End-to-End Integration", () => {
  let aggregator: SearchResultAggregatorService;
  let ranker: RankingService;
  let summarizer: SummarizationEngine;
  let recommender: RecommendationEngine;
  let attribution: SourceAttributionService;
  let analytics: UsageAnalyticsService;

  const mockSearchResults: SearchResult[] = [
    {
      id: "post-1",
      domain: "posts",
      title: "Getting Started with React",
      description: "Learn React basics and build your first component",
      content: "React is a JavaScript library for building user interfaces with components...",
      author: { id: "user-1", name: "Alice Developer", avatar: "alice.jpg" },
      metadata: {
        createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
        views: 10000,
        likes: 500,
        comments: 150,
        shares: 80,
        tags: ["react", "javascript", "tutorial", "beginner"],
      },
      url: "https://platform.com/posts/post-1",
      permissions: { canView: true, canLike: true, canComment: true, canShare: true },
    },
    {
      id: "product-1",
      domain: "marketplace",
      title: "React.js Mastery Course",
      description: "Complete online course for mastering React development",
      author: { id: "seller-1", name: "Tech Academy" },
      metadata: {
        createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
        price: 99.99,
        rating: 4.8,
        views: 5000,
        likes: 200,
        comments: 50,
        category: "education",
      },
      url: "https://platform.com/marketplace/product-1",
      permissions: { canView: true, canLike: true },
    },
    {
      id: "video-1",
      domain: "videos",
      title: "React Hooks Deep Dive",
      description: "Advanced React Hooks tutorial for experienced developers",
      author: { id: "creator-1", name: "Code Master" },
      metadata: {
        createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
        views: 50000,
        likes: 2000,
        comments: 500,
        shares: 300,
        tags: ["react", "hooks", "advanced"],
      },
      url: "https://platform.com/videos/video-1",
      permissions: { canView: true, canLike: true, canComment: true },
    },
    {
      id: "page-1",
      domain: "pages",
      title: "React Official Documentation",
      description: "Official React documentation and API reference",
      author: { id: "org-1", name: "React Team" },
      metadata: {
        createdAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
        views: 100000,
        likes: 5000,
        comments: 200,
      },
      url: "https://react.dev",
      permissions: { canView: true },
    },
    {
      id: "group-1",
      domain: "groups",
      title: "React Developers Community",
      description: "Community for React developers to share knowledge",
      metadata: {
        createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
        views: 50000,
        likes: 1000,
        comments: 5000,
      },
      url: "https://platform.com/groups/group-1",
      permissions: { canView: true, canLike: true, canComment: true },
    },
  ];

  beforeEach(() => {
    aggregator = new SearchResultAggregatorService();
    ranker = new RankingService();
    summarizer = new SummarizationEngine();
    recommender = new RecommendationEngine();
    attribution = new SourceAttributionService();
    analytics = new UsageAnalyticsService();
  });

  describe("Complete Pipeline Flow", () => {
    it("should process query through entire pipeline", () => {
      const query = "react";

      // Step 1: Aggregate
      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
        pages: [mockSearchResults[3]],
        groups: [mockSearchResults[4]],
      });

      expect(aggregated.results).toHaveLength(5);
      expect(aggregated.totalCount).toBe(5);

      // Step 2: Rank
      const ranked = ranker.rankResults(aggregated.results, query);

      expect(ranked).toHaveLength(5);
      expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[4].score);

      // Step 3: Summarize
      const summary = summarizer.generateSummary(ranked, query);

      expect(summary.short).toBeDefined();
      expect(summary.detailed).toBeDefined();
      expect(summary.highlights).toHaveLength(3);
      expect(summary.confidence).toBeGreaterThan(0);

      // Step 4: Recommend
      const recommendations = recommender.generateRecommendations(ranked, query);

      expect(recommendations.recommendations).toHaveLength(5);
      expect(recommendations.byDomain.posts).toHaveLength(1);
      expect(recommendations.byDomain.marketplace).toHaveLength(1);
      expect(recommendations.byDomain.videos).toHaveLength(1);

      // Step 5: Attribute
      const attr = attribution.createAttribution(ranked);

      expect(attr.sources).toHaveLength(5);
      expect(attr.verifiedSources).toBe(5);
      expect(attr.averageConfidence).toBeGreaterThan(0);

      // Step 6: Verify
      const verification = attribution.verifyAttribution(attr);

      expect(verification.valid).toBe(true);
      expect(verification.hallucinated).toBe(false);
    });

    it("should produce valid response format", () => {
      const query = "react";
      const startTime = Date.now();

      // Execute pipeline
      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const summary = summarizer.generateSummary(ranked, query);
      const recommendations = recommender.generateRecommendations(ranked, query);
      const attr = attribution.createAttribution(ranked);
      const responseTime = Date.now() - startTime;

      // Build response
      const response = {
        summary: summary.short,
        detailedSummary: summary.detailed,
        highlights: summary.highlights,
        keyPoints: summary.keyPoints,
        recommendations: recommendations.recommendations.slice(0, 5),
        sources: attr.sources,
        citations: attribution.formatCitations(attr),
        confidence: attr.averageConfidence,
        responseTime,
      };

      // Validate response structure
      expect(response.summary).toBeDefined();
      expect(response.summary).toContain("react");
      expect(response.detailedSummary).toBeDefined();
      expect(response.highlights).toHaveLength(3);
      expect(response.recommendations).toBeDefined();
      expect(response.sources).toHaveLength(3);
      expect(response.citations).toContain("Sources:");
      expect(response.confidence).toBeGreaterThan(0.7);
      expect(response.responseTime).toBeGreaterThan(0);

      // Track analytics
      analytics.trackEvent({
        userId: "test-user",
        eventType: "search",
        timestamp: Date.now(),
        query,
        resultCount: ranked.length,
        responseTime,
        confidence: response.confidence,
        sourceCount: attr.sources.length,
        recommendationCount: recommendations.recommendations.length,
      });

      const metrics = analytics.getMetrics();
      expect(metrics.totalEvents).toBe(1);
      expect(metrics.eventsByType.search).toBe(1);
    });
  });

  describe("Multi-Domain Handling", () => {
    it("should handle results from all domains", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
        pages: [mockSearchResults[3]],
        groups: [mockSearchResults[4]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const recommendations = recommender.generateRecommendations(ranked, query);

      // Verify all domains are represented
      expect(recommendations.byDomain.posts.length).toBeGreaterThan(0);
      expect(recommendations.byDomain.marketplace.length).toBeGreaterThan(0);
      expect(recommendations.byDomain.videos.length).toBeGreaterThan(0);
      expect(recommendations.byDomain.pages.length).toBeGreaterThan(0);
      expect(recommendations.byDomain.groups.length).toBeGreaterThan(0);
    });

    it("should generate domain-specific summaries", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const postsSummary = summarizer.generateDomainSummary(aggregated.results, "posts");
      const marketplaceSummary = summarizer.generateDomainSummary(
        aggregated.results,
        "marketplace"
      );
      const videosSummary = summarizer.generateDomainSummary(aggregated.results, "videos");

      expect(postsSummary).toContain("post");
      expect(marketplaceSummary).toContain("marketplace");
      expect(videosSummary).toContain("video");
    });
  });

  describe("Quality Assurance", () => {
    it("should maintain data integrity through pipeline", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const attr = attribution.createAttribution(ranked);

      // Verify all ranked results have corresponding sources
      ranked.forEach((result) => {
        const source = attr.sources.find((s) => s.id === result.id);
        expect(source).toBeDefined();
        expect(source?.domain).toBe(result.domain);
        expect(source?.title).toBe(result.title);
      });
    });

    it("should prevent hallucinations", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const attr = attribution.createAttribution(ranked);
      const verification = attribution.verifyAttribution(attr);

      expect(verification.valid).toBe(true);
      expect(verification.hallucinated).toBe(false);
      expect(verification.issues).toHaveLength(0);
    });

    it("should handle permission filtering", () => {
      const restrictedResult: SearchResult = {
        ...mockSearchResults[0],
        permissions: { canView: false },
      };

      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0], restrictedResult],
      });

      expect(aggregated.results).toHaveLength(1);
      expect(aggregated.filteredCount).toBe(1);
    });
  });

  describe("Performance Metrics", () => {
    it("should complete pipeline within reasonable time", () => {
      const query = "react";
      const startTime = Date.now();

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const summary = summarizer.generateSummary(ranked, query);
      const recommendations = recommender.generateRecommendations(ranked, query);
      const attr = attribution.createAttribution(ranked);

      const totalTime = Date.now() - startTime;

      expect(totalTime).toBeLessThan(5000); // Should complete in less than 5 seconds
    });

    it("should track response times in analytics", () => {
      const query = "react";
      const startTime = Date.now();

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const responseTime = Date.now() - startTime;

      analytics.trackEvent({
        userId: "test-user",
        eventType: "search",
        timestamp: Date.now(),
        query,
        responseTime,
        confidence: 0.85,
      });

      const metrics = analytics.getMetrics();
      expect(metrics.averageResponseTime).toBeGreaterThan(0);
    });
  });

  describe("Error Recovery", () => {
    it("should handle empty results gracefully", () => {
      const query = "nonexistent";

      const aggregated = aggregator.aggregateResults(query, {});

      expect(aggregated.results).toHaveLength(0);

      const summary = summarizer.generateSummary(aggregated.results, query);

      expect(summary.short).toContain("No results");
      expect(summary.confidence).toBe(0);
    });

    it("should handle missing metadata gracefully", () => {
      const minimalResult: SearchResult = {
        id: "minimal-1",
        domain: "posts",
        title: "Minimal Post",
        metadata: {
          createdAt: Date.now(),
        },
        permissions: { canView: true },
      };

      const ranked = ranker.rankResults([minimalResult], "test");

      expect(ranked).toHaveLength(1);
      expect(ranked[0].score).toBeGreaterThan(0);
    });

    it("should handle single result gracefully", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);
      const summary = summarizer.generateSummary(ranked, query);
      const recommendations = recommender.generateRecommendations(ranked, query);

      expect(summary.short).toBeDefined();
      expect(recommendations.recommendations).toBeDefined();
    });
  });

  describe("Analytics Integration", () => {
    it("should track complete user journey", () => {
      const userId = "user-123";
      const query = "react";

      // Track search event
      analytics.trackEvent({
        userId,
        eventType: "search",
        timestamp: Date.now(),
        query,
        resultCount: 5,
        responseTime: 200,
        confidence: 0.85,
      });

      // Track recommendation click
      analytics.trackEvent({
        userId,
        eventType: "recommendation_click",
        timestamp: Date.now(),
      });

      // Track positive feedback
      analytics.trackEvent({
        userId,
        eventType: "feedback_positive",
        timestamp: Date.now(),
      });

      const userMetrics = analytics.getUserMetrics(userId);

      expect(userMetrics.totalEvents).toBe(3);
      expect(userMetrics.eventsByType.search).toBe(1);
      expect(userMetrics.eventsByType.recommendation_click).toBe(1);
      expect(userMetrics.feedbackScore).toBeGreaterThan(0);
    });

    it("should calculate feature adoption", () => {
      const events = [
        { userId: "u1", eventType: "chat" as const, timestamp: Date.now() },
        { userId: "u2", eventType: "search" as const, timestamp: Date.now() },
        { userId: "u3", eventType: "summarize" as const, timestamp: Date.now() },
        { userId: "u4", eventType: "recommend" as const, timestamp: Date.now() },
        { userId: "u5", eventType: "help" as const, timestamp: Date.now() },
      ];

      events.forEach((event) => {
        analytics.trackEvent(event);
      });

      const adoption = analytics.getFeatureAdoptionRate();

      expect(adoption.chat).toBeGreaterThan(0);
      expect(adoption.search).toBeGreaterThan(0);
      expect(adoption.summarize).toBeGreaterThan(0);
      expect(adoption.recommend).toBeGreaterThan(0);
      expect(adoption.help).toBeGreaterThan(0);
    });
  });

  describe("Consistency Validation", () => {
    it("should maintain consistency across pipeline stages", () => {
      const query = "react";

      // Stage 1: Aggregation
      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const aggregatedIds = new Set(aggregated.results.map((r) => r.id));

      // Stage 2: Ranking
      const ranked = ranker.rankResults(aggregated.results, query);
      const rankedIds = new Set(ranked.map((r) => r.id));

      // Stage 3: Attribution
      const attr = attribution.createAttribution(ranked);
      const sourceIds = new Set(attr.sources.map((s) => s.id));

      // Verify all IDs match
      expect(aggregatedIds).toEqual(rankedIds);
      expect(rankedIds).toEqual(sourceIds);
    });

    it("should preserve result order through ranking", () => {
      const query = "react";

      const aggregated = aggregator.aggregateResults(query, {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const ranked = ranker.rankResults(aggregated.results, query);

      // Top result should have highest score
      expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
      expect(ranked[1].score).toBeGreaterThanOrEqual(ranked[2].score);
    });
  });
});
