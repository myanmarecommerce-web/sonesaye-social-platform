import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { performanceOptimizationService } from '../services/performance-optimization.service';
import { TRPCError } from '@trpc/server';

export const performanceOptimizationRouter = router({
  // ============ QUERY OPTIMIZATION ============

  analyzeQueryPerformance: protectedProcedure
    .input(z.object({
      queryName: z.string(),
      executionTime: z.number(),
      rowsAffected: z.number(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can analyze query performance',
        });
      }

      try {
        const result = await performanceOptimizationService.analyzeQueryPerformance(
          input.queryName,
          input.executionTime,
          input.rowsAffected
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to analyze query performance',
        });
      }
    }),

  optimizeRetentionQueries: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize queries',
        });
      }

      try {
        const results = await performanceOptimizationService.optimizeRetentionQueries();
        return { success: true, results };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize retention queries',
        });
      }
    }),

  optimizePerformanceMetricsQueries: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize queries',
        });
      }

      try {
        const results = await performanceOptimizationService.optimizePerformanceMetricsQueries();
        return { success: true, results };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize performance metrics queries',
        });
      }
    }),

  // ============ SEARCH OPTIMIZATION ============

  optimizeSearchLatency: protectedProcedure
    .input(z.object({
      searchType: z.string(),
      originalLatency: z.number(),
      cacheSize: z.number(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize search',
        });
      }

      try {
        const result = await performanceOptimizationService.optimizeSearchLatency(
          input.searchType,
          input.originalLatency,
          input.cacheSize
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize search latency',
        });
      }
    }),

  optimizeSearchEngine: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize search engine',
        });
      }

      try {
        const results = await performanceOptimizationService.optimizeSearchEngine();
        return { success: true, results };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize search engine',
        });
      }
    }),

  // ============ API RESPONSE OPTIMIZATION ============

  optimizeAPIResponse: protectedProcedure
    .input(z.object({
      endpoint: z.string(),
      originalResponseTime: z.number(),
      responseSize: z.number(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize API responses',
        });
      }

      try {
        const result = await performanceOptimizationService.optimizeAPIResponse(
          input.endpoint,
          input.originalResponseTime,
          input.responseSize
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize API response',
        });
      }
    }),

  optimizeAPIResponses: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize API responses',
        });
      }

      try {
        const results = await performanceOptimizationService.optimizeAPIResponses();
        return { success: true, results };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize API responses',
        });
      }
    }),

  // ============ FRONTEND PERFORMANCE ============

  analyzeFrontendPerformance: publicProcedure
    .query(async () => {
      try {
        const result = await performanceOptimizationService.analyzeFrontendPerformance();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to analyze frontend performance',
        });
      }
    }),

  // ============ LIVE SHOPPING PERFORMANCE ============

  optimizeLiveShoppingPerformance: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize live shopping performance',
        });
      }

      try {
        const result = await performanceOptimizationService.optimizeLiveShoppingPerformance();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize live shopping performance',
        });
      }
    }),

  // ============ CACHING STRATEGY ============

  implementCachingStrategy: publicProcedure
    .query(async () => {
      try {
        const strategies = await performanceOptimizationService.implementCachingStrategy();
        return { success: true, strategies };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement caching strategy',
        });
      }
    }),

  // ============ PERFORMANCE MONITORING ============

  recordPerformanceMetric: publicProcedure
    .input(z.object({
      endpoint: z.string(),
      responseTime: z.number(),
      statusCode: z.number(),
    }))
    .mutation(async ({ input }) => {
      try {
        await performanceOptimizationService.recordPerformanceMetric(
          input.endpoint,
          input.responseTime,
          input.statusCode
        );
        return { success: true };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record performance metric',
        });
      }
    }),

  getPerformanceTrend: publicProcedure
    .input(z.object({
      endpoint: z.string(),
      hours: z.number().optional().default(24),
    }))
    .query(async ({ input }) => {
      try {
        const trend = await performanceOptimizationService.getPerformanceTrend(
          input.endpoint,
          input.hours
        );
        return { success: true, trend };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch performance trend',
        });
      }
    }),

  // ============ PERFORMANCE TARGETS ============

  getPerformanceTargets: publicProcedure
    .query(async () => {
      try {
        const targets = await performanceOptimizationService.getPerformanceTargets();
        return { success: true, targets };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch performance targets',
        });
      }
    }),
});
