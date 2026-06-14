import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { phase21ReportingService } from '../services/phase21-reporting.service';
import { TRPCError } from '@trpc/server';

export const phase21ReportingRouter = router({
  // ============ GROWTH REPORT ============

  generateGrowthReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateGrowthReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate growth report',
        });
      }
    }),

  // ============ RETENTION REPORT ============

  generateRetentionReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateRetentionReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate retention report',
        });
      }
    }),

  // ============ AI ADOPTION REPORT ============

  generateAIAdoptionReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateAIAdoptionReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate AI adoption report',
        });
      }
    }),

  // ============ CREATOR ECONOMY REPORT ============

  generateCreatorEconomyReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateCreatorEconomyReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate creator economy report',
        });
      }
    }),

  // ============ MARKETPLACE REPORT ============

  generateMarketplaceReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateMarketplaceReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate marketplace report',
        });
      }
    }),

  // ============ BUSINESS SUITE REPORT ============

  generateBusinessSuiteReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateBusinessSuiteReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate business suite report',
        });
      }
    }),

  // ============ INFRASTRUCTURE REPORT ============

  generateInfrastructureReport: protectedProcedure
    .input(z.object({
      period: z.enum(['week', 'month', 'quarter']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateInfrastructureReport(input.period);
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate infrastructure report',
        });
      }
    }),

  // ============ EXECUTIVE SUMMARY ============

  generateExecutiveSummary: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate reports',
        });
      }

      try {
        const result = await phase21ReportingService.generateExecutiveSummary();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate executive summary',
        });
      }
    }),

  // ============ GA READINESS ASSESSMENT ============

  assessGAReadiness: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can assess GA readiness',
        });
      }

      try {
        const result = await phase21ReportingService.assessGAReadiness();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to assess GA readiness',
        });
      }
    }),
});
