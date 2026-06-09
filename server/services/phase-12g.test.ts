import { describe, it, expect, beforeEach } from "vitest";
import { MLFeatureExtractionService } from "./ml-feature-extraction.service";
import { RankingEngineService } from "./ranking-engine.service";
import { EngagementPredictionService } from "./engagement-prediction.service";
import { RecommendationOptimizationService } from "./recommendation-optimization.service";
import { FeatureStoreService } from "./feature-store.service";
import { MLAnalyticsService } from "./ml-analytics.service";

describe("Phase 12G: ML Ranking & Intelligence Optimization", () => {
  let featureExtraction: MLFeatureExtractionService;
  let rankingEngine: RankingEngineService;
  let engagementPrediction: EngagementPredictionService;
  let recommendationOptimization: RecommendationOptimizationService;
  let featureStore: FeatureStoreService;
  let mlAnalytics: MLAnalyticsService;

  beforeEach(() => {
    featureExtraction = new MLFeatureExtractionService();
    rankingEngine = new RankingEngineService(featureExtraction);
    engagementPrediction = new EngagementPredictionService();
    recommendationOptimization = new RecommendationOptimizationService();
    featureStore = new FeatureStoreService();
    mlAnalytics = new MLAnalyticsService();
  });

  describe("Feature Extraction Service", () => {
    it("should extract content features", () => {
      const features = featureExtraction.extractContentFeatures({
        id: "post1",
        type: "post",
        likeCount: 10,
        commentCount: 5,
        shareCount: 2,
        viewCount: 100,
        createdAt: Date.now(),
        authorEngagementScore: 0.8,
        categoryRelevance: 0.7,
      });

      expect(features).toBeDefined();
      expect(features.contentId).toBe("post1");
      expect(features.engagementScore).toBeGreaterThanOrEqual(0);
      expect(features.type).toBe("post");
    });

    it("should extract user features", () => {
      const features = featureExtraction.extractUserFeatures({
        id: "user1",
        followerCount: 1000,
        followingCount: 500,
        lastActivityTime: Date.now(),
      });

      expect(features).toBeDefined();
      expect(features.userId).toBe("user1");
      expect(features.engagementScore).toBeGreaterThanOrEqual(0);
      expect(features.followerCount).toBe(1000);
    });

    it("should extract interaction features", () => {
      const features = featureExtraction.extractInteractionFeatures({
        userId: "user1",
        contentId: "post1",
        type: "like",
        timestamp: Date.now(),
      });

      expect(features).toBeDefined();
      expect(features.userId).toBe("user1");
      expect(features.contentId).toBe("post1");
      expect(features.interactionType).toBe("like");
    });

    it("should build feature vector", () => {
      const userFeatures = featureExtraction.extractUserFeatures({
        id: "user1",
        followerCount: 1000,
        followingCount: 500,
      });

      const contentFeatures = featureExtraction.extractContentFeatures({
        id: "post1",
        type: "post",
        likeCount: 10,
        viewCount: 100,
      });

      const vector = featureExtraction.buildFeatureVector(
        "user1",
        "post1",
        userFeatures,
        contentFeatures,
        []
      );

      expect(vector).toBeDefined();
      expect(vector.userId).toBe("user1");
      expect(vector.contentId).toBe("post1");
      expect(vector.features).toBeDefined();
    });
  });

  describe("Ranking Engine Service", () => {
    it("should rank results", () => {
      const userFeatures = featureExtraction.extractUserFeatures({
        id: "user1",
        followerCount: 1000,
        followingCount: 500,
      });

      const contentList = [
        {
          id: "post1",
          type: "post",
          likeCount: 10,
          viewCount: 100,
          interactions: [],
        },
        {
          id: "post2",
          type: "post",
          likeCount: 20,
          viewCount: 200,
          interactions: [],
        },
      ];

      const ranked = rankingEngine.rankResults("user1", contentList, userFeatures);
      expect(ranked).toBeDefined();
      expect(ranked.length).toBeGreaterThan(0);
      expect(ranked[0]).toHaveProperty("contentId");
      expect(ranked[0]).toHaveProperty("score");
    });

    it("should apply diversity penalty", () => {
      const results = [
        {
          contentId: "post1",
          score: 0.9,
          rank: 1,
          features: { content_category_relevance: 0.5 },
        },
        {
          contentId: "post2",
          score: 0.85,
          rank: 2,
          features: { content_category_relevance: 0.5 },
        },
        {
          contentId: "post3",
          score: 0.8,
          rank: 3,
          features: { content_category_relevance: 0.8 },
        },
      ];

      const diversified = rankingEngine.applyDiversityPenalty(results, 0.1);
      expect(diversified).toBeDefined();
      expect(diversified.length).toBe(3);
    });

    it("should get ranking statistics", () => {
      const userFeatures = featureExtraction.extractUserFeatures({
        id: "user1",
        followerCount: 1000,
        followingCount: 500,
      });

      const contentList = [
        {
          id: "post1",
          type: "post",
          likeCount: 10,
          viewCount: 100,
          interactions: [],
        },
      ];

      rankingEngine.rankResults("user1", contentList, userFeatures);
      const stats = rankingEngine.getMetrics();
      expect(stats).toBeDefined();
      expect(stats).toHaveProperty("totalRankings");
      expect(stats.totalRankings).toBeGreaterThan(0);
    });
  });

  describe("Engagement Prediction Service", () => {
    it("should predict engagement probabilities", () => {
      const prediction = engagementPrediction.predictEngagement(
        "user1",
        "post1",
        {
          userEngagementScore: 0.7,
          contentEngagementScore: 0.8,
          userInterestMatch: 0.75,
          contentRecency: 0.9,
          userActivityLevel: 0.6,
          contentQuality: 0.85,
          socialSignals: 0.7,
          contextualRelevance: 0.8,
        }
      );

      expect(prediction).toBeDefined();
      expect(prediction.clickProbability).toBeGreaterThanOrEqual(0);
      expect(prediction.clickProbability).toBeLessThanOrEqual(1);
      expect(prediction.likeProbability).toBeGreaterThanOrEqual(0);
      expect(prediction.likeProbability).toBeLessThanOrEqual(1);
    });

    it("should cache predictions", () => {
      const signals = {
        userEngagementScore: 0.7,
        contentEngagementScore: 0.8,
        userInterestMatch: 0.75,
        contentRecency: 0.9,
        userActivityLevel: 0.6,
        contentQuality: 0.85,
        socialSignals: 0.7,
        contextualRelevance: 0.8,
      };

      const prediction1 = engagementPrediction.predictEngagement("user1", "post1", signals);
      const prediction2 = engagementPrediction.predictEngagement("user1", "post1", signals);

      expect(prediction1).toEqual(prediction2);
    });

    it("should get cache size", () => {
      engagementPrediction.predictEngagement("user1", "post1", {
        userEngagementScore: 0.7,
        contentEngagementScore: 0.8,
        userInterestMatch: 0.75,
        contentRecency: 0.9,
        userActivityLevel: 0.6,
        contentQuality: 0.85,
        socialSignals: 0.7,
        contextualRelevance: 0.8,
      });

      const size = engagementPrediction.getCacheSize();
      expect(size).toBeGreaterThan(0);
    });
  });

  describe("Recommendation Optimization Service", () => {
    it("should optimize recommendations", () => {
      const recommendations = [
        { contentId: "post1", score: 0.8 },
        { contentId: "post2", score: 0.6 },
        { contentId: "post3", score: 0.9 },
      ];

      const result = recommendationOptimization.optimizeRecommendations(recommendations, {
        clicks: ["post1"],
        likes: ["post3"],
      });

      expect(result).toBeDefined();
      expect(result.recommendations.length).toBe(3);
      expect(result.precision).toBeGreaterThanOrEqual(0);
      expect(result.precision).toBeLessThanOrEqual(1);
    });

    it("should record engagement metrics", () => {
      recommendationOptimization.recordEngagement("post1", "click");
      recommendationOptimization.recordEngagement("post1", "like");

      const metrics = recommendationOptimization.getMetrics("post1");
      expect(metrics).toBeDefined();
      expect(metrics?.clickCount).toBe(1);
      expect(metrics?.likeCount).toBe(1);
    });

    it("should evaluate recommendations quality", () => {
      const recommendations = [
        { contentId: "post1", score: 0.8 },
        { contentId: "post2", score: 0.6 },
        { contentId: "post3", score: 0.9 },
      ];

      const metrics = recommendationOptimization.evaluateRecommendations(recommendations, {
        clicks: ["post1", "post3"],
      });

      expect(metrics).toBeDefined();
      expect(metrics.precision).toBeGreaterThanOrEqual(0);
      expect(metrics.recall).toBeGreaterThanOrEqual(0);
      expect(metrics.f1Score).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Feature Store Service", () => {
    it("should store feature vector", () => {
      const vector = featureStore.storeFeatureVector("user1", "user", {
        age: 25,
        followerCount: 1000,
        isVerified: true,
      });

      expect(vector).toBeDefined();
      expect(vector.entityId).toBe("user1");
      expect(vector.entityType).toBe("user");
      expect(vector.features).toHaveProperty("age");
    });

    it("should retrieve feature vector", () => {
      featureStore.storeFeatureVector("user1", "user", {
        age: 25,
        followerCount: 1000,
      });

      const vector = featureStore.getFeatureVector("user1", "user");
      expect(vector).toBeDefined();
      expect(vector?.entityId).toBe("user1");
    });

    it("should update feature in vector", () => {
      featureStore.storeFeatureVector("user1", "user", {
        age: 25,
      });

      featureStore.updateFeature("user1", "user", "age", 26);

      const vector = featureStore.getFeatureVector("user1", "user");
      expect(vector?.features.age.value).toBe(26);
    });

    it("should calculate feature statistics", () => {
      featureStore.storeFeatureVector("user1", "user", { age: 25 });
      featureStore.storeFeatureVector("user2", "user", { age: 30 });
      featureStore.storeFeatureVector("user3", "user", { age: 35 });

      const stats = featureStore.getFeatureStatistics("age");
      expect(stats).toBeDefined();
      expect(stats?.mean).toBe(30);
      expect(stats?.count).toBe(3);
    });

    it("should normalize feature vector", () => {
      featureStore.storeFeatureVector("user1", "user", { age: 25 });
      featureStore.storeFeatureVector("user2", "user", { age: 30 });
      featureStore.storeFeatureVector("user3", "user", { age: 35 });

      const vector = featureStore.getFeatureVector("user1", "user");
      if (vector) {
        const normalized = featureStore.normalizeFeatureVector(vector);
        expect(normalized.age).toBeGreaterThanOrEqual(0);
        expect(normalized.age).toBeLessThanOrEqual(1);
      }
    });

    it("should get store statistics", () => {
      featureStore.storeFeatureVector("user1", "user", { age: 25 });
      featureStore.storeFeatureVector("content1", "content", { views: 100 });

      const stats = featureStore.getStatistics();
      expect(stats.totalVectors).toBe(2);
      expect(stats.vectorsByType.user).toBe(1);
      expect(stats.vectorsByType.content).toBe(1);
    });
  });

  describe("ML Analytics Service", () => {
    it("should record ranking metrics", () => {
      const metrics = mlAnalytics.recordRankingMetrics({
        mrr: 0.8,
        ndcg: 0.85,
        precision: 0.9,
        recall: 0.75,
        f1Score: 0.82,
        mapScore: 0.88,
        modelVersion: "v1.0",
      });

      expect(metrics).toBeDefined();
      expect(metrics.mrr).toBe(0.8);
      expect(metrics.timestamp).toBeGreaterThan(0);
    });

    it("should record feature usage", () => {
      mlAnalytics.recordFeatureUsage("feature1", 0.5);
      mlAnalytics.recordFeatureUsage("feature1", 0.7);
      mlAnalytics.recordFeatureUsage("feature1", 0.6);

      const usage = mlAnalytics.getFeatureUsageMetrics("feature1");
      expect(usage).toBeDefined();
      expect(usage?.usageCount).toBe(3);
      expect(usage?.averageValue).toBeCloseTo(0.6, 1);
    });

    it("should generate performance report", () => {
      mlAnalytics.recordRankingMetrics({
        mrr: 0.8,
        ndcg: 0.85,
        precision: 0.9,
        recall: 0.75,
        f1Score: 0.82,
        mapScore: 0.88,
        modelVersion: "v1.0",
      });

      const report = mlAnalytics.getPerformanceReport("v1.0");
      expect(report).toBeDefined();
      expect(report.modelVersion).toBe("v1.0");
      expect(report.totalPredictions).toBe(1);
      expect(report.averageMRR).toBe(0.8);
    });

    it("should get analytics summary", () => {
      mlAnalytics.recordRankingMetrics({
        mrr: 0.8,
        ndcg: 0.85,
        precision: 0.9,
        recall: 0.75,
        f1Score: 0.82,
        mapScore: 0.88,
        modelVersion: "v1.0",
      });

      mlAnalytics.recordFeatureUsage("feature1", 0.5);

      const summary = mlAnalytics.getAnalyticsSummary();
      expect(summary).toBeDefined();
      expect(summary.totalMetricsRecorded).toBe(1);
      expect(summary.uniqueFeatures).toBe(1);
    });

    it("should compare model versions", () => {
      mlAnalytics.recordRankingMetrics({
        mrr: 0.8,
        ndcg: 0.85,
        precision: 0.9,
        recall: 0.75,
        f1Score: 0.82,
        mapScore: 0.88,
        modelVersion: "v1.0",
      });

      mlAnalytics.recordRankingMetrics({
        mrr: 0.85,
        ndcg: 0.90,
        precision: 0.92,
        recall: 0.80,
        f1Score: 0.86,
        mapScore: 0.91,
        modelVersion: "v2.0",
      });

      const comparison = mlAnalytics.compareModelVersions("v1.0", "v2.0");
      expect(comparison).toBeDefined();
      expect(comparison.version1.modelVersion).toBe("v1.0");
      expect(comparison.version2.modelVersion).toBe("v2.0");
      expect(comparison.improvement.ndcg).toBeGreaterThan(0);
    });
  });

  describe("Integration Tests", () => {
    it("should work together in a ranking pipeline", () => {
      // Extract features
      const contentFeatures = featureExtraction.extractContentFeatures({
        id: "post1",
        type: "post",
        likeCount: 10,
        viewCount: 100,
        createdAt: Date.now(),
        authorEngagementScore: 0.8,
        categoryRelevance: 0.7,
      });

      // Store features
      featureStore.storeFeatureVector("post1", "content", {
        views: 100,
        likes: 10,
        comments: 5,
      });

      // Predict engagement
      const prediction = engagementPrediction.predictEngagement("user1", "post1", {
        userEngagementScore: 0.7,
        contentEngagementScore: 0.8,
        userInterestMatch: 0.75,
        contentRecency: 0.9,
        userActivityLevel: 0.6,
        contentQuality: 0.85,
        socialSignals: 0.7,
        contextualRelevance: 0.8,
      });

      // Record metrics
      mlAnalytics.recordRankingMetrics({
        mrr: 0.8,
        ndcg: 0.85,
        precision: 0.9,
        recall: 0.75,
        f1Score: 0.82,
        mapScore: 0.88,
        modelVersion: "v1.0",
      });

      expect(contentFeatures).toBeDefined();
      expect(prediction).toBeDefined();
      expect(prediction.overallEngagementScore).toBeGreaterThanOrEqual(0);
    });

    it("should handle optimization workflow", () => {
      // Record some engagement
      recommendationOptimization.recordEngagement("post1", "click");
      recommendationOptimization.recordEngagement("post2", "like");
      recommendationOptimization.recordEngagement("post3", "conversion");

      // Optimize recommendations
      const recommendations = [
        { contentId: "post1", score: 0.8 },
        { contentId: "post2", score: 0.6 },
        { contentId: "post3", score: 0.9 },
      ];

      const result = recommendationOptimization.optimizeRecommendations(recommendations, {
        clicks: ["post1"],
        likes: ["post2"],
        conversions: ["post3"],
      });

      expect(result).toBeDefined();
      expect(result.recommendations.length).toBe(3);
      expect(result.precision).toBeGreaterThan(0);
    });
  });
});
