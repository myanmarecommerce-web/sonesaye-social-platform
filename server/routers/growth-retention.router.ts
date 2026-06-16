import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { growthRetentionService } from '../services/growth-retention.service';
import { TRPCError } from '@trpc/server';

export const growthRetentionRouter = router({
  // ============ REFERRAL PROGRAM ============

  createReferralProgram: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        const program = await growthRetentionService.createReferralProgram(ctx.user.id);
        return {
          success: true,
          program,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create referral program',
        });
      }
    }),

  getReferralStats: protectedProcedure
    .query(async ({ ctx }) => {
      try {
        const stats = await growthRetentionService.getReferralStats(ctx.user.id);
        return {
          success: true,
          stats,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch referral stats',
        });
      }
    }),

  trackReferralConversion: protectedProcedure
    .input(z.object({
      referrerId: z.string(),
      referralCode: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const conversion = await growthRetentionService.trackReferralConversion(
          input.referrerId,
          ctx.user.id,
          input.referralCode
        );
        return {
          success: true,
          conversion,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track referral conversion',
        });
      }
    }),

  // ============ RETENTION METRICS ============

  createRetentionMetric: protectedProcedure
    .input(z.object({
      signupDate: z.number(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const metric = await growthRetentionService.createRetentionMetric(ctx.user.id, input.signupDate);
        return {
          success: true,
          metric,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create retention metric',
        });
      }
    }),

  updateUserActivity: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        await growthRetentionService.updateUserActivity(ctx.user.id);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update user activity',
        });
      }
    }),

  getRetentionCohortAnalysis: publicProcedure
    .input(z.object({
      cohort: z.string(), // YYYY-MM format
    }))
    .query(async ({ input }) => {
      try {
        const analysis = await growthRetentionService.getRetentionCohortAnalysis(input.cohort);
        return {
          success: true,
          analysis,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch retention cohort analysis',
        });
      }
    }),

  // ============ RE-ENGAGEMENT CAMPAIGNS ============

  createReEngagementCampaign: protectedProcedure
    .input(z.object({
      userId: z.string(),
      campaignType: z.enum(['email', 'push', 'sms', 'in_app']),
      content: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only admins can create campaigns for other users
      if (ctx.user.role !== 'admin' && input.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only create campaigns for yourself',
        });
      }

      try {
        const campaign = await growthRetentionService.createReEngagementCampaign(
          input.userId,
          input.campaignType,
          input.content
        );
        return {
          success: true,
          campaign,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create re-engagement campaign',
        });
      }
    }),

  trackCampaignOpen: protectedProcedure
    .input(z.object({
      campaignId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackCampaignOpen(input.campaignId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track campaign open',
        });
      }
    }),

  trackCampaignClick: protectedProcedure
    .input(z.object({
      campaignId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackCampaignClick(input.campaignId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track campaign click',
        });
      }
    }),

  trackCampaignConversion: protectedProcedure
    .input(z.object({
      campaignId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackCampaignConversion(input.campaignId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track campaign conversion',
        });
      }
    }),

  // ============ PERSONALIZATION ============

  createPersonalizationProfile: protectedProcedure
    .mutation(async ({ ctx }) => {
      try {
        const profile = await growthRetentionService.createPersonalizationProfile(ctx.user.id);
        return {
          success: true,
          profile,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create personalization profile',
        });
      }
    }),

  updatePersonalizationProfile: protectedProcedure
    .input(z.object({
      preferredCategories: z.array(z.string()).optional(),
      followedCreators: z.array(z.string()).optional(),
      purchaseHistory: z.array(z.string()).optional(),
      browsingHistory: z.array(z.string()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const profile = await growthRetentionService.updatePersonalizationProfile(ctx.user.id, input);
        return {
          success: true,
          profile,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update personalization profile',
        });
      }
    }),

  // ============ AI RECOMMENDATIONS ============

  createRecommendation: protectedProcedure
    .input(z.object({
      type: z.enum(['product', 'creator', 'group', 'post']),
      recommendationId: z.string(),
      score: z.number().min(0).max(1),
      reason: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const recommendation = await growthRetentionService.createRecommendation(
          ctx.user.id,
          input.type,
          input.recommendationId,
          input.score,
          input.reason
        );
        return {
          success: true,
          recommendation,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create recommendation',
        });
      }
    }),

  trackRecommendationDisplay: protectedProcedure
    .input(z.object({
      recommendationId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackRecommendationDisplay(input.recommendationId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track recommendation display',
        });
      }
    }),

  trackRecommendationClick: protectedProcedure
    .input(z.object({
      recommendationId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackRecommendationClick(input.recommendationId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track recommendation click',
        });
      }
    }),

  trackRecommendationConversion: protectedProcedure
    .input(z.object({
      recommendationId: z.string(),
    }))
    .mutation(async ({ input }) => {
      try {
        await growthRetentionService.trackRecommendationConversion(input.recommendationId);
        return {
          success: true,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track recommendation conversion',
        });
      }
    }),

  // ============ PERFORMANCE METRICS ============

  recordPerformanceMetric: publicProcedure
    .input(z.object({
      type: z.string(),
      endpoint: z.string(),
      responseTime: z.number(),
      statusCode: z.number(),
    }))
    .mutation(async ({ input }) => {
      try {
        const metric = await growthRetentionService.recordPerformanceMetric(
          input.type,
          input.endpoint,
          input.responseTime,
          input.statusCode
        );
        return {
          success: true,
          metric,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record performance metric',
        });
      }
    }),

  getPerformanceStats: publicProcedure
    .input(z.object({
      type: z.string(),
      hours: z.number().optional().default(24),
    }))
    .query(async ({ input }) => {
      try {
        const stats = await growthRetentionService.getPerformanceStats(input.type, input.hours);
        return {
          success: true,
          stats,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch performance stats',
        });
      }
    }),

  // ============ SCALABILITY TESTS ============

  recordScalabilityTest: protectedProcedure
    .input(z.object({
      testName: z.string(),
      userCount: z.number(),
      concurrentConnections: z.number(),
      results: z.object({
        avgResponseTime: z.number(),
        p95ResponseTime: z.number(),
        p99ResponseTime: z.number(),
        errorRate: z.number(),
        throughput: z.number(),
        bottleneck: z.string().optional(),
        recommendations: z.string().optional(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only admins can record scalability tests
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can record scalability tests',
        });
      }

      try {
        const test = await growthRetentionService.recordScalabilityTest(
          input.testName,
          input.userCount,
          input.concurrentConnections,
          input.results
        );
        return {
          success: true,
          test,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record scalability test',
        });
      }
    }),

  getScalabilityTestResults: publicProcedure
    .input(z.object({
      testName: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        const results = await growthRetentionService.getScalabilityTestResults(input.testName);
        return {
          success: true,
          results,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch scalability test results',
        });
      }
    }),

  // ============ MODERATION ============

  recordModerationEvent: protectedProcedure
    .input(z.object({
      contentType: z.string(),
      contentId: z.string(),
      userId: z.string(),
      reason: z.string(),
      severity: z.enum(['low', 'medium', 'high', 'critical']),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const event = await growthRetentionService.recordModerationEvent(
          input.contentType,
          input.contentId,
          input.userId,
          input.reason,
          input.severity,
          ctx.user.id
        );
        return {
          success: true,
          event,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record moderation event',
        });
      }
    }),

  resolveModerationEvent: protectedProcedure
    .input(z.object({
      eventId: z.string(),
      status: z.enum(['pending', 'approved', 'rejected', 'escalated']),
      action: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only admins can resolve moderation events
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can resolve moderation events',
        });
      }

      try {
        const event = await growthRetentionService.resolveModerationEvent(
          input.eventId,
          input.status,
          input.action,
          input.notes
        );
        return {
          success: true,
          event,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resolve moderation event',
        });
      }
    }),

  // ============ FRAUD DETECTION ============

  recordFraudEvent: protectedProcedure
    .input(z.object({
      userId: z.string(),
      eventType: z.string(),
      riskScore: z.number().min(0).max(100),
      details: z.record(z.string(), z.unknown()),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only admins can record fraud events
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can record fraud events',
        });
      }

      try {
        const event = await growthRetentionService.recordFraudEvent(
          input.userId,
          input.eventType,
          input.riskScore,
          input.details
        );
        return {
          success: true,
          event,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record fraud event',
        });
      }
    }),

  resolveFraudEvent: protectedProcedure
    .input(z.object({
      eventId: z.string(),
      status: z.enum(['pending', 'approved', 'rejected', 'escalated']),
      action: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only admins can resolve fraud events
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can resolve fraud events',
        });
      }

      try {
        const event = await growthRetentionService.resolveFraudEvent(
          input.eventId,
          input.status,
          input.action
        );
        return {
          success: true,
          event,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to resolve fraud event',
        });
      }
    }),

  // ============ CREATOR GROWTH METRICS ============

  recordCreatorDailyMetrics: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
      metrics: z.object({
        followers: z.number(),
        newFollowers: z.number(),
        engagementRate: z.number(),
        contentCount: z.number(),
        totalViews: z.number(),
        totalLikes: z.number(),
        totalComments: z.number(),
        totalShares: z.number(),
        revenue: z.number(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only the creator or admins can record metrics
      if (ctx.user.role !== 'admin' && input.creatorId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only record metrics for yourself',
        });
      }

      try {
        const metric = await growthRetentionService.recordCreatorDailyMetrics(
          input.creatorId,
          input.metrics
        );
        return {
          success: true,
          metric,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record creator daily metrics',
        });
      }
    }),

  getCreatorGrowthTrend: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
      days: z.number().optional().default(30),
    }))
    .query(async ({ input, ctx }) => {
      // Only the creator or admins can view metrics
      if (ctx.user.role !== 'admin' && input.creatorId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only view your own metrics',
        });
      }

      try {
        const trend = await growthRetentionService.getCreatorGrowthTrend(
          input.creatorId,
          input.days
        );
        return {
          success: true,
          trend,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch creator growth trend',
        });
      }
    }),

  // ============ LIVE SHOPPING METRICS ============

  recordLiveShoppingSession: protectedProcedure
    .input(z.object({
      sessionId: z.string(),
      hostId: z.string(),
      metrics: z.object({
        totalViewers: z.number(),
        peakViewers: z.number(),
        avgViewers: z.number(),
        totalPurchases: z.number(),
        totalRevenue: z.number(),
        productsSold: z.number(),
        streamDuration: z.number(),
      }),
    }))
    .mutation(async ({ input, ctx }) => {
      // Only the host or admins can record session metrics
      if (ctx.user.role !== 'admin' && input.hostId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only record metrics for your sessions',
        });
      }

      try {
        const session = await growthRetentionService.recordLiveShoppingSession(
          input.sessionId,
          input.hostId,
          input.metrics
        );
        return {
          success: true,
          session,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to record live shopping session',
        });
      }
    }),

  getLiveShoppingStats: protectedProcedure
    .input(z.object({
      hostId: z.string(),
      days: z.number().optional().default(30),
    }))
    .query(async ({ input, ctx }) => {
      // Only the host or admins can view stats
      if (ctx.user.role !== 'admin' && input.hostId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only view your own stats',
        });
      }

      try {
        const stats = await growthRetentionService.getLiveShoppingStats(
          input.hostId,
          input.days
        );
        return {
          success: true,
          stats,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch live shopping stats',
        });
      }
    }),
});
