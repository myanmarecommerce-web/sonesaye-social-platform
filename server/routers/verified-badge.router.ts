/**
 * Verified Badge Router
 * tRPC procedures for badge management
 */

import { z } from 'zod';
import { t, publicProcedure, protectedProcedure } from '../_core/trpc';
import {
  getVerificationStatus,
  getBatchVerificationStatuses,
  getBadgeDisplay,
  getEntityBadges,
  getVerificationStats,
  getExpiringVerifications,
  getBadgeProps,
  getFeedBadges,
  type BadgeLocation,
} from '../services/verified-badge.service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const GetBadgeSchema = z.object({
  businessId: z.string().min(1),
  location: z.enum(['profile', 'marketplace', 'post', 'comment', 'reel', 'live_selling', 'business_profile']),
});

const GetBatchBadgesSchema = z.object({
  businessIds: z.array(z.string().min(1)).min(1).max(100),
});

const GetEntityBadgesSchema = z.object({
  entities: z.array(
    z.object({
      businessId: z.string().min(1),
      location: z.enum(['profile', 'marketplace', 'post', 'comment', 'reel', 'live_selling', 'business_profile']),
    }),
  ),
});

const GetFeedBadgesSchema = z.object({
  feedItems: z.array(
    z.object({
      businessId: z.string().min(1),
      type: z.string(),
    }),
  ),
});

// ============================================================================
// VERIFIED BADGE ROUTER
// ============================================================================

export const verifiedBadgeRouter = t.router({
  /**
   * Get badge for single business
   * Public - no authentication required
   */
  getBadge: publicProcedure.input(GetBadgeSchema).query(async ({ input }) => {
    try {
      const display = await getBadgeDisplay(input.businessId, input.location as BadgeLocation);

      return {
        success: true,
        data: display,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch badge',
      });
    }
  }),

  /**
   * Get badges for multiple businesses
   * Public - optimized for batch queries
   */
  getBatchBadges: publicProcedure.input(GetBatchBadgesSchema).query(async ({ input }) => {
    try {
      const statuses = await getBatchVerificationStatuses(input.businessIds);

      const badges = new Map<string, any>();
      for (const [businessId, status] of statuses) {
        badges.set(businessId, {
          isVerified: status.isVerified,
          level: status.verificationLevel,
          color: status.badgeColor,
          icon: status.badgeIcon,
        });
      }

      return {
        success: true,
        data: Object.fromEntries(badges),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch batch badges',
      });
    }
  }),

  /**
   * Get badges for multiple entities
   * Public - optimized for feed rendering
   */
  getEntityBadges: publicProcedure.input(GetEntityBadgesSchema).query(async ({ input }) => {
    try {
      const badges = await getEntityBadges(input.entities);

      const result = new Map<string, any>();
      for (const [key, display] of badges) {
        result.set(key, {
          show: display.show,
          level: display.level,
          tooltip: display.tooltip,
          color: display.color,
          icon: display.icon,
        });
      }

      return {
        success: true,
        data: Object.fromEntries(result),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch entity badges',
      });
    }
  }),

  /**
   * Get badges for feed items
   * Public - optimized for feed rendering
   */
  getFeedBadges: publicProcedure.input(GetFeedBadgesSchema).query(async ({ input }) => {
    try {
      const badges = await getFeedBadges(input.feedItems);

      const result = new Map<string, any>();
      for (const [businessId, display] of badges) {
        result.set(businessId, {
          show: display.show,
          level: display.level,
          tooltip: display.tooltip,
          color: display.color,
          icon: display.icon,
        });
      }

      return {
        success: true,
        data: Object.fromEntries(result),
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch feed badges',
      });
    }
  }),

  /**
   * Get verification status
   * Public - shows verification details
   */
  getStatus: publicProcedure
    .input(z.object({ businessId: z.string().min(1) }))
    .query(async ({ input }) => {
      try {
        const status = await getVerificationStatus(input.businessId);

        return {
          success: true,
          data: {
            isVerified: status.isVerified,
            level: status.verificationLevel,
            verifiedAt: status.verifiedAt,
            expiresAt: status.expiresAt,
          },
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch verification status',
        });
      }
    }),

  /**
   * Get verification statistics
   * Public - dashboard statistics
   */
  getStats: publicProcedure.query(async () => {
    try {
      const stats = await getVerificationStats();

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch verification statistics',
      });
    }
  }),

  /**
   * Get expiring verifications
   * Protected - admin only
   */
  getExpiringVerifications: protectedProcedure
    .input(z.object({ daysUntilExpiry: z.number().int().min(1).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      // Check admin role
      if (ctx.user?.role !== 'admin' && ctx.user?.role !== 'super_admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view expiring verifications',
        });
      }

      try {
        const expiring = await getExpiringVerifications(input.daysUntilExpiry);

        return {
          success: true,
          data: expiring,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch expiring verifications',
        });
      }
    }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type VerifiedBadgeRouter = typeof verifiedBadgeRouter;

export const VerifiedBadgeInputs = {
  GetBadge: GetBadgeSchema,
  GetBatchBadges: GetBatchBadgesSchema,
  GetEntityBadges: GetEntityBadgesSchema,
  GetFeedBadges: GetFeedBadgesSchema,
};
