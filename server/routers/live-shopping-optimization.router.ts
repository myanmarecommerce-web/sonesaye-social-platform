import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { liveShoppingOptimizationService } from '../services/live-shopping-optimization.service';
import { TRPCError } from '@trpc/server';

export const liveShoppingOptimizationRouter = router({
  // ============ STREAM QUALITY ============

  optimizeStreamQuality: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize stream quality',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.optimizeStreamQuality();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize stream quality',
        });
      }
    }),

  implementAdaptiveBitrate: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement adaptive bitrate',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.implementAdaptiveBitrate();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement adaptive bitrate',
        });
      }
    }),

  // ============ VIEWER ENGAGEMENT ============

  addViewerEngagementFeatures: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can add engagement features',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.addViewerEngagementFeatures();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add engagement features',
        });
      }
    }),

  // ============ CHECKOUT OPTIMIZATION ============

  optimizeCheckoutFlow: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize checkout flow',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.optimizeCheckoutFlow();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize checkout flow',
        });
      }
    }),

  implementOneClickCheckout: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement one-click checkout',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.implementOneClickCheckout();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement one-click checkout',
        });
      }
    }),

  addPaymentMethodDiversity: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can add payment methods',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.addPaymentMethodDiversity();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add payment methods',
        });
      }
    }),

  // ============ ANALYTICS ============

  getHostPerformanceDashboard: protectedProcedure
    .input(z.object({
      hostId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await liveShoppingOptimizationService.getHostPerformanceDashboard(
          input.hostId
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get host performance dashboard',
        });
      }
    }),

  getRevenueAnalytics: protectedProcedure
    .input(z.object({
      hostId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await liveShoppingOptimizationService.getRevenueAnalytics(input.hostId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get revenue analytics',
        });
      }
    }),

  getViewerAnalytics: protectedProcedure
    .input(z.object({
      hostId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await liveShoppingOptimizationService.getViewerAnalytics(input.hostId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get viewer analytics',
        });
      }
    }),

  getProductAnalytics: protectedProcedure
    .input(z.object({
      hostId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await liveShoppingOptimizationService.getProductAnalytics(input.hostId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get product analytics',
        });
      }
    }),

  // ============ STREAM PERFORMANCE ============

  optimizeStreamPerformance: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can optimize stream performance',
        });
      }

      try {
        const result = await liveShoppingOptimizationService.optimizeStreamPerformance();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to optimize stream performance',
        });
      }
    }),

  getStreamMetrics: publicProcedure
    .input(z.object({
      sessionId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const result = await liveShoppingOptimizationService.getStreamMetrics(input.sessionId);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get stream metrics',
        });
      }
    }),

  // ============ ROADMAP ============

  getLiveShoppingOptimizationRoadmap: publicProcedure
    .query(async () => {
      try {
        const result = await liveShoppingOptimizationService.getLiveShoppingOptimizationRoadmap();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get optimization roadmap',
        });
      }
    }),

  // ============ STATISTICS ============

  getLiveShoppingStats: publicProcedure
    .query(async () => {
      try {
        const result = await liveShoppingOptimizationService.getLiveShoppingStats();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get live shopping stats',
        });
      }
    }),
});
