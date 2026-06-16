import { db } from '../db';
import { creatorProfiles, creatorVerifications } from '../../drizzle/schema-creator-economy';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export class CreatorProfileService {
  /**
   * Create a new creator profile
   */
  static async createProfile(userId: string, data: {
    displayName: string;
    bio?: string;
    category?: string;
    website?: string;
    socialLinks?: Record<string, string>;
  }) {
    try {
      const id = `creator_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const profile = await db.insert(creatorProfiles).values({
        id,
        userId,
        displayName: data.displayName,
        bio: data.bio,
        category: data.category,
        website: data.website,
        socialLinks: data.socialLinks ? JSON.stringify(data.socialLinks) : null,
        status: 'pending',
        verificationStatus: 'unverified',
      }).returning();

      return profile[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create creator profile',
      });
    }
  }

  /**
   * Get creator profile by user ID
   */
  static async getProfileByUserId(userId: string) {
    try {
      const profile = await db.query.creatorProfiles.findFirst({
        where: eq(creatorProfiles.userId, userId),
      });

      if (!profile) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return profile;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch creator profile',
      });
    }
  }

  /**
   * Get creator profile by ID
   */
  static async getProfileById(creatorId: string) {
    try {
      const profile = await db.query.creatorProfiles.findFirst({
        where: eq(creatorProfiles.id, creatorId),
      });

      if (!profile) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return profile;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch creator profile',
      });
    }
  }

  /**
   * Update creator profile
   */
  static async updateProfile(creatorId: string, data: {
    displayName?: string;
    bio?: string;
    profileImage?: string;
    coverImage?: string;
    category?: string;
    website?: string;
    socialLinks?: Record<string, string>;
  }) {
    try {
      const profile = await db.update(creatorProfiles)
        .set({
          displayName: data.displayName,
          bio: data.bio,
          profileImage: data.profileImage,
          coverImage: data.coverImage,
          category: data.category,
          website: data.website,
          socialLinks: data.socialLinks ? JSON.stringify(data.socialLinks) : undefined,
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      if (!profile.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return profile[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update creator profile',
      });
    }
  }

  /**
   * Activate professional mode
   */
  static async activateProfessionalMode(creatorId: string) {
    try {
      const profile = await db.update(creatorProfiles)
        .set({
          status: 'active',
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      if (!profile.length) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return profile[0];
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to activate professional mode',
      });
    }
  }

  /**
   * Submit verification request
   */
  static async submitVerification(creatorId: string, data: {
    documentType: string;
    documentUrl: string;
  }) {
    try {
      const id = `verify_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const verification = await db.insert(creatorVerifications).values({
        id,
        creatorId,
        documentType: data.documentType,
        documentUrl: data.documentUrl,
        status: 'pending',
      }).returning();

      return verification[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to submit verification',
      });
    }
  }

  /**
   * Get verification status
   */
  static async getVerificationStatus(creatorId: string) {
    try {
      const verification = await db.query.creatorVerifications.findFirst({
        where: eq(creatorVerifications.creatorId, creatorId),
      });

      return verification || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch verification status',
      });
    }
  }

  /**
   * Approve verification (admin only)
   */
  static async approveVerification(creatorId: string) {
    try {
      // Update verification status
      await db.update(creatorVerifications)
        .set({
          status: 'verified',
          verifiedAt: new Date(),
        })
        .where(eq(creatorVerifications.creatorId, creatorId));

      // Update creator profile with verification badge
      const profile = await db.update(creatorProfiles)
        .set({
          verificationStatus: 'verified',
          verificationBadge: true,
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      return profile[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to approve verification',
      });
    }
  }

  /**
   * Reject verification (admin only)
   */
  static async rejectVerification(creatorId: string, reason: string) {
    try {
      await db.update(creatorVerifications)
        .set({
          status: 'rejected',
          rejectionReason: reason,
        })
        .where(eq(creatorVerifications.creatorId, creatorId));

      return { success: true };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to reject verification',
      });
    }
  }

  /**
   * Get creator discovery list
   */
  static async getCreatorsByCategory(category: string, limit: number = 20, offset: number = 0) {
    try {
      const creators = await db.query.creatorProfiles.findMany({
        where: and(
          eq(creatorProfiles.category, category),
          eq(creatorProfiles.status, 'active'),
          eq(creatorProfiles.verificationBadge, true)
        ),
        limit,
        offset,
      });

      return creators;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch creators',
      });
    }
  }

  /**
   * Get trending creators
   */
  static async getTrendingCreators(limit: number = 20) {
    try {
      const creators = await db.query.creatorProfiles.findMany({
        where: and(
          eq(creatorProfiles.status, 'active'),
          eq(creatorProfiles.verificationBadge, true)
        ),
        limit,
        orderBy: (creators: any) => [
          // Order by engagement rate descending
          creators.engagementRate,
        ],
      });

      return creators;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch trending creators',
      });
    }
  }

  /**
   * Update creator statistics
   */
  static async updateCreatorStats(creatorId: string, stats: {
    totalFollowers?: number;
    totalPosts?: number;
    totalEarnings?: string;
    monthlyEarnings?: string;
    engagementRate?: string;
  }) {
    try {
      const profile = await db.update(creatorProfiles)
        .set({
          totalFollowers: stats.totalFollowers,
          totalPosts: stats.totalPosts,
          totalEarnings: stats.totalEarnings,
          monthlyEarnings: stats.monthlyEarnings,
          engagementRate: stats.engagementRate,
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      return profile[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update creator statistics',
      });
    }
  }

  /**
   * Suspend creator (admin only)
   */
  static async suspendCreator(creatorId: string, reason: string) {
    try {
      const profile = await db.update(creatorProfiles)
        .set({
          status: 'suspended',
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      return profile[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to suspend creator',
      });
    }
  }

  /**
   * Deactivate creator
   */
  static async deactivateCreator(creatorId: string) {
    try {
      const profile = await db.update(creatorProfiles)
        .set({
          status: 'deactivated',
          updatedAt: new Date(),
        })
        .where(eq(creatorProfiles.id, creatorId))
        .returning();

      return profile[0];
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to deactivate creator',
      });
    }
  }

  /**
   * Get profile by creator ID (alias for getProfileByUserId)
   */
  static async getProfile(creatorId: string) {
    try {
      const profile = await db.query.creatorProfiles.findFirst({
        where: eq(creatorProfiles.id, creatorId),
      });

      if (!profile) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return profile;
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch creator profile',
      });
    }
  }

  /**
   * Enable professional mode (alias for activateProfessionalMode)
   */
  static async enableProfessionalMode(userId: string) {
    try {
      const profile = await db.query.creatorProfiles.findFirst({
        where: eq(creatorProfiles.userId, userId),
      });

      if (!profile) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creator profile not found',
        });
      }

      return this.activateProfessionalMode(profile.id);
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to enable professional mode',
      });
    }
  }
}
