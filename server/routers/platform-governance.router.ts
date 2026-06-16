import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { platformGovernanceService } from '../services/platform-governance.service';
import { TRPCError } from '@trpc/server';

export const platformGovernanceRouter = router({
  // ============ CONTENT MODERATION ============

  recordModerationCase: protectedProcedure
    .input(z.object({
      contentType: z.string(),
      contentId: z.string(),
      reportedBy: z.string(),
      reason: z.string(),
      severity: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const result = await platformGovernanceService.recordModerationCase(
          input.contentType,
          input.contentId,
          input.reportedBy,
          input.reason,
          input.severity
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record moderation case',
        });
      }
    }),

  resolveModerationCase: protectedProcedure
    .input(z.object({
      caseId: z.string(),
      decision: z.enum(['approved', 'rejected', 'suspended']),
      action: z.string(),
      notes: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can resolve moderation cases',
        });
      }

      try {
        const result = await platformGovernanceService.resolveModerationCase(
          input.caseId,
          input.decision,
          input.action,
          input.notes
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resolve moderation case',
        });
      }
    }),

  implementAutomatedModeration: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement automated moderation',
        });
      }

      try {
        const result = await platformGovernanceService.implementAutomatedModeration();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement automated moderation',
        });
      }
    }),

  getModerationAnalytics: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view moderation analytics',
        });
      }

      try {
        const result = await platformGovernanceService.getModerationAnalytics();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get moderation analytics',
        });
      }
    }),

  // ============ FRAUD PREVENTION ============

  recordFraudCase: protectedProcedure
    .input(z.object({
      userId: z.string(),
      eventType: z.string(),
      riskScore: z.number(),
      details: z.record(z.string(), z.any()),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can record fraud cases',
        });
      }

      try {
        const result = await platformGovernanceService.recordFraudCase(
          input.userId,
          input.eventType,
          input.riskScore,
          input.details
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record fraud case',
        });
      }
    }),

  resolveFraudCase: protectedProcedure
    .input(z.object({
      caseId: z.string(),
      decision: z.enum(['confirmed', 'rejected']),
      action: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can resolve fraud cases',
        });
      }

      try {
        const result = await platformGovernanceService.resolveFraudCase(
          input.caseId,
          input.decision,
          input.action
        );
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resolve fraud case',
        });
      }
    }),

  implementFraudDetectionSystem: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement fraud detection',
        });
      }

      try {
        const result = await platformGovernanceService.implementFraudDetectionSystem();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement fraud detection',
        });
      }
    }),

  getFraudAnalytics: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view fraud analytics',
        });
      }

      try {
        const result = await platformGovernanceService.getFraudAnalytics();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get fraud analytics',
        });
      }
    }),

  // ============ TRUST & SAFETY ============

  implementUserVerification: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement user verification',
        });
      }

      try {
        const result = await platformGovernanceService.implementUserVerification();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement user verification',
        });
      }
    }),

  addAccountSecurityFeatures: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can add security features',
        });
      }

      try {
        const result = await platformGovernanceService.addAccountSecurityFeatures();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add security features',
        });
      }
    }),

  implementAbuseReporting: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can implement abuse reporting',
        });
      }

      try {
        const result = await platformGovernanceService.implementAbuseReporting();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to implement abuse reporting',
        });
      }
    }),

  // ============ DASHBOARD ============

  getTrustSafetyDashboard: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view trust & safety dashboard',
        });
      }

      try {
        const result = await platformGovernanceService.getTrustSafetyDashboard();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get trust & safety dashboard',
        });
      }
    }),

  getPlatformGovernanceStats: publicProcedure
    .query(async () => {
      try {
        const result = await platformGovernanceService.getPlatformGovernanceStats();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get governance stats',
        });
      }
    }),

  // ============ ROADMAP ============

  getPlatformGovernanceRoadmap: publicProcedure
    .query(async () => {
      try {
        const result = await platformGovernanceService.getPlatformGovernanceRoadmap();
        return { success: true, result };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get governance roadmap',
        });
      }
    }),
});
