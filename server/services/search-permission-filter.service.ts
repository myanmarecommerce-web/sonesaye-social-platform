/**
 * Search Permission Filter Service
 *
 * Enforces permission-based filtering for search results:
 * - User permissions
 * - Privacy settings
 * - Group membership
 * - Page visibility
 * - Marketplace visibility
 */

import { SearchDocument, SearchContentType } from "./search-index.service";

export interface UserContext {
  userId: string;
  role: "admin" | "user" | "moderator";
  groupIds: string[]; // Groups user is member of
  permissions: string[];
}

export interface FilterResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Search Permission Filter Service
 */
export class SearchPermissionFilterService {
  /**
   * Filter search results based on user permissions
   */
  filterResults(documents: SearchDocument[], userContext: UserContext): SearchDocument[] {
    return documents.filter((doc) => this.canAccess(doc, userContext).allowed);
  }

  /**
   * Check if user can access document
   */
  canAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Admin can access everything
    if (userContext.role === "admin") {
      return { allowed: true };
    }

    // Check visibility
    const visibilityCheck = this.checkVisibility(document, userContext);
    if (!visibilityCheck.allowed) {
      return visibilityCheck;
    }

    // Check type-specific permissions
    switch (document.type) {
      case "post":
        return this.checkPostAccess(document, userContext);
      case "marketplace":
        return this.checkMarketplaceAccess(document, userContext);
      case "page":
        return this.checkPageAccess(document, userContext);
      case "group":
        return this.checkGroupAccess(document, userContext);
      case "video":
        return this.checkVideoAccess(document, userContext);
      case "news":
        return this.checkNewsAccess(document, userContext);
      default:
        return { allowed: false, reason: "Unknown content type" };
    }
  }

  /**
   * Check visibility settings
   */
  private checkVisibility(document: SearchDocument, userContext: UserContext): FilterResult {
    switch (document.visibility) {
      case "public":
        return { allowed: true };

      case "private":
        // Only author can see private content
        return document.authorId === userContext.userId
          ? { allowed: true }
          : { allowed: false, reason: "Private content" };

      case "friends":
        // For now, treat as private (would need friend relationship check)
        return document.authorId === userContext.userId
          ? { allowed: true }
          : { allowed: false, reason: "Friends only" };

      case "group":
        // Check if user is member of group
        if (document.groupId && userContext.groupIds.includes(document.groupId)) {
          return { allowed: true };
        }
        return { allowed: false, reason: "Not a group member" };

      default:
        return { allowed: false, reason: "Unknown visibility" };
    }
  }

  /**
   * Check post access
   */
  private checkPostAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Post visibility already checked
    return { allowed: true };
  }

  /**
   * Check marketplace access
   */
  private checkMarketplaceAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Check if product is available for sale
    if (document.visibility === "private") {
      return { allowed: false, reason: "Product not available" };
    }

    // Check if product is in allowed category
    if (document.category) {
      // Could add category restrictions here
    }

    return { allowed: true };
  }

  /**
   * Check page access
   */
  private checkPageAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Pages are typically public or private
    if (document.visibility === "private" && document.authorId !== userContext.userId) {
      return { allowed: false, reason: "Page not accessible" };
    }

    return { allowed: true };
  }

  /**
   * Check group access
   */
  private checkGroupAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Check if user is member of group
    if (document.visibility === "private" && document.id) {
      if (!userContext.groupIds.includes(document.id)) {
        return { allowed: false, reason: "Not a group member" };
      }
    }

    return { allowed: true };
  }

  /**
   * Check video access
   */
  private checkVideoAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // Check if video is available
    if (document.visibility === "private" && document.authorId !== userContext.userId) {
      return { allowed: false, reason: "Video not accessible" };
    }

    return { allowed: true };
  }

  /**
   * Check news access
   */
  private checkNewsAccess(document: SearchDocument, userContext: UserContext): FilterResult {
    // News is typically public
    if (document.visibility === "private") {
      return { allowed: false, reason: "News not accessible" };
    }

    return { allowed: true };
  }

  /**
   * Filter documents by visibility
   */
  filterByVisibility(
    documents: SearchDocument[],
    visibility: "public" | "private" | "friends" | "group"
  ): SearchDocument[] {
    return documents.filter((doc) => doc.visibility === visibility);
  }

  /**
   * Filter documents by type
   */
  filterByType(documents: SearchDocument[], type: SearchContentType): SearchDocument[] {
    return documents.filter((doc) => doc.type === type);
  }

  /**
   * Filter documents by author
   */
  filterByAuthor(documents: SearchDocument[], authorId: string): SearchDocument[] {
    return documents.filter((doc) => doc.authorId === authorId);
  }

  /**
   * Filter documents by category
   */
  filterByCategory(documents: SearchDocument[], category: string): SearchDocument[] {
    return documents.filter((doc) => doc.category === category);
  }

  /**
   * Filter documents by date range
   */
  filterByDateRange(
    documents: SearchDocument[],
    startDate: number,
    endDate: number
  ): SearchDocument[] {
    return documents.filter((doc) => doc.createdAt >= startDate && doc.createdAt <= endDate);
  }

  /**
   * Filter documents by engagement threshold
   */
  filterByEngagementThreshold(
    documents: SearchDocument[],
    minLikes?: number,
    minComments?: number,
    minShares?: number,
    minViews?: number
  ): SearchDocument[] {
    return documents.filter((doc) => {
      if (minLikes !== undefined && doc.scoreMetadata.likes < minLikes) return false;
      if (minComments !== undefined && doc.scoreMetadata.comments < minComments) return false;
      if (minShares !== undefined && doc.scoreMetadata.shares < minShares) return false;
      if (minViews !== undefined && doc.scoreMetadata.views < minViews) return false;
      return true;
    });
  }

  /**
   * Filter documents by rating threshold
   */
  filterByRatingThreshold(documents: SearchDocument[], minRating: number): SearchDocument[] {
    return documents.filter((doc) => (doc.scoreMetadata.rating || 0) >= minRating);
  }

  /**
   * Filter documents by price range (for marketplace)
   */
  filterByPriceRange(
    documents: SearchDocument[],
    minPrice?: number,
    maxPrice?: number
  ): SearchDocument[] {
    return documents.filter((doc) => {
      if (!doc.price) return false;
      if (minPrice !== undefined && doc.price < minPrice) return false;
      if (maxPrice !== undefined && doc.price > maxPrice) return false;
      return true;
    });
  }

  /**
   * Apply multiple filters
   */
  applyMultipleFilters(
    documents: SearchDocument[],
    userContext: UserContext,
    filters?: {
      type?: SearchContentType;
      visibility?: "public" | "private" | "friends" | "group";
      category?: string;
      authorId?: string;
      minEngagement?: { likes?: number; comments?: number; shares?: number; views?: number };
      dateRange?: { start: number; end: number };
      priceRange?: { min?: number; max?: number };
      minRating?: number;
    }
  ): SearchDocument[] {
    let result = this.filterResults(documents, userContext);

    if (filters?.type) {
      result = this.filterByType(result, filters.type);
    }

    if (filters?.visibility) {
      result = this.filterByVisibility(result, filters.visibility);
    }

    if (filters?.category) {
      result = this.filterByCategory(result, filters.category);
    }

    if (filters?.authorId) {
      result = this.filterByAuthor(result, filters.authorId);
    }

    if (filters?.minEngagement) {
      result = this.filterByEngagementThreshold(
        result,
        filters.minEngagement.likes,
        filters.minEngagement.comments,
        filters.minEngagement.shares,
        filters.minEngagement.views
      );
    }

    if (filters?.dateRange) {
      result = this.filterByDateRange(result, filters.dateRange.start, filters.dateRange.end);
    }

    if (filters?.priceRange) {
      result = this.filterByPriceRange(result, filters.priceRange.min, filters.priceRange.max);
    }

    if (filters?.minRating) {
      result = this.filterByRatingThreshold(result, filters.minRating);
    }

    return result;
  }

  /**
   * Get filter statistics
   */
  getFilterStatistics(
    documents: SearchDocument[],
    userContext: UserContext
  ): {
    total: number;
    accessible: number;
    filtered: number;
    byType: Record<SearchContentType, number>;
    byVisibility: Record<string, number>;
  } {
    const accessible = this.filterResults(documents, userContext);
    const byType: Record<SearchContentType, number> = {
      post: 0,
      marketplace: 0,
      page: 0,
      group: 0,
      video: 0,
      news: 0,
    };
    const byVisibility: Record<string, number> = {
      public: 0,
      private: 0,
      friends: 0,
      group: 0,
    };

    accessible.forEach((doc) => {
      byType[doc.type]++;
      byVisibility[doc.visibility]++;
    });

    return {
      total: documents.length,
      accessible: accessible.length,
      filtered: documents.length - accessible.length,
      byType,
      byVisibility,
    };
  }
}

// Export singleton instance
export const searchPermissionFilterService = new SearchPermissionFilterService();
