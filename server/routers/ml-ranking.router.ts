import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import { MLFeatureExtractionService } from "../services/ml-feature-extraction.service";
import { RankingEngineService } from "../services/ranking-engine.service";
import { EngagementPredictionService } from "../services/engagement-prediction.service";
import { RecommendationOptimizationService } from "../services/recommendation-optimization.service";
import { FeatureStoreService } from "../services/feature-store.service";
import { MLAnalyticsService } from "../services/ml-analytics.service";

// Initialize services
const featureExtraction = new MLFeatureExtractionService();
const rankingEngine = new RankingEngineService(featureExtraction);
const engagementPrediction = new EngagementPredictionService();
const recommendationOptimization = new RecommendationOptimizationService();
const featureStore = new FeatureStoreService();
const mlAnalytics = new MLAnalyticsService();

// Input validation schemas
const RankContentInputSchema = z.object({
  userId: z.string(),
  contentList: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["post", "reel", "product", "page", "group", "creator"]),
      likeCount: z.number().optional(),
      commentCount: z.number().optional(),
      shareCount: z.number().optional(),
      viewCount: z.number().optional(),
      createdAt: z.number().optional(),
      interactions: z.array(z.any()).optional(),
    })
  ),
  config: z
    .object({
      minScore: z.number().optional(),
      maxResults: z.number().optional(),
      diversityPenalty: z.number().optional(),
    })
    .optional(),
});

const PredictEngagementInputSchema = z.object({
  userId: z.string(),
  contentId: z.string(),
  signals: z.object({
    userEngagementScore: z.number(),
    contentEngagementScore: z.number(),
    userInterestMatch: z.number(),
    contentRecency: z.number(),
    userActivityLevel: z.number(),
    contentQuality: z.number(),
    socialSignals: z.number(),
    contextualRelevance: z.number(),
  }),
});

const OptimizeRecommendationsInputSchema = z.object({
  recommendations: z.array(
    z.object({
      contentId: z.string(),
      score: z.number(),
    })
  ),
  userBehavior: z.object({
    clicks: z.array(z.string()).optional(),
    likes: z.array(z.string()).optional(),
    saves: z.array(z.string()).optional(),
    conversions: z.array(z.string()).optional(),
  }),
});

const StoreFeatureVectorInputSchema = z.object({
  entityId: z.string(),
  entityType: z.enum(["user", "content", "interaction"]),
  features: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
});

const GetAnalyticsInputSchema = z.object({
  modelVersion: z.string(),
  limit: z.number().optional(),
});

const CompareModelsInputSchema = z.object({
  version1: z.string(),
  version2: z.string(),
});

export const mlRankingRouter = router({
  /**
   * Rank content list using ML features
   */
  rankContent: protectedProcedure.input(RankContentInputSchema).query(({ input, ctx }) => {
    try {
      // Extract user features
      const userFeatures = featureExtraction.extractUserFeatures({
        id: input.userId,
        followerCount: 0,
        followingCount: 0,
        lastActivityTime: Date.now(),
      });

      // Rank results
      const ranked = rankingEngine.rankResults(input.userId, input.contentList, userFeatures, input.config);

      // Record analytics
      mlAnalytics.recordRankingMetrics({
        mrr: ranked.length > 0 ? 1 / (ranked[0].rank || 1) : 0,
        ndcg: ranked.length > 0 ? ranked[0].score : 0,
        precision: Math.min(ranked.length / (input.contentList.length || 1), 1),
        recall: 1,
        f1Score: 0.8,
        mapScore: ranked.length > 0 ? ranked[0].score : 0,
        modelVersion: "v1.0",
      });

      return {
        success: true,
        results: ranked,
        count: ranked.length,
      };
    } catch (error) {
      console.error("Error ranking content:", error);
      return {
        success: false,
        results: [],
        count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Predict engagement probability for content
   */
  predictEngagement: protectedProcedure.input(PredictEngagementInputSchema).query(({ input, ctx }) => {
    try {
      const prediction = engagementPrediction.predictEngagement(input.userId, input.contentId, input.signals);

      // Record feature usage
      mlAnalytics.recordFeatureUsage("userEngagementScore", input.signals.userEngagementScore);
      mlAnalytics.recordFeatureUsage("contentEngagementScore", input.signals.contentEngagementScore);

      return {
        success: true,
        prediction,
      };
    } catch (error) {
      console.error("Error predicting engagement:", error);
      return {
        success: false,
        prediction: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Optimize recommendations using historical performance
   */
  optimizeRecommendations: protectedProcedure.input(OptimizeRecommendationsInputSchema).query(({ input, ctx }) => {
    try {
      const result = recommendationOptimization.optimizeRecommendations(
        input.recommendations,
        input.userBehavior
      );

      return {
        success: true,
        result,
      };
    } catch (error) {
      console.error("Error optimizing recommendations:", error);
      return {
        success: false,
        result: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Store feature vector
   */
  storeFeatureVector: protectedProcedure.input(StoreFeatureVectorInputSchema).mutation(({ input, ctx }) => {
    try {
      const features = Object.fromEntries(
        Object.entries(input.features).map(([key, value]) => [
          key,
          typeof value === "number" ? value : typeof value === "boolean" ? (value ? 1 : 0) : 0,
        ])
      );
      const vector = featureStore.storeFeatureVector(input.entityId, input.entityType, features);

      return {
        success: true,
        vector,
      };
    } catch (error) {
      console.error("Error storing feature vector:", error);
      return {
        success: false,
        vector: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Get feature vector
   */
  getFeatureVector: protectedProcedure
    .input(
      z.object({
        entityId: z.string(),
        entityType: z.enum(["user", "content", "interaction"]),
      })
    )
    .query(({ input, ctx }) => {
      try {
        const vector = featureStore.getFeatureVector(input.entityId, input.entityType);

        return {
          success: true,
          vector,
        };
      } catch (error) {
        console.error("Error getting feature vector:", error);
        return {
          success: false,
          vector: null,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),

  /**
   * Get feature statistics
   */
  getFeatureStatistics: publicProcedure
    .input(
      z.object({
        featureName: z.string(),
      })
    )
    .query(({ input, ctx }) => {
      try {
        const stats = featureStore.getFeatureStatistics(input.featureName);

        return {
          success: true,
          stats,
        };
      } catch (error) {
        console.error("Error getting feature statistics:", error);
        return {
          success: false,
          stats: null,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),

  /**
   * Get all feature statistics
   */
  getAllFeatureStatistics: publicProcedure.query(({ ctx }) => {
    try {
      const stats = featureStore.getAllFeatureStatistics();

      return {
        success: true,
        stats,
      };
    } catch (error) {
      console.error("Error getting all feature statistics:", error);
      return {
        success: false,
        stats: {},
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Calculate feature correlations
   */
  calculateCorrelations: publicProcedure.query(({ ctx }) => {
    try {
      const correlations = featureStore.calculateCorrelations();

      return {
        success: true,
        correlations,
      };
    } catch (error) {
      console.error("Error calculating correlations:", error);
      return {
        success: false,
        correlations: [],
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Calculate feature importance
   */
  calculateImportance: publicProcedure.query(({ ctx }) => {
    try {
      const importance = featureStore.calculateImportance();

      return {
        success: true,
        importance,
      };
    } catch (error) {
      console.error("Error calculating importance:", error);
      return {
        success: false,
        importance: [],
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Get model performance report
   */
  getPerformanceReport: publicProcedure.input(GetAnalyticsInputSchema).query(({ input, ctx }) => {
    try {
      const report = mlAnalytics.getPerformanceReport(input.modelVersion, input.limit);

      return {
        success: true,
        report,
      };
    } catch (error) {
      console.error("Error getting performance report:", error);
      return {
        success: false,
        report: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Get ranking distribution
   */
  getRankingDistribution: publicProcedure
    .input(
      z.object({
        modelVersion: z.string(),
        bucketSize: z.number().optional(),
      })
    )
    .query(({ input, ctx }) => {
      try {
        const distribution = mlAnalytics.getRankingDistribution(input.modelVersion, input.bucketSize);

        return {
          success: true,
          distribution,
        };
      } catch (error) {
        console.error("Error getting ranking distribution:", error);
        return {
          success: false,
          distribution: [],
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),

  /**
   * Get performance trends
   */
  getPerformanceTrends: publicProcedure
    .input(
      z.object({
        modelVersion: z.string(),
        metric: z.string(),
        timeWindowMs: z.number().optional(),
      })
    )
    .query(({ input, ctx }) => {
      try {
        const trends = mlAnalytics.getPerformanceTrends(input.modelVersion, input.metric, input.timeWindowMs);

        return {
          success: true,
          trends,
        };
      } catch (error) {
        console.error("Error getting performance trends:", error);
        return {
          success: false,
          trends: [],
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),

  /**
   * Compare model versions
   */
  compareModelVersions: publicProcedure.input(CompareModelsInputSchema).query(({ input, ctx }) => {
    try {
      const comparison = mlAnalytics.compareModelVersions(input.version1, input.version2);

      return {
        success: true,
        comparison,
      };
    } catch (error) {
      console.error("Error comparing model versions:", error);
      return {
        success: false,
        comparison: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Get analytics summary
   */
  getAnalyticsSummary: publicProcedure.query(({ ctx }) => {
    try {
      const summary = mlAnalytics.getAnalyticsSummary();

      return {
        success: true,
        summary,
      };
    } catch (error) {
      console.error("Error getting analytics summary:", error);
      return {
        success: false,
        summary: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),

  /**
   * Get feature store statistics
   */
  getFeatureStoreStats: publicProcedure.query(({ ctx }) => {
    try {
      const stats = featureStore.getStatistics();

      return {
        success: true,
        stats,
      };
    } catch (error) {
      console.error("Error getting feature store stats:", error);
      return {
        success: false,
        stats: null,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),
});
