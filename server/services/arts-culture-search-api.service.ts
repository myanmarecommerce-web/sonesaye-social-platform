/**
 * Arts & Culture Search API Service
 *
 * Provides domain-specific search for arts and culture content:
 * - "Show Myanmar photography"
 * - "Find digital artists"
 * - "Recommend poetry"
 * - "Popular paintings this week"
 * - "Discover cultural content"
 */

export interface SearchQuery {
  query: string;
  filters?: {
    type?: string;
    category?: string;
    style?: string;
    genre?: string;
    region?: string;
    dateRange?: { start: number; end: number };
    minEngagement?: number;
    minQuality?: number;
  };
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  id: string;
  title: string;
  type: string;
  category: string;
  description?: string;
  engagement: number;
  quality: number;
  relevance: number;
  tags: string[];
  createdAt: number;
}

/**
 * Arts & Culture Search API Service
 */
export class ArtsCultureSearchAPIService {
  private searchIndex: Map<string, SearchResult> = new Map();

  /**
   * Index search result
   */
  indexResult(result: SearchResult): void {
    this.searchIndex.set(result.id, result);
  }

  /**
   * Search for content
   */
  search(query: SearchQuery): SearchResult[] {
    const results: Array<{ result: SearchResult; relevance: number }> = [];

    const queryLower = query.query.toLowerCase();

    for (const result of this.searchIndex.values()) {
      // Check filters
      if (query.filters) {
        const f = query.filters;
        if (f.type && result.type !== f.type) continue;
        if (f.category && result.category !== f.category) continue;
        if (f.style && !result.tags.some((t) => t.includes(f.style!))) continue;
        if (f.genre && !result.tags.some((t) => t.includes(f.genre!))) continue;
        if (f.minEngagement && result.engagement < f.minEngagement) continue;
        if (f.minQuality && result.quality < f.minQuality) continue;
        if (f.dateRange) {
          if (result.createdAt < f.dateRange.start || result.createdAt > f.dateRange.end) {
            continue;
          }
        }
      }

      // Calculate relevance
      let relevance = 0;

      // Title match
      if (result.title.toLowerCase().includes(queryLower)) {
        relevance += 0.5;
      }

      // Description match
      if (result.description && result.description.toLowerCase().includes(queryLower)) {
        relevance += 0.3;
      }

      // Tag match
      const matchingTags = result.tags.filter((t) => t.toLowerCase().includes(queryLower)).length;
      relevance += matchingTags * 0.1;

      // Engagement boost
      relevance += result.engagement / 100 * 0.1;

      // Quality boost
      relevance += result.quality / 100 * 0.1;

      if (relevance > 0) {
        results.push({ result, relevance });
      }
    }

    // Sort by relevance
    results.sort((a, b) => b.relevance - a.relevance);

    // Apply offset and limit
    const offset = query.offset || 0;
    const limit = query.limit || 20;

    return results.slice(offset, offset + limit).map((r) => ({
      ...r.result,
      relevance: Math.round(r.relevance * 100),
    }));
  }

  /**
   * Search by region
   */
  searchByRegion(region: string, limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.tags.some((t) => t.toLowerCase().includes(region.toLowerCase()))) {
        results.push(result);
      }
    }

    // Sort by engagement and quality
    results.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return results.slice(0, limit);
  }

  /**
   * Search by type
   */
  searchByType(type: string, limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.type === type || result.type.includes(type)) {
        results.push(result);
      }
    }

    // Sort by engagement and quality
    results.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return results.slice(0, limit);
  }

  /**
   * Search by category
   */
  searchByCategory(category: string, limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.category === category || result.category.includes(category)) {
        results.push(result);
      }
    }

    // Sort by engagement and quality
    results.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return results.slice(0, limit);
  }

  /**
   * Search trending content
   */
  searchTrending(limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      results.push(result);
    }

    // Sort by engagement (trending)
    results.sort((a, b) => b.engagement - a.engagement);

    return results.slice(0, limit);
  }

  /**
   * Search recent content
   */
  searchRecent(days: number = 7, limit: number = 20): SearchResult[] {
    const cutoffTime = Date.now() - days * 24 * 60 * 60 * 1000;
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.createdAt >= cutoffTime) {
        results.push(result);
      }
    }

    // Sort by creation date (newest first)
    results.sort((a, b) => b.createdAt - a.createdAt);

    return results.slice(0, limit);
  }

  /**
   * Search by tag
   */
  searchByTag(tag: string, limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.tags.includes(tag)) {
        results.push(result);
      }
    }

    // Sort by engagement and quality
    results.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return results.slice(0, limit);
  }

  /**
   * Search by quality
   */
  searchByQuality(minQuality: number, limit: number = 20): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      if (result.quality >= minQuality) {
        results.push(result);
      }
    }

    // Sort by quality (highest first)
    results.sort((a, b) => b.quality - a.quality);

    return results.slice(0, limit);
  }

  /**
   * Advanced search with multiple criteria
   */
  advancedSearch(
    criteria: {
      types?: string[];
      categories?: string[];
      tags?: string[];
      minEngagement?: number;
      minQuality?: number;
      dateRange?: { start: number; end: number };
      region?: string;
    },
    limit: number = 20
  ): SearchResult[] {
    const results: SearchResult[] = [];

    for (const result of this.searchIndex.values()) {
      // Check all criteria
      if (criteria.types && !criteria.types.includes(result.type)) continue;
      if (criteria.categories && !criteria.categories.includes(result.category)) continue;
      if (criteria.tags && !criteria.tags.some((t) => result.tags.includes(t))) continue;
      if (criteria.minEngagement && result.engagement < criteria.minEngagement) continue;
      if (criteria.minQuality && result.quality < criteria.minQuality) continue;
      if (criteria.dateRange) {
        if (result.createdAt < criteria.dateRange.start || result.createdAt > criteria.dateRange.end) {
          continue;
        }
      }
      if (criteria.region && !result.tags.some((t) => t.toLowerCase().includes(criteria.region!.toLowerCase()))) {
        continue;
      }

      results.push(result);
    }

    // Sort by engagement and quality
    results.sort((a, b) => {
      const scoreA = a.engagement * 0.6 + a.quality * 0.4;
      const scoreB = b.engagement * 0.6 + b.quality * 0.4;
      return scoreB - scoreA;
    });

    return results.slice(0, limit);
  }

  /**
   * Get search suggestions
   */
  getSearchSuggestions(prefix: string, limit: number = 10): string[] {
    const suggestions = new Set<string>();
    const prefixLower = prefix.toLowerCase();

    for (const result of this.searchIndex.values()) {
      // Title suggestions
      if (result.title.toLowerCase().startsWith(prefixLower)) {
        suggestions.add(result.title);
      }

      // Tag suggestions
      for (const tag of result.tags) {
        if (tag.toLowerCase().startsWith(prefixLower)) {
          suggestions.add(tag);
        }
      }

      // Category suggestions
      if (result.category.toLowerCase().startsWith(prefixLower)) {
        suggestions.add(result.category);
      }

      if (suggestions.size >= limit) break;
    }

    return Array.from(suggestions).slice(0, limit);
  }

  /**
   * Get search statistics
   */
  getSearchStats(): {
    totalResults: number;
    byType: Record<string, number>;
    byCategory: Record<string, number>;
    averageEngagement: number;
    averageQuality: number;
  } {
    const stats = {
      totalResults: this.searchIndex.size,
      byType: {} as Record<string, number>,
      byCategory: {} as Record<string, number>,
      averageEngagement: 0,
      averageQuality: 0,
    };

    let totalEngagement = 0;
    let totalQuality = 0;

    for (const result of this.searchIndex.values()) {
      stats.byType[result.type] = (stats.byType[result.type] || 0) + 1;
      stats.byCategory[result.category] = (stats.byCategory[result.category] || 0) + 1;
      totalEngagement += result.engagement;
      totalQuality += result.quality;
    }

    if (stats.totalResults > 0) {
      stats.averageEngagement = Math.round(totalEngagement / stats.totalResults);
      stats.averageQuality = Math.round(totalQuality / stats.totalResults);
    }

    return stats;
  }

  /**
   * Clear index
   */
  clearIndex(): void {
    this.searchIndex.clear();
  }

  /**
   * Export index
   */
  exportIndex(): Map<string, SearchResult> {
    return new Map(this.searchIndex);
  }
}

// Export factory function
export function createArtsCultureSearchAPIService(): ArtsCultureSearchAPIService {
  return new ArtsCultureSearchAPIService();
}
