/**
 * Search Result Aggregator Service
 *
 * Combines search results from multiple content domains into a unified structure.
 * Handles:
 * - Result deduplication
 * - Unified result formatting
 * - Domain-specific metadata preservation
 * - Permission-based filtering
 */

export type ContentDomain = "posts" | "marketplace" | "pages" | "groups" | "videos" | "news";

export interface SearchResult {
  id: string;
  domain: ContentDomain;
  title: string;
  description?: string;
  content?: string;
  author?: {
    id: string;
    name: string;
    avatar?: string;
  };
  metadata: {
    createdAt: number;
    updatedAt?: number;
    views?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    price?: number;
    rating?: number;
    category?: string;
    tags?: string[];
  };
  url?: string;
  imageUrl?: string;
  videoUrl?: string;
  permissions: {
    canView: boolean;
    canLike?: boolean;
    canComment?: boolean;
    canShare?: boolean;
  };
}

export interface AggregatedResults {
  query: string;
  domain?: ContentDomain;
  results: SearchResult[];
  totalCount: number;
  byDomain: Record<ContentDomain, number>;
  deduplicated: boolean;
  deduplicationCount: number;
  filteredByPermission: boolean;
  filteredCount: number;
}

/**
 * Search Result Aggregator Service
 */
export class SearchResultAggregatorService {
  /**
   * Aggregate results from multiple domains
   */
  aggregateResults(
    query: string,
    domainResults: Partial<Record<ContentDomain, SearchResult[]>>,
    options?: {
      deduplicate?: boolean;
      filterByPermission?: boolean;
      maxResults?: number;
    }
  ): AggregatedResults {
    const opts = {
      deduplicate: true,
      filterByPermission: true,
      maxResults: 100,
      ...options,
    };

    let allResults: SearchResult[] = [];
    const resultsByDomain: Record<ContentDomain, number> = {
      posts: 0,
      marketplace: 0,
      pages: 0,
      groups: 0,
      videos: 0,
      news: 0,
    };

    // Collect results from all domains
    Object.entries(domainResults).forEach(([domain, results]) => {
      if (results && Array.isArray(results)) {
        allResults = allResults.concat(results);
        resultsByDomain[domain as ContentDomain] = results.length;
      }
    });

    const originalCount = allResults.length;
    let deduplicationCount = 0;

    // Deduplicate results
    if (opts.deduplicate) {
      const seen = new Set<string>();
      const deduplicated: SearchResult[] = [];

      allResults.forEach((result) => {
        const key = `${result.domain}:${result.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          deduplicated.push(result);
        }
      });

      deduplicationCount = originalCount - deduplicated.length;
      allResults = deduplicated;
    }

    let filteredCount = 0;

    // Filter by permission
    if (opts.filterByPermission) {
      const filtered = allResults.filter((result) => result.permissions.canView);
      filteredCount = allResults.length - filtered.length;
      allResults = filtered;
    }

    // Limit results
    const results = allResults.slice(0, opts.maxResults);

    return {
      query,
      results,
      totalCount: results.length,
      byDomain: resultsByDomain,
      deduplicated: opts.deduplicate,
      deduplicationCount,
      filteredByPermission: opts.filterByPermission,
      filteredCount,
    };
  }

  /**
   * Aggregate results from a single domain
   */
  aggregateSingleDomain(
    query: string,
    domain: ContentDomain,
    results: SearchResult[],
    options?: {
      filterByPermission?: boolean;
      maxResults?: number;
    }
  ): AggregatedResults {
    return this.aggregateResults(query, { [domain]: results }, options);
  }

  /**
   * Merge multiple aggregated results
   */
  mergeAggregatedResults(
    query: string,
    aggregatedResults: AggregatedResults[],
    options?: {
      maxResults?: number;
    }
  ): AggregatedResults {
    const opts = {
      maxResults: 100,
      ...options,
    };

    const allResults: SearchResult[] = [];
    const byDomain: Record<ContentDomain, number> = {
      posts: 0,
      marketplace: 0,
      pages: 0,
      groups: 0,
      videos: 0,
      news: 0,
    };

    let totalDeduplicationCount = 0;
    let totalFilteredCount = 0;

    aggregatedResults.forEach((agg) => {
      allResults.push(...agg.results);
      Object.entries(agg.byDomain).forEach(([domain, count]) => {
        byDomain[domain as ContentDomain] += count;
      });
      totalDeduplicationCount += agg.deduplicationCount;
      totalFilteredCount += agg.filteredCount;
    });

    // Deduplicate merged results
    const seen = new Set<string>();
    const deduplicated: SearchResult[] = [];

    allResults.forEach((result) => {
      const key = `${result.domain}:${result.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(result);
      }
    });

    const results = deduplicated.slice(0, opts.maxResults);

    return {
      query,
      results,
      totalCount: results.length,
      byDomain,
      deduplicated: true,
      deduplicationCount: totalDeduplicationCount + (allResults.length - deduplicated.length),
      filteredByPermission: true,
      filteredCount: totalFilteredCount,
    };
  }

  /**
   * Get domain-specific results
   */
  getResultsByDomain(
    aggregated: AggregatedResults,
    domain: ContentDomain
  ): SearchResult[] {
    return aggregated.results.filter((r) => r.domain === domain);
  }

  /**
   * Get results by content type (for marketplace)
   */
  getResultsByCategory(
    aggregated: AggregatedResults,
    category: string
  ): SearchResult[] {
    return aggregated.results.filter((r) => r.metadata.category === category);
  }

  /**
   * Get results with minimum engagement
   */
  getResultsByEngagement(
    aggregated: AggregatedResults,
    minLikes?: number,
    minComments?: number,
    minViews?: number
  ): SearchResult[] {
    return aggregated.results.filter((r) => {
      if (minLikes !== undefined && (r.metadata.likes || 0) < minLikes) return false;
      if (minComments !== undefined && (r.metadata.comments || 0) < minComments) return false;
      if (minViews !== undefined && (r.metadata.views || 0) < minViews) return false;
      return true;
    });
  }

  /**
   * Get results by recency
   */
  getRecentResults(
    aggregated: AggregatedResults,
    hoursAgo: number
  ): SearchResult[] {
    const cutoffTime = Date.now() - hoursAgo * 60 * 60 * 1000;
    return aggregated.results.filter((r) => r.metadata.createdAt >= cutoffTime);
  }

  /**
   * Get results with specific tags
   */
  getResultsByTags(
    aggregated: AggregatedResults,
    tags: string[]
  ): SearchResult[] {
    return aggregated.results.filter((r) => {
      const resultTags = r.metadata.tags || [];
      return tags.some((tag) => resultTags.includes(tag));
    });
  }

  /**
   * Group results by domain
   */
  groupByDomain(aggregated: AggregatedResults): Record<ContentDomain, SearchResult[]> {
    const grouped: Record<ContentDomain, SearchResult[]> = {
      posts: [],
      marketplace: [],
      pages: [],
      groups: [],
      videos: [],
      news: [],
    };

    aggregated.results.forEach((result) => {
      grouped[result.domain].push(result);
    });

    return grouped;
  }

  /**
   * Group results by author
   */
  groupByAuthor(aggregated: AggregatedResults): Record<string, SearchResult[]> {
    const grouped: Record<string, SearchResult[]> = {};

    aggregated.results.forEach((result) => {
      const authorId = result.author?.id || "unknown";
      if (!grouped[authorId]) {
        grouped[authorId] = [];
      }
      grouped[authorId].push(result);
    });

    return grouped;
  }

  /**
   * Get aggregation statistics
   */
  getStatistics(aggregated: AggregatedResults) {
    return {
      totalResults: aggregated.totalCount,
      byDomain: aggregated.byDomain,
      deduplicated: aggregated.deduplicated,
      deduplicationCount: aggregated.deduplicationCount,
      filteredByPermission: aggregated.filteredByPermission,
      filteredCount: aggregated.filteredCount,
      averageEngagement: this.calculateAverageEngagement(aggregated.results),
      recentResultsCount: this.countRecentResults(aggregated.results, 24),
    };
  }

  /**
   * Calculate average engagement
   */
  private calculateAverageEngagement(results: SearchResult[]): {
    avgLikes: number;
    avgComments: number;
    avgViews: number;
  } {
    if (results.length === 0) {
      return { avgLikes: 0, avgComments: 0, avgViews: 0 };
    }

    const totals = results.reduce(
      (acc, r) => ({
        likes: acc.likes + (r.metadata.likes || 0),
        comments: acc.comments + (r.metadata.comments || 0),
        views: acc.views + (r.metadata.views || 0),
      }),
      { likes: 0, comments: 0, views: 0 }
    );

    return {
      avgLikes: Math.round(totals.likes / results.length),
      avgComments: Math.round(totals.comments / results.length),
      avgViews: Math.round(totals.views / results.length),
    };
  }

  /**
   * Count recent results
   */
  private countRecentResults(results: SearchResult[], hoursAgo: number): number {
    const cutoffTime = Date.now() - hoursAgo * 60 * 60 * 1000;
    return results.filter((r) => r.metadata.createdAt >= cutoffTime).length;
  }
}

// Export singleton instance
export const searchResultAggregatorService = new SearchResultAggregatorService();
