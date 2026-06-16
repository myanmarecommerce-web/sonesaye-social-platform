import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { BetaProgramService } from '../services/beta-program.service';
import { TRPCError } from '@trpc/server';

export const betaProgramRouter = router({
  // Create beta application
  createApplication: publicProcedure
    .input(z.object({
      email: z.string().email(),
      fullName: z.string().min(1),
      reason: z.string().min(10),
      experience: z.enum(['beginner', 'intermediate', 'advanced']),
      interests: z.array(z.string()),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.createApplication(ctx.user.id, input);
    }),

  // Get application status
  getApplicationStatus: protectedProcedure
    .input(z.object({ applicationId: z.string() }))
    .query(async ({ input }) => {
      return BetaProgramService.getApplication(input.applicationId);
    }),

  // Accept beta invitation
  acceptInvitation: publicProcedure
    .input(z.object({ inviteCode: z.string() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.acceptInvitation(input.inviteCode);
    }),

  // Submit feedback
  submitFeedback: protectedProcedure
    .input(z.object({
      type: z.enum(['bug', 'feature_request', 'feedback', 'crash']),
      category: z.string(),
      title: z.string().min(1),
      description: z.string().min(10),
      severity: z.enum(['critical', 'high', 'medium', 'low']).optional(),
      attachments: z.array(z.string()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.submitFeedback(ctx.user.id, input);
    }),

  // Get user feedback
  getUserFeedback: protectedProcedure
    .input(z.object({
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.getUserFeedback(ctx.user.id, input.limit, input.offset);
    }),

  // Submit survey
  submitSurvey: protectedProcedure
    .input(z.object({
      overallSatisfaction: z.number().min(1).max(5),
      easeOfUse: z.number().min(1).max(5),
      featureCompleteness: z.number().min(1).max(5),
      performanceRating: z.number().min(1).max(5),
      recommendationLikelihood: z.number().min(1).max(10),
      mostLikedFeatures: z.array(z.string()),
      leastLikedFeatures: z.array(z.string()),
      improvementSuggestions: z.string(),
      wouldRecommend: z.boolean(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.submitSurvey(ctx.user.id, input);
    }),

  // Get beta metrics
  getMetrics: publicProcedure
    .input(z.object({
      date: z.string(),
      stage: z.number(),
    }))
    .query(async ({ input }) => {
      return BetaProgramService.getMetrics(input.date, input.stage);
    }),

  // Get metrics trend
  getMetricsTrend: publicProcedure
    .input(z.object({
      stage: z.number(),
      days: z.number().default(30),
    }))
    .query(async ({ input }) => {
      return BetaProgramService.getMetricsTrend(input.stage, input.days);
    }),

  // Get open issues
  getOpenIssues: publicProcedure
    .input(z.object({
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      return BetaProgramService.getOpenIssues(input.limit, input.offset);
    }),

  // Record user session
  recordUserSession: protectedProcedure
    .input(z.object({
      sessionId: z.string(),
      startTime: z.number(),
      endTime: z.number(),
      duration: z.number(),
      features: z.array(z.string()),
      errors: z.array(z.string()),
      deviceType: z.string(),
      osType: z.string(),
      browserType: z.string(),
      appVersion: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.recordUserSession(ctx.user.id, input);
    }),

  // Get user behavior
  getUserBehavior: protectedProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
      return BetaProgramService.getUserBehavior(ctx.user.id, input.date);
    }),

  // Get beta statistics
  getBetaStatistics: publicProcedure
    .input(z.object({ stage: z.number() }))
    .query(async ({ input }) => {
      return BetaProgramService.getBetaStatistics(input.stage);
    }),

  // Get release notes
  getReleaseNotes: publicProcedure
    .input(z.object({ version: z.string() }))
    .query(async ({ input }) => {
      return BetaProgramService.getReleaseNotes(input.version);
    }),

  // Get dashboard metrics
  getDashboardMetrics: publicProcedure
    .query(async () => {
      return {
        metrics: {
          totalApplications: 0,
          acceptedApplications: 0,
          activeTesters: 0,
          feedbackCount: 0,
          bugReportsCount: 0,
          featureRequestsCount: 0,
        },
        timeSeries: [],
      };
    }),

  // Get time series metrics
  getTimeSeriesMetrics: publicProcedure
    .input(z.object({ stage: z.string().optional() }))
    .query(async ({ input }) => {
      return {
        data: [],
        labels: [],
      };
    }),
});
