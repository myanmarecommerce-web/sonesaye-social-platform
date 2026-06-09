import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import { createKnowledgeOrchestratorService } from "../services/knowledge-orchestrator.service";
import { createSourceAttributionService } from "../services/source-attribution-knowledge.service";
import { createReasoningEngineService } from "../services/reasoning-engine.service";
import { createCrossDomainSynthesisService } from "../services/cross-domain-synthesis.service";
import { createRecommendationReasoningService } from "../services/recommendation-reasoning.service";
import { createKnowledgeAnalyticsService } from "../services/knowledge-analytics.service";

// Initialize services
const knowledgeOrchestrator = createKnowledgeOrchestratorService();
const sourceAttribution = createSourceAttributionService();
const reasoningEngine = createReasoningEngineService();
const crossDomainSynthesis = createCrossDomainSynthesisService();
const recommendationReasoning = createRecommendationReasoningService();
const knowledgeAnalytics = createKnowledgeAnalyticsService();

/**
 * Knowledge & Reasoning Router
 *
 * Provides tRPC procedures for:
 * - Knowledge search and gathering
 * - Multi-step reasoning
 * - Cross-domain synthesis
 * - Recommendation explanations
 * - Knowledge analytics
 */

export const knowledgeRouter = router({
  /**
   * Search platform knowledge
   *
   * POST /api/trpc/knowledge.search
   */
  search: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        domains: z.array(z.string()).optional(),
        limit: z.number().min(1).max(100).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const startTime = Date.now();

      // Gather knowledge from sources
      const sources = [
        {
          id: "search_1",
          type: "search" as const,
          data: { query: input.query },
          confidence: 0.9,
          timestamp: Date.now(),
        },
      ];

      const gathered = knowledgeOrchestrator.gatherKnowledge(input.query, sources);

      // Merge knowledge
      const merged = knowledgeOrchestrator.mergeKnowledge(gathered.gathered, input.query);

      // Rank confidence
      const ranked = knowledgeOrchestrator.rankConfidence(merged);

      // Track analytics
      knowledgeAnalytics.trackKnowledgeUsage(
        input.query,
        gathered.gathered.length,
        ranked.overallConfidence,
        Date.now() - startTime,
        true
      );

      return {
        query: input.query,
        sources: gathered.gathered,
        confidence: ranked.overallConfidence,
        trustLevel: ranked.trustLevel,
        processingTime: Date.now() - startTime,
      };
    }),

  /**
   * Reason over knowledge
   *
   * POST /api/trpc/knowledge.reason
   */
  reason: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        knowledge: z.record(z.string(), z.any()),
        evidence: z.array(
          z.object({
            id: z.string(),
            type: z.string(),
            content: z.string(),
            strength: z.number().min(0).max(1),
            source: z.string(),
            timestamp: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const startTime = Date.now();

      // Reason over knowledge
      const step = reasoningEngine.reasonOverKnowledge(
        input.query,
        input.knowledge,
        input.evidence
      );

      // Generate conclusion
      const conclusion = reasoningEngine.generateConclusion([step], input.query);

      // Create reasoning chain
      const chain = reasoningEngine.createReasoningChain(
        input.query,
        [step],
        conclusion.conclusion,
        conclusion.confidence,
        Date.now() - startTime
      );

      return {
        chainId: chain.id,
        query: input.query,
        reasoning: conclusion.reasoning,
        conclusion: conclusion.conclusion,
        confidence: conclusion.confidence,
        processingTime: Date.now() - startTime,
      };
    }),

  /**
   * Synthesize cross-domain knowledge
   *
   * POST /api/trpc/knowledge.synthesize
   */
  synthesize: protectedProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        domains: z.array(
          z.object({
            domain: z.string(),
            data: z.any(),
            confidence: z.number().min(0).max(1),
            timestamp: z.number(),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const startTime = Date.now();

      // Synthesize domains
      const synthesis = crossDomainSynthesis.buildCrossDomainSummary(
        input.query,
        input.domains,
        crossDomainSynthesis.generateInsights(input.domains)
      );

      return {
        query: input.query,
        domains: synthesis.domains,
        summary: synthesis.summary,
        insights: synthesis.insights,
        relationships: synthesis.relationships,
        confidence: synthesis.confidence,
        processingTime: Date.now() - startTime,
      };
    }),

  /**
   * Explain recommendation
   *
   * GET /api/trpc/knowledge.explainRecommendation
   */
  explainRecommendation: protectedProcedure
    .input(
      z.object({
        recommendationId: z.string(),
        itemId: z.string(),
        itemType: z.string(),
        score: z.number().min(0).max(1),
        userInterests: z.record(z.string(), z.number()).optional(),
        engagementData: z.record(z.string(), z.number()).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Generate recommendation factors
      const factors = recommendationReasoning.generateRecommendationFactors(
        input.userInterests || {},
        { type: input.itemType },
        input.engagementData || {}
      );

      // Explain recommendation
      const explanation = recommendationReasoning.explainRecommendation(
        input.recommendationId,
        input.itemId,
        input.itemType,
        input.score,
        factors
      );

      // Score recommendation
      const scored = recommendationReasoning.scoreRecommendation(factors);

      return {
        recommendationId: explanation.recommendationId,
        itemId: explanation.itemId,
        itemType: explanation.itemType,
        reasoning: explanation.reasoning,
        factors: factors.map((f) => ({
          name: f.name,
          weight: f.weight,
          value: f.value,
          explanation: f.explanation,
        })),
        score: scored.score,
        confidence: explanation.confidence,
      };
    }),

  /**
   * Get knowledge analytics
   *
   * GET /api/trpc/knowledge.analytics
   */
  analytics: protectedProcedure.query(async ({ ctx }) => {
    const summary = knowledgeAnalytics.getAnalyticsSummary();
    const sourceMetrics = knowledgeAnalytics.getSourceUtilizationMetrics();
    const confidenceDistribution = knowledgeAnalytics.getConfidenceDistribution();

    return {
      summary,
      sourceMetrics,
      confidenceDistribution,
      timestamp: Date.now(),
    };
  }),

  /**
   * Get knowledge cache statistics
   *
   * GET /api/trpc/knowledge.cacheStats
   */
  cacheStats: protectedProcedure.query(async ({ ctx }) => {
    const stats = knowledgeOrchestrator.getCacheStats();
    return {
      cacheSize: stats.size,
      maxCacheSize: stats.maxSize,
      utilization: stats.utilization,
      timestamp: Date.now(),
    };
  }),

  /**
   * Clear knowledge cache (admin only)
   *
   * POST /api/trpc/knowledge.clearCache
   */
  clearCache: protectedProcedure
    .input(z.object({ confirmClear: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin") {
        throw new Error("Only admins can clear cache");
      }

      if (!input.confirmClear) {
        throw new Error("Confirmation required");
      }

      const cleared = knowledgeOrchestrator.clearCache();

      return {
        success: true,
        itemsCleared: cleared,
        timestamp: Date.now(),
      };
    }),
});
