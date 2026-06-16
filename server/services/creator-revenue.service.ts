import { db } from '../db';
import { creatorRevenue } from '../../drizzle/schema-creator-economy';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class CreatorRevenueService {
  /**
   * Get or create monthly revenue record
   */
  static async getOrCreateMonthlyRecord(creatorId: string, month: string) {
    try {
      let record = await db.query.creatorRevenue.findFirst({
        where: and(
          eq(creatorRevenue.creatorId, creatorId),
          eq(creatorRevenue.month, month)
        ),
      });

      if (!record) {
        const id = `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const created = await db.insert(creatorRevenue).values({
          id,
          creatorId,
          month,
          subscriptionRevenue: '0',
          premiumContentRevenue: '0',
          digitalProductRevenue: '0',
          tipsRevenue: '0',
          affiliateRevenue: '0',
          sponsorshipRevenue: '0',
          totalRevenue: '0',
          platformFee: '0',
          netRevenue: '0',
        }).returning();

        record = created[0];
      }

      return record;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get or create revenue record',
      });
    }
  }

  /**
   * Add subscription revenue
   */
  static async addSubscriptionRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.subscriptionRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        subscriptionRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add subscription revenue',
      });
    }
  }

  /**
   * Add premium content revenue
   */
  static async addPremiumContentRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.premiumContentRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        premiumContentRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add premium content revenue',
      });
    }
  }

  /**
   * Add digital product revenue
   */
  static async addDigitalProductRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.digitalProductRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        digitalProductRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add digital product revenue',
      });
    }
  }

  /**
   * Add tips revenue
   */
  static async addTipsRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.tipsRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        tipsRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add tips revenue',
      });
    }
  }

  /**
   * Add affiliate revenue
   */
  static async addAffiliateRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.affiliateRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        affiliateRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add affiliate revenue',
      });
    }
  }

  /**
   * Add sponsorship revenue
   */
  static async addSponsorshipRevenue(creatorId: string, month: string, amount: string) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);
      const newAmount = (parseFloat(record.sponsorshipRevenue) + parseFloat(amount)).toString();

      return this.updateRevenue(creatorId, month, {
        sponsorshipRevenue: newAmount,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to add sponsorship revenue',
      });
    }
  }

  /**
   * Update revenue record
   */
  static async updateRevenue(creatorId: string, month: string, data: {
    subscriptionRevenue?: string;
    premiumContentRevenue?: string;
    digitalProductRevenue?: string;
    tipsRevenue?: string;
    affiliateRevenue?: string;
    sponsorshipRevenue?: string;
  }) {
    try {
      const record = await this.getOrCreateMonthlyRecord(creatorId, month);

      const subscriptionRevenue = data.subscriptionRevenue || record.subscriptionRevenue;
      const premiumContentRevenue = data.premiumContentRevenue || record.premiumContentRevenue;
      const digitalProductRevenue = data.digitalProductRevenue || record.digitalProductRevenue;
      const tipsRevenue = data.tipsRevenue || record.tipsRevenue;
      const affiliateRevenue = data.affiliateRevenue || record.affiliateRevenue;
      const sponsorshipRevenue = data.sponsorshipRevenue || record.sponsorshipRevenue;

      const totalRevenue = (
        parseFloat(subscriptionRevenue) +
        parseFloat(premiumContentRevenue) +
        parseFloat(digitalProductRevenue) +
        parseFloat(tipsRevenue) +
        parseFloat(affiliateRevenue) +
        parseFloat(sponsorshipRevenue)
      ).toString();

      const platformFee = (parseFloat(totalRevenue) * 0.1).toString(); // 10% platform fee
      const netRevenue = (parseFloat(totalRevenue) - parseFloat(platformFee)).toString();

      const updated = await db.update(creatorRevenue)
        .set({
          subscriptionRevenue,
          premiumContentRevenue,
          digitalProductRevenue,
          tipsRevenue,
          affiliateRevenue,
          sponsorshipRevenue,
          totalRevenue,
          platformFee,
          netRevenue,
          updatedAt: new Date(),
        })
        .where(and(
          eq(creatorRevenue.creatorId, creatorId),
          eq(creatorRevenue.month, month)
        ))
        .returning();

      return updated[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update revenue',
      });
    }
  }

  /**
   * Get monthly revenue
   */
  static async getMonthlyRevenue(creatorId: string, month: string) {
    try {
      const record = await db.query.creatorRevenue.findFirst({
        where: and(
          eq(creatorRevenue.creatorId, creatorId),
          eq(creatorRevenue.month, month)
        ),
      });

      return record || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch monthly revenue',
      });
    }
  }

  /**
   * Get annual revenue
   */
  static async getAnnualRevenue(creatorId: string, year: string) {
    try {
      const records = await db.query.creatorRevenue.findMany({
        where: eq(creatorRevenue.creatorId, creatorId),
      });

      const yearRecords = records.filter((r: any) => r.month.startsWith(year));

      const totalRevenue = yearRecords.reduce((sum: number, r: any) => {
        return sum + parseFloat(r.totalRevenue);
      }, 0);

      const netRevenue = yearRecords.reduce((sum: number, r: any) => {
        return sum + parseFloat(r.netRevenue);
      }, 0);

      return {
        totalRevenue: totalRevenue.toString(),
        netRevenue: netRevenue.toString(),
        monthCount: yearRecords.length,
        averageMonthlyRevenue: (totalRevenue / yearRecords.length).toString(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch annual revenue',
      });
    }
  }

  /**
   * Get revenue breakdown
   */
  static async getRevenueBreakdown(creatorId: string, month: string) {
    try {
      const record = await this.getMonthlyRevenue(creatorId, month);

      if (!record) {
        return null;
      }

      return {
        subscription: record.subscriptionRevenue,
        premiumContent: record.premiumContentRevenue,
        digitalProduct: record.digitalProductRevenue,
        tips: record.tipsRevenue,
        affiliate: record.affiliateRevenue,
        sponsorship: record.sponsorshipRevenue,
        total: record.totalRevenue,
        platformFee: record.platformFee,
        net: record.netRevenue,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch revenue breakdown',
      });
    }
  }

  /**
   * Get top revenue sources
   */
  static async getTopRevenueSources(creatorId: string, month: string) {
    try {
      const record = await this.getMonthlyRevenue(creatorId, month);

      if (!record) {
        return [];
      }

      const sources = [
        { name: 'Subscriptions', amount: record.subscriptionRevenue },
        { name: 'Premium Content', amount: record.premiumContentRevenue },
        { name: 'Digital Products', amount: record.digitalProductRevenue },
        { name: 'Tips', amount: record.tipsRevenue },
        { name: 'Affiliate', amount: record.affiliateRevenue },
        { name: 'Sponsorship', amount: record.sponsorshipRevenue },
      ];

      return sources
        .filter((s) => parseFloat(s.amount) > 0)
        .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top revenue sources',
      });
    }
  }
}
