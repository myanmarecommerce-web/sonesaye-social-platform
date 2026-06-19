import { router, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { CreatorProfileService } from '../services/creator-profile.service';
import { SubscriptionService } from '../services/subscription.service';
import { DigitalProductService } from '../services/digital-product.service';
import { TipDonationService } from '../services/tip-donation.service';
import { AffiliateService } from '../services/affiliate.service';
import { CreatorRevenueService } from '../services/creator-revenue.service';
import { CreatorPayoutService } from '../services/creator-payout.service';
import { CreatorAnalyticsService } from '../services/creator-analytics.service';

export const creatorEconomyRouter = router({
  // Creator Profile procedures
  createProfile: protectedProcedure
    .input(z.object({
      displayName: z.string(),
      bio: z.string().optional(),
      category: z.string(),
      profileImage: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      return CreatorProfileService.createProfile(ctx.user.id, input);
    }),

  getProfile: protectedProcedure
    .input(z.object({
      creatorId: z.string().optional(),
    }))
    .query(async ({ input, ctx }) => {
      const creatorId = input.creatorId || ctx.user.id;
      return CreatorProfileService.getProfile(creatorId);
    }),

  updateProfile: protectedProcedure
    .input(z.object({
      displayName: z.string().optional(),
      bio: z.string().optional(),
      category: z.string().optional(),
      profileImage: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      return CreatorProfileService.updateProfile(ctx.user.id, input);
    }),

  enableProfessionalMode: protectedProcedure
    .mutation(async ({ ctx }) => {
      return CreatorProfileService.enableProfessionalMode(ctx.user.id);
    }),

  // Subscription procedures
  createSubscriptionTier: protectedProcedure
    .input(z.object({
      name: z.string(),
      description: z.string(),
      price: z.string(),
      tier: z.enum(['basic', 'premium', 'elite', 'vip']),
      benefits: z.array(z.string()),
      maxMembers: z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      return SubscriptionService.createTier(ctx.user.id, input);
    }),

  getSubscriptionTiers: protectedProcedure
    .input(z.object({
      creatorId: z.string().optional(),
    }))
    .query(async ({ input, ctx }) => {
      const creatorId = input.creatorId || ctx.user.id;
      return SubscriptionService.getTiers(creatorId);
    }),

  subscribe: protectedProcedure
    .input(z.object({
      tierId: z.string(),
      creatorId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      return SubscriptionService.subscribe(ctx.user.id, input.creatorId, input.tierId, ctx.user.id);
    }),

  // Digital Product procedures
  createDigitalProduct: protectedProcedure
    .input(z.object({
      name: z.string(),
      description: z.string(),
      price: z.string(),
      fileUrl: z.string(),
      fileSize: z.number(),
      category: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      return DigitalProductService.createProduct(ctx.user.id, input);
    }),

  getDigitalProducts: protectedProcedure
    .input(z.object({
      creatorId: z.string().optional(),
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input, ctx }) => {
      const creatorId = input.creatorId || ctx.user.id;
      return DigitalProductService.getProducts(creatorId, input.limit, input.offset);
    }),

  purchaseDigitalProduct: protectedProcedure
    .input(z.object({
      productId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      return DigitalProductService.purchaseProduct(ctx.user.id, input.productId);
    }),

  // Tips & Donations procedures
  sendTip: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
      amount: z.string(),
      message: z.string().optional(),
      contentId: z.string().optional(),
      anonymous: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      return TipDonationService.sendTip(input.creatorId, ctx.user.id, input);
    }),

  getTipsForCreator: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      return TipDonationService.getTipsForCreator(input.creatorId, input.limit, input.offset);
    }),

  getTotalTipsForCreator: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
    }))
    .query(async ({ input }) => {
      return TipDonationService.getTotalTipsForCreator(input.creatorId);
    }),

  getTopSupporters: protectedProcedure
    .input(z.object({
      creatorId: z.string(),
      limit: z.number().default(10),
    }))
    .query(async ({ input }) => {
      return TipDonationService.getTopSupporters(input.creatorId, input.limit);
    }),

  // Affiliate procedures
  createAffiliateProgram: protectedProcedure
    .input(z.object({
      name: z.string(),
      description: z.string().optional(),
      commissionRate: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      return AffiliateService.createProgram(ctx.user.id, input);
    }),

  getAffiliatePrograms: protectedProcedure
    .query(async ({ ctx }) => {
      return AffiliateService.getProgramsByCreator(ctx.user.id);
    }),

  getAffiliateEarnings: protectedProcedure
    .query(async ({ ctx }) => {
      return AffiliateService.getAffiliateEarnings(ctx.user.id);
    }),

  getTopAffiliates: protectedProcedure
    .input(z.object({
      limit: z.number().default(20),
    }))
    .query(async ({ input }) => {
      return AffiliateService.getTopAffiliates(input.limit);
    }),

  // Revenue procedures
  getMonthlyRevenue: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorRevenueService.getMonthlyRevenue(ctx.user.id, input.month);
    }),

  getAnnualRevenue: protectedProcedure
    .input(z.object({
      year: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorRevenueService.getAnnualRevenue(ctx.user.id, input.year);
    }),

  getRevenueBreakdown: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorRevenueService.getRevenueBreakdown(ctx.user.id, input.month);
    }),

  getTopRevenueSources: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorRevenueService.getTopRevenueSources(ctx.user.id, input.month);
    }),

  // Payout procedures
  requestPayout: protectedProcedure
    .input(z.object({
      amount: z.string(),
      paymentMethod: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      return CreatorPayoutService.requestPayout(ctx.user.id, input);
    }),

  getPayoutHistory: protectedProcedure
    .input(z.object({
      limit: z.number().default(50),
      offset: z.number().default(0),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorPayoutService.getPayoutHistory(ctx.user.id, input.limit, input.offset);
    }),

  getPayoutStats: protectedProcedure
    .query(async ({ ctx }) => {
      return CreatorPayoutService.getPayoutStats(ctx.user.id);
    }),

  // Analytics procedures
  getMonthlyAnalyticsSummary: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getMonthlyAnalyticsSummary(ctx.user.id, input.month);
    }),

  getGrowthMetrics: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getGrowthMetrics(ctx.user.id, input.month);
    }),

  getEngagementMetrics: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getEngagementMetrics(ctx.user.id, input.month);
    }),

  getConversionMetrics: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getConversionMetrics(ctx.user.id, input.month);
    }),

  getRevenueMetrics: protectedProcedure
    .input(z.object({
      month: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getRevenueMetrics(ctx.user.id, input.month);
    }),

  getTopPerformingDays: protectedProcedure
    .input(z.object({
      month: z.string(),
      limit: z.number().default(10),
    }))
    .query(async ({ input, ctx }) => {
      return CreatorAnalyticsService.getTopPerformingDays(ctx.user.id, input.month, input.limit);
    }),
});
