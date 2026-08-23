/**
 * Mini Program Marketplace Service
 * Store, categories, featured apps, search, ratings, reviews, developer profiles
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Mini Program Review
 */
export interface MiniProgramReview {
  id: string;
  miniProgramId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

/**
 * Mini Program Marketplace Service
 */
export class MiniProgramMarketplaceService {
  private static reviews = new Map<string, MiniProgramReview[]>();
  private static developerProfiles = new Map<string, Record<string, any>>();

  /**
   * Create review
   */
  static async createReview(
    miniProgramId: string,
    userId: string,
    rating: number,
    comment: string
  ): Promise<MiniProgramReview> {
    try {
      if (rating < 1 || rating > 5) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Rating must be between 1 and 5',
        });
      }

      const id = uuidv4();
      const now = new Date();

      const review: MiniProgramReview = {
        id,
        miniProgramId,
        userId,
        rating,
        comment,
        createdAt: now,
      };

      if (!this.reviews.has(miniProgramId)) {
        this.reviews.set(miniProgramId, []);
      }

      this.reviews.get(miniProgramId)!.push(review);

      return review;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create review: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get reviews
   */
  static async getReviews(miniProgramId: string, limit: number = 10): Promise<MiniProgramReview[]> {
    try {
      const reviews = this.reviews.get(miniProgramId) || [];

      return reviews.slice(-limit).reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get reviews: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get average rating
   */
  static async getAverageRating(miniProgramId: string): Promise<number> {
    try {
      const reviews = this.reviews.get(miniProgramId) || [];

      if (reviews.length === 0) return 0;

      const sum = reviews.reduce((acc, review) => acc + review.rating, 0);

      return sum / reviews.length;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get average rating: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create developer profile
   */
  static async createDeveloperProfile(
    developerId: string,
    name: string,
    description: string
  ): Promise<Record<string, any>> {
    try {
      const profile = {
        id: uuidv4(),
        developerId,
        name,
        description,
        apps: 0,
        followers: 0,
        rating: 0,
        verified: false,
        createdAt: new Date(),
      };

      this.developerProfiles.set(developerId, profile);

      return profile;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create developer profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get developer profile
   */
  static async getDeveloperProfile(developerId: string): Promise<Record<string, any> | undefined> {
    try {
      return this.developerProfiles.get(developerId);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get developer profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalReviews: number;
    totalDevelopers: number;
    averageRating: number;
  } {
    let totalReviews = 0;
    let totalRating = 0;

    for (const reviews of this.reviews.values()) {
      totalReviews += reviews.length;
      totalRating += reviews.reduce((acc, r) => acc + r.rating, 0);
    }

    const averageRating = totalReviews > 0 ? totalRating / totalReviews : 0;

    return {
      totalReviews,
      totalDevelopers: this.developerProfiles.size,
      averageRating: Math.round(averageRating * 100) / 100,
    };
  }
}

/**
 * Export singleton instance
 */
export const miniProgramMarketplaceService = MiniProgramMarketplaceService;
