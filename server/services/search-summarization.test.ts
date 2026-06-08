import { describe, it, expect, beforeEach } from "vitest";
import { SearchResultAggregatorService, SearchResult } from "./search-result-aggregator.service";
import { RankingService, RankedResult } from "./ranking.service";
import { SummarizationEngine } from "./summarization.service";
import { RecommendationEngine } from "./recommendation.service";
import { SourceAttributionService } from "./source-attribution.service";

describe("Search Summarization & Recommendation Engine", () => {
  let aggregator: SearchResultAggregatorService;
  let ranker: RankingService;
  let summarizer: SummarizationEngine;
  let recommender: RecommendationEngine;
  let attribution: SourceAttributionService;

  const mockSearchResults: SearchResult[] = [
    {
      id: "post-1",
      domain: "posts",
      title: "How to Learn React",
      description: "A comprehensive guide to learning React framework",
      content: "React is a JavaScript library for building user interfaces...",
      author: { id: "user-1", name: "John Doe", avatar: "avatar.jpg" },
      metadata: {
        createdAt: Date.now() - 24 * 60 * 60 * 1000,
        views: 5000,
        likes: 250,
        comments: 50,
        shares: 30,
        tags: ["react", "javascript", "tutorial"],
      },
      permissions: { canView: true, canLike: true, canComment: true, canShare: true },
    },
    {
      id: "product-1",
      domain: "marketplace",
      title: "React Book",
      description: "Best-selling React programming book",
      author: { id: "seller-1", name: "Tech Books Inc" },
      metadata: {
        createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
        price: 49.99,
        rating: 4.8,
        views: 2000,
        likes: 150,
        comments: 20,
      },
      permissions: { canView: true, canLike: true },
    },
    {
      id: "video-1",
      domain: "videos",
      title: "React Tutorial for Beginners",
      description: "Complete React tutorial from scratch",
      author: { id: "creator-1", name: "Code Academy" },
      metadata: {
        createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
        views: 15000,
        likes: 800,
        comments: 200,
        shares: 100,
      },
      permissions: { canView: true, canLike: true, canComment: true },
    },
  ];

  beforeEach(() => {
    aggregator = new SearchResultAggregatorService();
    ranker = new RankingService();
    summarizer = new SummarizationEngine();
    recommender = new RecommendationEngine();
    attribution = new SourceAttributionService();
  });

  describe("SearchResultAggregator", () => {
    it("should aggregate results from multiple domains", () => {
      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      expect(aggregated.results).toHaveLength(3);
      expect(aggregated.totalCount).toBe(3);
      expect(aggregated.byDomain.posts).toBe(1);
      expect(aggregated.byDomain.marketplace).toBe(1);
      expect(aggregated.byDomain.videos).toBe(1);
    });

    it("should deduplicate results", () => {
      const aggregated = aggregator.aggregateResults(
        "react",
        {
          posts: [mockSearchResults[0], mockSearchResults[0]],
        },
        { deduplicate: true }
      );

      expect(aggregated.results).toHaveLength(1);
      expect(aggregated.deduplicationCount).toBe(1);
    });

    it("should filter by permission", () => {
      const restrictedResult: SearchResult = {
        ...mockSearchResults[0],
        permissions: { canView: false },
      };

      const aggregated = aggregator.aggregateResults(
        "react",
        {
          posts: [mockSearchResults[0], restrictedResult],
        },
        { filterByPermission: true }
      );

      expect(aggregated.results).toHaveLength(1);
      expect(aggregated.filteredCount).toBe(1);
    });

    it("should group results by domain", () => {
      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const grouped = aggregator.groupByDomain(aggregated);
      expect(grouped.posts).toHaveLength(1);
      expect(grouped.marketplace).toHaveLength(1);
      expect(grouped.videos).toHaveLength(1);
    });

    it("should get statistics", () => {
      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const stats = aggregator.getStatistics(aggregated);
      expect(stats.totalResults).toBe(3);
      expect(stats.byDomain.posts).toBe(1);
      expect(stats.averageEngagement).toBeDefined();
    });
  });

  describe("RankingService", () => {
    it("should rank results by relevance", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");

      expect(ranked).toHaveLength(3);
      expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
      expect(ranked[0].rankingFactors).toBeDefined();
    });

    it("should calculate relevance factor", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");

      ranked.forEach((result) => {
        expect(result.rankingFactors.relevance).toBeGreaterThanOrEqual(0);
        expect(result.rankingFactors.relevance).toBeLessThanOrEqual(1);
      });
    });

    it("should calculate recency factor", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");

      ranked.forEach((result) => {
        expect(result.rankingFactors.recency).toBeGreaterThanOrEqual(0);
        expect(result.rankingFactors.recency).toBeLessThanOrEqual(1);
      });
    });

    it("should calculate popularity factor", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");

      ranked.forEach((result) => {
        expect(result.rankingFactors.popularity).toBeGreaterThanOrEqual(0);
        expect(result.rankingFactors.popularity).toBeLessThanOrEqual(1);
      });
    });

    it("should get score distribution", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");
      const distribution = ranker.getScoreDistribution(ranked);

      expect(distribution.min).toBeLessThanOrEqual(distribution.max);
      expect(distribution.avg).toBeGreaterThan(0);
      expect(distribution.distribution).toBeDefined();
    });

    it("should re-rank with custom weights", () => {
      const ranked = ranker.rankResults(mockSearchResults, "react");
      const reranked = ranker.reRank(ranked, { relevanceWeight: 0.8 });

      expect(reranked).toHaveLength(ranked.length);
      expect(reranked[0].score).toBeGreaterThanOrEqual(0);
    });
  });

  describe("SummarizationEngine", () => {
    it("should generate summary from results", () => {
      const summary = summarizer.generateSummary(mockSearchResults, "react");

      expect(summary.short).toBeDefined();
      expect(summary.short.length).toBeGreaterThan(0);
      expect(summary.detailed).toBeDefined();
      expect(summary.highlights).toBeDefined();
      expect(summary.confidence).toBeGreaterThanOrEqual(0);
      expect(summary.confidence).toBeLessThanOrEqual(1);
    });

    it("should generate short summary", () => {
      const summary = summarizer.generateSummary(mockSearchResults, "react");

      expect(summary.short).toContain("react");
      expect(summary.short.split(".").length).toBeGreaterThanOrEqual(1);
    });

    it("should generate highlights", () => {
      const summary = summarizer.generateSummary(mockSearchResults, "react");

      expect(summary.highlights).toHaveLength(3);
      summary.highlights.forEach((highlight) => {
        expect(highlight).toBeDefined();
        expect(highlight.length).toBeGreaterThan(0);
      });
    });

    it("should extract key points", () => {
      const summary = summarizer.generateSummary(mockSearchResults, "react");

      expect(summary.keyPoints).toBeDefined();
      expect(Array.isArray(summary.keyPoints)).toBe(true);
    });

    it("should handle empty results", () => {
      const summary = summarizer.generateSummary([], "react");

      expect(summary.short).toContain("No results");
      expect(summary.confidence).toBe(0);
    });

    it("should generate domain-specific summaries", () => {
      const postsSummary = summarizer.generateDomainSummary(mockSearchResults, "posts");
      const videosSummary = summarizer.generateDomainSummary(mockSearchResults, "videos");
      const marketplaceSummary = summarizer.generateDomainSummary(
        mockSearchResults,
        "marketplace"
      );

      expect(postsSummary).toContain("post");
      expect(videosSummary).toContain("video");
      expect(marketplaceSummary).toContain("marketplace");
    });
  });

  describe("RecommendationEngine", () => {
    it("should generate recommendations", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");

      expect(recommendations.recommendations).toBeDefined();
      expect(recommendations.recommendations.length).toBeGreaterThan(0);
      expect(recommendations.totalCount).toBeGreaterThan(0);
    });

    it("should include all domains in recommendations", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");

      expect(recommendations.byDomain).toBeDefined();
      expect(recommendations.byDomain.posts).toBeDefined();
      expect(recommendations.byDomain.marketplace).toBeDefined();
      expect(recommendations.byDomain.videos).toBeDefined();
    });

    it("should calculate relevance scores", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");

      recommendations.recommendations.forEach((rec) => {
        expect(rec.relevanceScore).toBeGreaterThanOrEqual(0);
        expect(rec.relevanceScore).toBeLessThanOrEqual(1);
      });
    });

    it("should calculate confidence scores", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");

      recommendations.recommendations.forEach((rec) => {
        expect(rec.confidence).toBeGreaterThanOrEqual(0);
        expect(rec.confidence).toBeLessThanOrEqual(1);
      });
    });

    it("should get diversified recommendations", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");
      const diversified = recommender.getDiversifiedRecommendations(recommendations, 3);

      expect(diversified.length).toBeLessThanOrEqual(3);
      // Check for domain diversity
      const domains = diversified.map((r) => r.domain);
      expect(new Set(domains).size).toBeGreaterThan(1);
    });

    it("should get high confidence recommendations", () => {
      const recommendations = recommender.generateRecommendations(mockSearchResults, "react");
      const highConfidence = recommender.getHighConfidenceRecommendations(
        recommendations,
        0.6
      );

      highConfidence.forEach((rec) => {
        expect(rec.confidence).toBeGreaterThanOrEqual(0.6);
      });
    });
  });

  describe("SourceAttributionService", () => {
    it("should create attribution from results", () => {
      const attr = attribution.createAttribution(mockSearchResults);

      expect(attr.sources).toHaveLength(3);
      expect(attr.totalSources).toBe(3);
      expect(attr.verifiedSources).toBe(3);
      expect(attr.averageConfidence).toBeGreaterThan(0);
    });

    it("should verify all sources are verified", () => {
      const attr = attribution.createAttribution(mockSearchResults);

      attr.sources.forEach((source) => {
        expect(source.verified).toBe(true);
      });
    });

    it("should calculate confidence for each source", () => {
      const attr = attribution.createAttribution(mockSearchResults);

      attr.sources.forEach((source) => {
        expect(source.confidence).toBeGreaterThanOrEqual(0);
        expect(source.confidence).toBeLessThanOrEqual(1);
      });
    });

    it("should format citations", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const citations = attribution.formatCitations(attr);

      expect(citations).toContain("Sources:");
      expect(citations).toContain("React");
    });

    it("should verify attribution", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const verification = attribution.verifyAttribution(attr);

      expect(verification.valid).toBe(true);
      expect(verification.hallucinated).toBe(false);
      expect(verification.issues).toHaveLength(0);
    });

    it("should get sources by domain", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const postSources = attribution.getSourcesByDomain(attr, "posts");

      expect(postSources).toHaveLength(1);
      expect(postSources[0].domain).toBe("posts");
    });

    it("should get high confidence sources", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const highConfidence = attribution.getHighConfidenceSources(attr, 0.7);

      highConfidence.forEach((source) => {
        expect(source.confidence).toBeGreaterThanOrEqual(0.7);
      });
    });

    it("should merge attributions", () => {
      const attr1 = attribution.createAttribution([mockSearchResults[0]]);
      const attr2 = attribution.createAttribution([mockSearchResults[1]]);
      const merged = attribution.mergeAttributions(attr1, attr2);

      expect(merged.sources).toHaveLength(2);
      expect(merged.totalSources).toBe(2);
    });

    it("should check if attribution is valid for response", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const valid = attribution.isValidForResponse(attr);

      expect(valid).toBe(true);
    });

    it("should get attribution summary", () => {
      const attr = attribution.createAttribution(mockSearchResults);
      const summary = attribution.getSummary(attr);

      expect(summary.totalSources).toBe(3);
      expect(summary.verifiedSources).toBe(3);
      expect(summary.unverifiedSources).toBe(0);
      expect(summary.averageConfidence).toBeGreaterThan(0);
    });
  });

  describe("Pipeline Integration", () => {
    it("should complete full pipeline", () => {
      // 1. Aggregate
      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      expect(aggregated.results).toHaveLength(3);

      // 2. Rank
      const ranked = ranker.rankResults(aggregated.results, "react");
      expect(ranked[0].score).toBeGreaterThanOrEqual(0);

      // 3. Summarize
      const summary = summarizer.generateSummary(ranked, "react");
      expect(summary.short).toBeDefined();

      // 4. Recommend
      const recommendations = recommender.generateRecommendations(ranked, "react");
      expect(recommendations.recommendations.length).toBeGreaterThan(0);

      // 5. Attribute
      const attr = attribution.createAttribution(ranked);
      expect(attr.sources).toHaveLength(3);

      // Verify
      const verification = attribution.verifyAttribution(attr);
      expect(verification.valid).toBe(true);
    });

    it("should handle empty results gracefully", () => {
      const aggregated = aggregator.aggregateResults("nonexistent", {});
      const summary = summarizer.generateSummary(aggregated.results, "nonexistent");
      const recommendations = recommender.generateRecommendations(
        aggregated.results,
        "nonexistent"
      );

      expect(summary.short).toContain("No results");
      expect(recommendations.recommendations).toHaveLength(0);
    });

    it("should maintain data consistency through pipeline", () => {
      const aggregated = aggregator.aggregateResults("react", {
        posts: [mockSearchResults[0]],
        marketplace: [mockSearchResults[1]],
        videos: [mockSearchResults[2]],
      });

      const ranked = ranker.rankResults(aggregated.results, "react");
      const attr = attribution.createAttribution(ranked);

      // All ranked results should have corresponding sources
      ranked.forEach((result) => {
        const source = attr.sources.find((s) => s.id === result.id);
        expect(source).toBeDefined();
      });
    });
  });

  describe("Error Handling", () => {
    it("should handle missing sources gracefully", () => {
      const attr = attribution.createEmpty();
      const verification = attribution.verifyAttribution(attr);

      expect(verification.valid).toBe(false);
      expect(verification.issues.length).toBeGreaterThan(0);
    });

    it("should handle invalid citations", () => {
      const attr = attribution.createAttribution([mockSearchResults[0]]);

      expect(() => {
        attribution.addCitation(attr, "text", "invalid-id", 0);
      }).toThrow();
    });

    it("should handle empty aggregation", () => {
      const aggregated = aggregator.aggregateResults("test", {});

      expect(aggregated.results).toHaveLength(0);
      expect(aggregated.totalCount).toBe(0);
    });
  });
});
