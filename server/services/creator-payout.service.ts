import { db } from '../db';
import { creatorPayouts, creatorProfiles } from '../../drizzle/schema-creator-economy';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class CreatorPayoutService {
  /**
   * Request payout
   */
  static async requestPayout(creatorId: string, data: {
    amount: string;
    paymentMethod: string;
  }) {
    try {
      // Verify creator has sufficient balance
      const profile = await db.query.creatorProfiles.findFirst({
        where: eq(creatorProfiles.id, creatorId),
      });

      if (!profile) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      if (parseFloat(profile.monthlyEarnings) < parseFloat(data.amount)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Insufficient balance for payout',
        });
      }

      const id = `payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const payout = await db.insert(creatorPayouts).values({
        id,
        creatorId,
        amount: data.amount,
        currency: 'USD',
        paymentMethod: data.paymentMethod,
        status: 'pending',
        requestedAt: new Date(),
      }).returning();

      return payout[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to request payout',
      });
    }
  }

  /**
   * Get pending payouts
   */
  static async getPendingPayouts(creatorId?: string) {
    try {
      let query = db.query.creatorPayouts.findMany({
        where: eq(creatorPayouts.status, 'pending'),
      });

      if (creatorId) {
        query = db.query.creatorPayouts.findMany({
          where: eq(creatorPayouts.creatorId, creatorId),
        });
      }

      return query;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch pending payouts',
      });
    }
  }

  /**
   * Approve payout (admin only)
   */
  static async approvePayout(payoutId: string) {
    try {
      const payout = await db.update(creatorPayouts)
        .set({
          status: 'processing',
          updatedAt: new Date(),
        })
        .where(eq(creatorPayouts.id, payoutId))
        .returning();

      if (!payout.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payout not found',
        });
      }

      return payout[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to approve payout',
      });
    }
  }

  /**
   * Complete payout
   */
  static async completePayout(payoutId: string, transactionId: string) {
    try {
      const payout = await db.update(creatorPayouts)
        .set({
          status: 'completed',
          transactionId,
          processedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(creatorPayouts.id, payoutId))
        .returning();

      if (!payout.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payout not found',
        });
      }

      return payout[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to complete payout',
      });
    }
  }

  /**
   * Reject payout (admin only)
   */
  static async rejectPayout(payoutId: string, reason: string) {
    try {
      const payout = await db.update(creatorPayouts)
        .set({
          status: 'failed',
          failureReason: reason,
          updatedAt: new Date(),
        })
        .where(eq(creatorPayouts.id, payoutId))
        .returning();

      if (!payout.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payout not found',
        });
      }

      return payout[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to reject payout',
      });
    }
  }

  /**
   * Get payout history
   */
  static async getPayoutHistory(creatorId: string, limit: number = 50, offset: number = 0) {
    try {
      const payouts = await db.query.creatorPayouts.findMany({
        where: eq(creatorPayouts.creatorId, creatorId),
        limit,
        offset,
      });

      return payouts;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch payout history',
      });
    }
  }

  /**
   * Get payout statistics
   */
  static async getPayoutStats(creatorId: string) {
    try {
      const payouts = await db.query.creatorPayouts.findMany({
        where: eq(creatorPayouts.creatorId, creatorId),
      });

      const totalPayouts = payouts.reduce((sum: number, p: any) => {
        if (p.status === 'completed') {
          return sum + parseFloat(p.amount);
        }
        return sum;
      }, 0);

      const pendingPayouts = payouts.reduce((sum: number, p: any) => {
        if (p.status === 'pending' || p.status === 'processing') {
          return sum + parseFloat(p.amount);
        }
        return sum;
      }, 0);

      const failedPayouts = payouts.reduce((sum: number, p: any) => {
        if (p.status === 'failed' || p.status === 'cancelled') {
          return sum + parseFloat(p.amount);
        }
        return sum;
      }, 0);

      return {
        totalPayouts: totalPayouts.toString(),
        pendingPayouts: pendingPayouts.toString(),
        failedPayouts: failedPayouts.toString(),
        payoutCount: payouts.length,
        averagePayout: (totalPayouts / payouts.length).toString(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch payout statistics',
      });
    }
  }

  /**
   * Cancel payout
   */
  static async cancelPayout(payoutId: string) {
    try {
      const payout = await db.update(creatorPayouts)
        .set({
          status: 'cancelled',
          updatedAt: new Date(),
        })
        .where(eq(creatorPayouts.id, payoutId))
        .returning();

      if (!payout.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payout not found',
        });
      }

      return payout[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to cancel payout',
      });
    }
  }

  /**
   * Get all pending payouts (admin)
   */
  static async getAllPendingPayouts(limit: number = 100, offset: number = 0) {
    try {
      const payouts = await db.query.creatorPayouts.findMany({
        where: eq(creatorPayouts.status, 'pending'),
        limit,
        offset,
      });

      return payouts;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch pending payouts',
      });
    }
  }

  /**
   * Process batch payouts (admin)
   */
  static async processBatchPayouts(payoutIds: string[]) {
    try {
      const results = [];

      for (const payoutId of payoutIds) {
        const payout = await this.approvePayout(payoutId);
        results.push(payout);
      }

      return results;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to process batch payouts',
      });
    }
  }
}
