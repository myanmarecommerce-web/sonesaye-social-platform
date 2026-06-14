import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { aiAssistantEvolutionService } from '../services/ai-assistant-evolution.service';
import { TRPCError } from '@trpc/server';

export const aiAssistantEvolutionRouter = router({
  // ============ SEARCH RANKING ============

  improveSearchRanking: publicProcedure
    .input(z.object({
      query: z.string(),
      results: z.array(z.any()),
    }))
    .query(async ({ input }) => {
      try {
        const result = await aiAssistantEvolutionService.improveSearchRanking(
          input.query,
          input.results
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to improve search ranking',
        });
      }
    }),

  optimizeRankingAlgorithm: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize ranking algorithm',
        });
      }

      try {
        const result = await aiAssistantEvolutionService.optimizeRankingAlgorithm();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize ranking algorithm',
        });
      }
    }),

  // ============ CONTENT RETRIEVAL ============

  retrieveContent: publicProcedure
    .input(z.object({
      query: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await aiAssistantEvolutionService.retrieveContent(input.query);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to retrieve content',
        });
      }
    }),

  implementSemanticSearch: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement semantic search',
        });
      }

      try {
        const result = await aiAssistantEvolutionService.implementSemanticSearch();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement semantic search',
        });
      }
    }),

  // ============ MARKETPLACE INTELLIGENCE ============

  getMarketplaceIntelligence: publicProcedure
    .input(z.object({
      category: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await aiAssistantEvolutionService.getMarketplaceIntelligence(
          input.category
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get marketplace intelligence',
        });
      }
    }),

  // ============ CREATOR DISCOVERY ============

  discoverCreators: publicProcedure
    .input(z.object({
      interests: z.array(z.string()),
    }))
    .query(async ({ input }) => {
      try {
        const result = await aiAssistantEvolutionService.discoverCreators(input.interests);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to discover creators',
        });
      }
    }),

  // ============ BUSINESS INSIGHTS ============

  getBusinessInsights: protectedProcedure
    .input(z.object({
      businessId: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      try {
        const result = await aiAssistantEvolutionService.getBusinessInsights(input.businessId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get business insights',
        });
      }
    }),

  // ============ AI USAGE TRACKING ============

  trackAIUsage: publicProcedure
    .input(z.object({
      userId: z.string(),
      queryType: z.string(),
      executionTime: z.number(),
    }))
    .mutation(async ({ input }) => {
      try {
        await aiAssistantEvolutionService.trackAIUsage(
          input.userId,
          input.queryType,
          input.executionTime
        );
        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track AI usage',
        });
      }
    }),

  getAIUsageStats: protectedProcedure
    .input(z.object({
      userId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await aiAssistantEvolutionService.getAIUsageStats(input.userId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get AI usage stats',
        });
      }
    }),

  // ============ AI SATISFACTION TRACKING ============

  trackAISatisfaction: publicProcedure
    .input(z.object({
      userId: z.string(),
      queryId: z.string(),
      rating: z.number().min(1).max(5),
      feedback: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      try {
        await aiAssistantEvolutionService.trackAISatisfaction(
          input.userId,
          input.queryId,
          input.rating,
          input.feedback
        );
        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track AI satisfaction',
        });
      }
    }),

  getAISatisfactionMetrics: publicProcedure
    .query(async () => {
      try {
        const result = await aiAssistantEvolutionService.getAISatisfactionMetrics();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get AI satisfaction metrics',
        });
      }
    }),

  // ============ QUERY SUCCESS RATE ============

  getQuerySuccessRate: publicProcedure
    .query(async () => {
      try {
        const result = await aiAssistantEvolutionService.getQuerySuccessRate();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get query success rate',
        });
      }
    }),

  // ============ AI EVOLUTION ROADMAP ============

  getAIEvolutionRoadmap: publicProcedure
    .query(async () => {
      try {
        const result = await aiAssistantEvolutionService.getAIEvolutionRoadmap();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get AI evolution roadmap',
        });
      }
    }),
});
