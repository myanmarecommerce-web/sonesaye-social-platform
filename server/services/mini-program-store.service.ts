/**
 * Mini Program Store Service
 * Application discovery, categories, ratings, reviews, and verification
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Mini Program Store Listing
 */
export interface MiniProgramListing {
  id: string;
  miniProgramId: string;
  category: string;
  featured: boolean;
  downloads: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  createdAt: Date;
}

/**
 * Mini Program Store Service
 */
export class MiniProgramStoreService {
  private static listings = new Map<string, MiniProgramListing>();
  private static categories = new Set([
    'shopping',
    'restaurant',
    'hotel',
    'travel',
    'ticket_booking',
    'event_registration',
    'donation',
    'healthcare',
    'education',
    'government',
    'erp',
    'crm',
    'entertainment',
    'productivity',
    'utilities',
  ]);

  /**
   * Create listing
   */
  static async createListing(miniProgramId: string, category: string): Promise<MiniProgramListing> {
    try {
      if (!this.categories.has(category)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Invalid category: ${category}`,
        });
      }

      const id = uuidv4();
      const now = new Date();

      const listing: MiniProgramListing = {
        id,
        miniProgramId,
        category,
        featured: false,
        downloads: 0,
        rating: 0,
        reviewCount: 0,
        verified: false,
        createdAt: now,
      };

      this.listings.set(id, listing);

      return listing;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create listing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get listing
   */
  static async getListing(id: string): Promise<MiniProgramListing | undefined> {
    try {
      return this.listings.get(id);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get listing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get listings by category
   */
  static async getListingsByCategory(category: string): Promise<MiniProgramListing[]> {
    try {
      const listings: MiniProgramListing[] = [];

      for (const listing of this.listings.values()) {
        if (listing.category === category) {
          listings.push(listing);
        }
      }

      return listings.sort((a, b) => b.downloads - a.downloads);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get listings: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get featured listings
   */
  static async getFeaturedListings(): Promise<MiniProgramListing[]> {
    try {
      const listings: MiniProgramListing[] = [];

      for (const listing of this.listings.values()) {
        if (listing.featured) {
          listings.push(listing);
        }
      }

      return listings;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get featured listings: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Verify listing
   */
  static async verifyListing(id: string): Promise<MiniProgramListing | undefined> {
    try {
      const listing = this.listings.get(id);
      if (!listing) return undefined;

      listing.verified = true;

      return listing;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to verify listing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Feature listing
   */
  static async featureListing(id: string): Promise<MiniProgramListing | undefined> {
    try {
      const listing = this.listings.get(id);
      if (!listing) return undefined;

      listing.featured = true;

      return listing;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to feature listing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get statistics
   */
  static getStatistics(): {
    totalListings: number;
    verifiedListings: number;
    featuredListings: number;
    totalDownloads: number;
  } {
    let verifiedListings = 0;
    let featuredListings = 0;
    let totalDownloads = 0;

    for (const listing of this.listings.values()) {
      if (listing.verified) verifiedListings++;
      if (listing.featured) featuredListings++;
      totalDownloads += listing.downloads;
    }

    return {
      totalListings: this.listings.size,
      verifiedListings,
      featuredListings,
      totalDownloads,
    };
  }
}

/**
 * Export singleton instance
 */
export const miniProgramStoreService = MiniProgramStoreService;
