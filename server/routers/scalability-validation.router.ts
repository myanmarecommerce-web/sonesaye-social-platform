import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { scalabilityValidationService } from '../services/scalability-validation.service';
import { TRPCError } from '@trpc/server';

export const scalabilityValidationRouter = router({
  // ============ LOAD TESTING ============

  runLoadTest: protectedProcedure
    .input(z.object({
      testName: z.string(),
      userCount: z.number(),
      concurrentConnections: z.number(),
      duration: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run load tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runLoadTest(
          input.testName,
          input.userCount,
          input.concurrentConnections,
          input.duration
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run load test',
        });
      }
    }),

  runLoadTest10K: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run load tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runLoadTest10K();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run 10K load test',
        });
      }
    }),

  runLoadTest50K: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run load tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runLoadTest50K();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run 50K load test',
        });
      }
    }),

  runLoadTest100K: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run load tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runLoadTest100K();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run 100K load test',
        });
      }
    }),

  runLiveShoppingLoadTest: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run load tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runLiveShoppingLoadTest();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run live shopping load test',
        });
      }
    }),

  // ============ STRESS TESTING ============

  runStressTest: protectedProcedure
    .input(z.object({
      testName: z.string(),
      initialUsers: z.number(),
      userIncrement: z.number(),
      incrementInterval: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run stress tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runStressTest(
          input.testName,
          input.initialUsers,
          input.userIncrement,
          input.incrementInterval
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run stress test',
        });
      }
    }),

  // ============ SPIKE TESTING ============

  runSpikeTest: protectedProcedure
    .input(z.object({
      testName: z.string(),
      baselineUsers: z.number(),
      spikeUsers: z.number(),
      spikeDuration: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run spike tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runSpikeTest(
          input.testName,
          input.baselineUsers,
          input.spikeUsers,
          input.spikeDuration
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run spike test',
        });
      }
    }),

  // ============ ENDURANCE TESTING ============

  runEnduranceTest: protectedProcedure
    .input(z.object({
      testName: z.string(),
      userCount: z.number(),
      duration: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can run endurance tests',
        });
      }

      try {
        const result = await scalabilityValidationService.runEnduranceTest(
          input.testName,
          input.userCount,
          input.duration
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to run endurance test',
        });
      }
    }),

  // ============ METRICS ============

  getScalabilityMetrics: publicProcedure
    .query(async () => {
      try {
        const result = await scalabilityValidationService.getScalabilityMetrics();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get scalability metrics',
        });
      }
    }),

  getBottleneckAnalysis: publicProcedure
    .query(async () => {
      try {
        const result = await scalabilityValidationService.getBottleneckAnalysis();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get bottleneck analysis',
        });
      }
    }),

  getInfrastructureRecommendations: publicProcedure
    .query(async () => {
      try {
        const result = await scalabilityValidationService.getInfrastructureRecommendations();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get infrastructure recommendations',
        });
      }
    }),

  // ============ ROADMAP ============

  getScalabilityRoadmap: publicProcedure
    .query(async () => {
      try {
        const result = await scalabilityValidationService.getScalabilityRoadmap();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get scalability roadmap',
        });
      }
    }),

  // ============ STATISTICS ============

  getScalabilityStats: publicProcedure
    .query(async () => {
      try {
        const result = await scalabilityValidationService.getScalabilityStats();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get scalability stats',
        });
      }
    }),
});
