import { db } from '../db';
import { creatorAnalytics } from '../../drizzle/schema-creator-economy';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class CreatorAnalyticsService {
  /**
   * Record daily analytics
   */
  static async recordDailyAnalytics(creatorId: string, data: {
    date: string;
    followers: number;
    newFollowers: number;
    unfollows: number;
    totalViews: number;
    totalEngagements: number;
    totalComments: number;
    totalShares: number;
    totalLikes: number;
    engagementRate: string;
    impressions: number;
    clicks: number;
    conversions: number;
    revenue: string;
  }) {
    try {
      const id = `ana_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const analytics = await db.insert(creatorAnalytics).values({
        id,
        creatorId,
        date: data.date,
        followers: data.followers,
        newFollowers: data.newFollowers,
        unfollows: data.unfollows,
        totalViews: data.totalViews,
        totalEngagements: data.totalEngagements,
        totalComments: data.totalComments,
        totalShares: data.totalShares,
        totalLikes: data.totalLikes,
        engagementRate: data.engagementRate,
        impressions: data.impressions,
        clicks: data.clicks,
        conversions: data.conversions,
        revenue: data.revenue,
      }).returning();

      return analytics[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to record daily analytics',
      });
    }
  }

  /**
   * Get daily analytics
   */
  static async getDailyAnalytics(creatorId: string, date: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findFirst({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      return analytics || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch daily analytics',
      });
    }
  }

  /**
   * Get analytics for date range
   */
  static async getAnalyticsForDateRange(creatorId: string, startDate: string, endDate: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      // Filter by date range
      const filtered = analytics.filter((a: any) => {
        return a.date >= startDate && a.date <= endDate;
      });

      return filtered;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch analytics for date range',
      });
    }
  }

  /**
   * Get monthly analytics summary
   */
  static async getMonthlyAnalyticsSummary(creatorId: string, month: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      if (monthAnalytics.length === 0) {
        return null;
      }

      const totalViews = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalViews, 0);
      const totalEngagements = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalEngagements, 0);
      const totalComments = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalComments, 0);
      const totalShares = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalShares, 0);
      const totalLikes = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalLikes, 0);
      const totalImpressions = monthAnalytics.reduce((sum: number, a: any) => sum + a.impressions, 0);
      const totalClicks = monthAnalytics.reduce((sum: number, a: any) => sum + a.clicks, 0);
      const totalConversions = monthAnalytics.reduce((sum: number, a: any) => sum + a.conversions, 0);
      const totalRevenue = monthAnalytics.reduce((sum: number, a: any) => sum + parseFloat(a.revenue), 0);

      const avgEngagementRate = (totalEngagements / totalViews * 100).toFixed(2);

      return {
        totalViews,
        totalEngagements,
        totalComments,
        totalShares,
        totalLikes,
        totalImpressions,
        totalClicks,
        totalConversions,
        totalRevenue: totalRevenue.toString(),
        averageEngagementRate: avgEngagementRate,
        dayCount: monthAnalytics.length,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch monthly analytics summary',
      });
    }
  }

  /**
   * Get growth metrics
   */
  static async getGrowthMetrics(creatorId: string, month: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      if (monthAnalytics.length === 0) {
        return null;
      }

      const totalNewFollowers = monthAnalytics.reduce((sum: number, a: any) => sum + a.newFollowers, 0);
      const totalUnfollows = monthAnalytics.reduce((sum: number, a: any) => sum + a.unfollows, 0);
      const netGrowth = totalNewFollowers - totalUnfollows;

      return {
        newFollowers: totalNewFollowers,
        unfollows: totalUnfollows,
        netGrowth,
        growthRate: ((netGrowth / totalNewFollowers) * 100).toFixed(2),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch growth metrics',
      });
    }
  }

  /**
   * Get engagement metrics
   */
  static async getEngagementMetrics(creatorId: string, month: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      if (monthAnalytics.length === 0) {
        return null;
      }

      const totalEngagements = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalEngagements, 0);
      const totalViews = monthAnalytics.reduce((sum: number, a: any) => sum + a.totalViews, 0);
      const avgEngagementRate = (totalEngagements / totalViews * 100).toFixed(2);

      const engagement = {
        totalEngagements,
        totalComments: monthAnalytics.reduce((sum: number, a: any) => sum + a.totalComments, 0),
        totalShares: monthAnalytics.reduce((sum: number, a: any) => sum + a.totalShares, 0),
        totalLikes: monthAnalytics.reduce((sum: number, a: any) => sum + a.totalLikes, 0),
        averageEngagementRate: avgEngagementRate,
      };

      return engagement;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch engagement metrics',
      });
    }
  }

  /**
   * Get conversion metrics
   */
  static async getConversionMetrics(creatorId: string, month: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      if (monthAnalytics.length === 0) {
        return null;
      }

      const totalClicks = monthAnalytics.reduce((sum: number, a: any) => sum + a.clicks, 0);
      const totalConversions = monthAnalytics.reduce((sum: number, a: any) => sum + a.conversions, 0);
      const conversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(2) : '0';

      return {
        totalClicks,
        totalConversions,
        conversionRate,
        totalImpressions: monthAnalytics.reduce((sum: number, a: any) => sum + a.impressions, 0),
        ctr: ((totalClicks / monthAnalytics.reduce((sum: number, a: any) => sum + a.impressions, 0)) * 100).toFixed(2),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch conversion metrics',
      });
    }
  }

  /**
   * Get revenue metrics
   */
  static async getRevenueMetrics(creatorId: string, month: string) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      if (monthAnalytics.length === 0) {
        return null;
      }

      const totalRevenue = monthAnalytics.reduce((sum: number, a: any) => sum + parseFloat(a.revenue), 0);
      const avgDailyRevenue = (totalRevenue / monthAnalytics.length).toFixed(2);

      return {
        totalRevenue: totalRevenue.toString(),
        averageDailyRevenue: avgDailyRevenue,
        dayCount: monthAnalytics.length,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch revenue metrics',
      });
    }
  }

  /**
   * Get top performing days
   */
  static async getTopPerformingDays(creatorId: string, month: string, limit: number = 10) {
    try {
      const analytics = await db.query.creatorAnalytics.findMany({
        where: eq(creatorAnalytics.creatorId, creatorId),
      });

      const monthAnalytics = analytics.filter((a: any) => a.date.startsWith(month));

      const topDays = monthAnalytics
        .sort((a: any, b: any) => parseFloat(b.revenue) - parseFloat(a.revenue))
        .slice(0, limit);

      return topDays;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top performing days',
      });
    }
  }
}
