import { db } from '../db';
import {
  affiliatePrograms,
  affiliateConversions,
} from '../../drizzle/schema-creator-economy';
import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class AffiliateService {
  /**
   * Create affiliate program
   */
  static async createProgram(creatorId: string, data: {
    name: string;
    description?: string;
    commissionRate: string;
  }) {
    try {
      const id = `aff_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const affiliateLink = `${process.env.VITE_FRONTEND_FORGE_API_URL}/aff/${id}`;

      const program = await db.insert(affiliatePrograms).values({
        id,
        creatorId,
        name: data.name,
        description: data.description,
        commissionRate: data.commissionRate,
        affiliateLink,
        active: true,
      }).returning();

      return program[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create affiliate program',
      });
    }
  }

  /**
   * Get programs for creator
   */
  static async getProgramsByCreator(creatorId: string) {
    try {
      const programs = await db.query.affiliatePrograms.findMany({
        where: eq(affiliatePrograms.creatorId, creatorId),
      });

      return programs;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch affiliate programs',
      });
    }
  }

  /**
   * Track affiliate click
   */
  static async trackClick(affiliateLink: string, userId: string) {
    try {
      const program = await db.query.affiliatePrograms.findFirst({
        where: eq(affiliatePrograms.affiliateLink, affiliateLink),
      });

      if (!program) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Affiliate program not found',
        });
      }

      // Store click in session/cache for conversion tracking
      return {
        programId: program.id,
        creatorId: program.creatorId,
        commissionRate: program.commissionRate,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to track affiliate click',
      });
    }
  }

  /**
   * Record affiliate conversion
   */
  static async recordConversion(programId: string, creatorId: string, data: {
    userId: string;
    productId: string;
    saleAmount: string;
    commissionRate: string;
  }) {
    try {
      const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const commission = (parseFloat(data.saleAmount) * parseFloat(data.commissionRate) / 100).toString();

      const conversion = await db.insert(affiliateConversions).values({
        id,
        programId,
        creatorId,
        userId: data.userId,
        productId: data.productId,
        saleAmount: data.saleAmount,
        commission,
        status: 'pending',
        convertedAt: new Date(),
      }).returning();

      return conversion[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to record affiliate conversion',
      });
    }
  }

  /**
   * Get conversions for program
   */
  static async getConversionsByProgram(programId: string, limit: number = 50, offset: number = 0) {
    try {
      const conversions = await db.query.affiliateConversions.findMany({
        where: eq(affiliateConversions.programId, programId),
        limit,
        offset,
      });

      return conversions;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch conversions',
      });
    }
  }

  /**
   * Get affiliate earnings
   */
  static async getAffiliateEarnings(creatorId: string) {
    try {
      const conversions = await db.query.affiliateConversions.findMany({
        where: eq(affiliateConversions.creatorId, creatorId),
      });

      const totalEarnings = conversions.reduce((sum: number, conv: any) => {
        return sum + parseFloat(conv.commission);
      }, 0);

      const pendingEarnings = conversions
        .filter((conv: any) => conv.status === 'pending')
        .reduce((sum: number, conv: any) => {
          return sum + parseFloat(conv.commission);
        }, 0);

      const completedEarnings = conversions
        .filter((conv: any) => conv.status === 'completed')
        .reduce((sum: number, conv: any) => {
          return sum + parseFloat(conv.commission);
        }, 0);

      return {
        totalEarnings: totalEarnings.toString(),
        pendingEarnings: pendingEarnings.toString(),
        completedEarnings: completedEarnings.toString(),
        conversionCount: conversions.length,
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch affiliate earnings',
      });
    }
  }

  /**
   * Approve conversion
   */
  static async approveConversion(conversionId: string) {
    try {
      const conversion = await db.update(affiliateConversions)
        .set({
          status: 'completed',
        })
        .where(eq(affiliateConversions.id, conversionId))
        .returning();

      return conversion[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to approve conversion',
      });
    }
  }

  /**
   * Reject conversion
   */
  static async rejectConversion(conversionId: string) {
    try {
      const conversion = await db.update(affiliateConversions)
        .set({
          status: 'rejected',
        })
        .where(eq(affiliateConversions.id, conversionId))
        .returning();

      return conversion[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to reject conversion',
      });
    }
  }

  /**
   * Update affiliate program
   */
  static async updateProgram(programId: string, data: {
    name?: string;
    description?: string;
    commissionRate?: string;
    active?: boolean;
  }) {
    try {
      const program = await db.update(affiliatePrograms)
        .set({
          name: data.name,
          description: data.description,
          commissionRate: data.commissionRate,
          active: data.active,
          updatedAt: new Date(),
        })
        .where(eq(affiliatePrograms.id, programId))
        .returning();

      return program[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update affiliate program',
      });
    }
  }

  /**
   * Get top affiliates
   */
  static async getTopAffiliates(limit: number = 20) {
    try {
      const conversions = await db.query.affiliateConversions.findMany({
        limit: 1000,
      });

      // Group by creator
      const affiliateMap = new Map<string, { creatorId: string; totalEarnings: number; conversionCount: number }>();

      conversions.forEach((conv: any) => {
        const existing = affiliateMap.get(conv.creatorId);
        if (existing) {
          existing.totalEarnings += parseFloat(conv.commission);
          existing.conversionCount += 1;
        } else {
          affiliateMap.set(conv.creatorId, {
            creatorId: conv.creatorId,
            totalEarnings: parseFloat(conv.commission),
            conversionCount: 1,
          });
        }
      });

      const topAffiliates = Array.from(affiliateMap.values())
        .sort((a, b) => b.totalEarnings - a.totalEarnings)
        .slice(0, limit);

      return topAffiliates;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch top affiliates',
      });
    }
  }
}
