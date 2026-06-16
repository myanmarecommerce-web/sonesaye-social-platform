import { db } from '../db';
import {
  subscriptionTiers,
  creatorSubscriptions,
  creatorProfiles,
} from '../../drizzle/schema-creator-economy';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class SubscriptionService {
  /**
   * Create subscription tier
   */
  static async createTier(creatorId: string, data: {
    name: string;
    tier: 'basic' | 'premium' | 'elite' | 'vip';
    price: string;
    description?: string;
    benefits?: string[];
    maxMembers?: number;
  }) {
    try {
      const id = `tier_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const tier = await db.insert(subscriptionTiers).values({
        id,
        creatorId,
        name: data.name,
        tier: data.tier,
        price: data.price,
        description: data.description,
        benefits: data.benefits ? JSON.stringify(data.benefits) : null,
        maxMembers: data.maxMembers,
        currentMembers: 0,
        active: true,
      }).returning();

      return tier[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create subscription tier',
      });
    }
  }

  /**
   * Get subscription tiers for creator
   */
  static async getTiersByCreator(creatorId: string) {
    try {
      const tiers = await db.query.subscriptionTiers.findMany({
        where: and(
          eq(subscriptionTiers.creatorId, creatorId),
          eq(subscriptionTiers.active, true)
        ),
      });

      return tiers;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch subscription tiers',
      });
    }
  }

  /**
   * Subscribe user to tier
   */
  static async subscribe(userId: string, tierId: string, creatorId: string, price: string) {
    try {
      // Check if already subscribed
      const existing = await db.query.creatorSubscriptions.findFirst({
        where: and(
          eq(creatorSubscriptions.userId, userId),
          eq(creatorSubscriptions.tierId, tierId),
          eq(creatorSubscriptions.status, 'active')
        ),
      });

      if (existing) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User is already subscribed to this tier',
        });
      }

      const id = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const renewalDate = new Date();
      renewalDate.setMonth(renewalDate.getMonth() + 1);

      const subscription = await db.insert(creatorSubscriptions).values({
        id,
        userId,
        tierId,
        creatorId,
        status: 'active',
        price,
        renewalDate,
        subscribedAt: new Date(),
      }).returning();

      // Update tier member count
      await db.update(subscriptionTiers)
        .set({
          currentMembers: (await db.query.creatorSubscriptions.findMany({
            where: eq(creatorSubscriptions.tierId, tierId),
          })).length,
        })
        .where(eq(subscriptionTiers.id, tierId));

      return subscription[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to subscribe',
      });
    }
  }

  /**
   * Renew subscription
   */
  static async renewSubscription(subscriptionId: string) {
    try {
      const renewalDate = new Date();
      renewalDate.setMonth(renewalDate.getMonth() + 1);

      const subscription = await db.update(creatorSubscriptions)
        .set({
          renewalDate,
          status: 'active',
          updatedAt: new Date(),
        })
        .where(eq(creatorSubscriptions.id, subscriptionId))
        .returning();

      return subscription[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to renew subscription',
      });
    }
  }

  /**
   * Cancel subscription
   */
  static async cancelSubscription(subscriptionId: string) {
    try {
      const subscription = await db.update(creatorSubscriptions)
        .set({
          status: 'cancelled',
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(creatorSubscriptions.id, subscriptionId))
        .returning();

      if (!subscription.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Subscription not found',
        });
      }

      return subscription[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to cancel subscription',
      });
    }
  }

  /**
   * Get user subscriptions
   */
  static async getUserSubscriptions(userId: string) {
    try {
      const subscriptions = await db.query.creatorSubscriptions.findMany({
        where: eq(creatorSubscriptions.userId, userId),
      });

      return subscriptions;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch subscriptions',
      });
    }
  }

  /**
   * Check if user has access to tier
   */
  static async hasAccessToTier(userId: string, tierId: string): Promise<boolean> {
    try {
      const subscription = await db.query.creatorSubscriptions.findFirst({
        where: and(
          eq(creatorSubscriptions.userId, userId),
          eq(creatorSubscriptions.tierId, tierId),
          eq(creatorSubscriptions.status, 'active')
        ),
      });

      return !!subscription;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get creator subscribers
   */
  static async getCreatorSubscribers(creatorId: string, limit: number = 50, offset: number = 0) {
    try {
      const subscribers = await db.query.creatorSubscriptions.findMany({
        where: and(
          eq(creatorSubscriptions.creatorId, creatorId),
          eq(creatorSubscriptions.status, 'active')
        ),
        limit,
        offset,
      });

      return subscribers;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch subscribers',
      });
    }
  }

  /**
   * Get subscription revenue
   */
  static async getSubscriptionRevenue(creatorId: string, month: string) {
    try {
      const subscriptions = await db.query.creatorSubscriptions.findMany({
        where: and(
          eq(creatorSubscriptions.creatorId, creatorId),
          eq(creatorSubscriptions.status, 'active')
        ),
      });

      const totalRevenue = subscriptions.reduce((sum: number, sub: any) => {
        return sum + parseFloat(sub.price);
      }, 0);

      return {
        totalRevenue: totalRevenue.toString(),
        subscriberCount: subscriptions.length,
        averagePrice: (totalRevenue / subscriptions.length).toString(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to calculate subscription revenue',
      });
    }
  }

  /**
   * Update tier
   */
  static async updateTier(tierId: string, data: {
    name?: string;
    price?: string;
    description?: string;
    benefits?: string[];
    maxMembers?: number;
    active?: boolean;
  }) {
    try {
      const tier = await db.update(subscriptionTiers)
        .set({
          name: data.name,
          price: data.price,
          description: data.description,
          benefits: data.benefits ? JSON.stringify(data.benefits) : undefined,
          maxMembers: data.maxMembers,
          active: data.active,
          updatedAt: new Date(),
        })
        .where(eq(subscriptionTiers.id, tierId))
        .returning();

      return tier[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update subscription tier',
      });
    }
  }

  /**
   * Delete tier
   */
  static async deleteTier(tierId: string) {
    try {
      // Deactivate tier instead of deleting
      await db.update(subscriptionTiers)
        .set({
          active: false,
          updatedAt: new Date(),
        })
        .where(eq(subscriptionTiers.id, tierId));

      return { success: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete subscription tier',
      });
    }
  }

  /**
   * Get tiers (alias for getTiersByCreator)
   */
  static async getTiers(creatorId: string) {
    return this.getTiersByCreator(creatorId);
  }
}
