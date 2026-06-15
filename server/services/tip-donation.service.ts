import { db } from '../db';
import { tipsAndDonations } from '../../drizzle/schema-creator-economy';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { WalletService } from './wallet.service';

export class TipDonationService {
  /**
   * Send tip to creator
   */
  static async sendTip(creatorId: string, donorId: string, data: {
    amount: string;
    message?: string;
    contentId?: string;
    anonymous?: boolean;
  }) {
    try {
      const id = `tip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Process payment through wallet
      await WalletService.deduct(donorId, parseFloat(data.amount), `Tip to creator ${creatorId}`);

      // Credit creator wallet
      await WalletService.addCredit(creatorId, parseFloat(data.amount), `Tip from supporter`);

      // Record tip
      const tip = await db.insert(tipsAndDonations).values({
        id,
        creatorId,
        donorId,
        amount: data.amount,
        message: data.message,
        contentId: data.contentId,
        anonymous: data.anonymous || false,
      }).returning();

      return tip[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to send tip',
      });
    }
  }

  /**
   * Get tips for creator
   */
  static async getTipsForCreator(creatorId: string, limit: number = 50, offset: number = 0) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.creatorId, creatorId),
        limit,
        offset,
      });

      return tips;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch tips',
      });
    }
  }

  /**
   * Get tips sent by user
   */
  static async getTipsSentByUser(donorId: string, limit: number = 50, offset: number = 0) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.donorId, donorId),
        limit,
        offset,
      });

      return tips;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch tips sent',
      });
    }
  }

  /**
   * Get total tips for creator
   */
  static async getTotalTipsForCreator(creatorId: string) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.creatorId, creatorId),
      });

      const totalAmount = tips.reduce((sum: number, tip: any) => {
        return sum + parseFloat(tip.amount);
      }, 0);

      return {
        totalTips: totalAmount.toString(),
        tipCount: tips.length,
        averageTip: (totalAmount / tips.length).toString(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to calculate total tips',
      });
    }
  }

  /**
   * Get top supporters
   */
  static async getTopSupporters(creatorId: string, limit: number = 10) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.creatorId, creatorId),
      });

      // Group by donor and sum amounts
      const supporterMap = new Map<string, { donorId: string; totalAmount: number; tipCount: number }>();

      tips.forEach((tip: any) => {
        if (tip.anonymous) return;

        const existing = supporterMap.get(tip.donorId);
        if (existing) {
          existing.totalAmount += parseFloat(tip.amount);
          existing.tipCount += 1;
        } else {
          supporterMap.set(tip.donorId, {
            donorId: tip.donorId,
            totalAmount: parseFloat(tip.amount),
            tipCount: 1,
          });
        }
      });

      const supporters = Array.from(supporterMap.values())
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, limit);

      return supporters;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top supporters',
      });
    }
  }

  /**
   * Get tips for specific content
   */
  static async getTipsForContent(contentId: string) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.contentId, contentId),
      });

      const totalAmount = tips.reduce((sum: number, tip: any) => {
        return sum + parseFloat(tip.amount);
      }, 0);

      return {
        tips,
        totalAmount: totalAmount.toString(),
        tipCount: tips.length,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch tips for content',
      });
    }
  }

  /**
   * Get monthly tip statistics
   */
  static async getMonthlyTipStats(creatorId: string, month: string) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        where: eq(tipsAndDonations.creatorId, creatorId),
      });

      // Filter by month (assuming createdAt is stored)
      const monthTips = tips.filter((tip: any) => {
        const tipDate = new Date(tip.createdAt);
        const tipMonth = `${tipDate.getFullYear()}-${String(tipDate.getMonth() + 1).padStart(2, '0')}`;
        return tipMonth === month;
      });

      const totalAmount = monthTips.reduce((sum: number, tip: any) => {
        return sum + parseFloat(tip.amount);
      }, 0);

      return {
        totalAmount: totalAmount.toString(),
        tipCount: monthTips.length,
        averageTip: monthTips.length > 0 ? (totalAmount / monthTips.length).toString() : '0',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch monthly tip statistics',
      });
    }
  }

  /**
   * Get tip leaderboard
   */
  static async getTipLeaderboard(limit: number = 20) {
    try {
      const tips = await db.query.tipsAndDonations.findMany({
        limit: 1000, // Fetch all to aggregate
      });

      // Group by creator
      const creatorMap = new Map<string, { creatorId: string; totalAmount: number; tipCount: number }>();

      tips.forEach((tip: any) => {
        const existing = creatorMap.get(tip.creatorId);
        if (existing) {
          existing.totalAmount += parseFloat(tip.amount);
          existing.tipCount += 1;
        } else {
          creatorMap.set(tip.creatorId, {
            creatorId: tip.creatorId,
            totalAmount: parseFloat(tip.amount),
            tipCount: 1,
          });
        }
      });

      const leaderboard = Array.from(creatorMap.values())
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, limit);

      return leaderboard;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch tip leaderboard',
      });
    }
  }
}
