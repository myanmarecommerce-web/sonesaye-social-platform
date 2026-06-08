/**
 * Recommendation Engine Service
 *
 * Generates recommendations based on search results:
 * - Related posts
 * - Related products
 * - Related pages
 * - Related groups
 * - Related videos
 */

import { SearchResult, ContentDomain } from "./search-result-aggregator.service";

export interface Recommendation {
  id: string;
  domain: ContentDomain;
  title: string;
  description?: string;
  reason: string; // Why this is recommended
  relevanceScore: number; // 0-1
  confidence: number; // 0-1
}

export interface RecommendationSet {
  query: string;
  recommendations: Recommendation[];
  byDomain: Record<ContentDomain, Recommendation[]>;
  totalCount: number;
}

/**
 * Recommendation Engine Service
 */
export class RecommendationEngine {
  /**
   * Generate recommendations from search results
   */
  generateRecommendations(
    results: SearchResult[],
    query: string,
    options?: {
      maxRecommendations?: number;
      maxPerDomain?: number;
      includeEngagement?: boolean;
    }
  ): RecommendationSet {
    const opts = {
      maxRecommendations: 10,
      maxPerDomain: 3,
      includeEngagement: true,
      ...options,
    };

    const recommendations: Recommendation[] = [];
    const byDomain: Record<ContentDomain, Recommendation[]> = {
      posts: [],
      marketplace: [],
      pages: [],
      groups: [],
      videos: [],
      news: [],
    };

    // Group results by domain
    const resultsByDomain: Record<ContentDomain, SearchResult[]> = {
      posts: [],
      marketplace: [],
      pages: [],
      groups: [],
      videos: [],
      news: [],
    };

    results.forEach((result) => {
      resultsByDomain[result.domain].push(result);
    });

    // Generate recommendations for each domain
    Object.entries(resultsByDomain).forEach(([domain, domainResults]) => {
      const domainRecommendations = this.generateDomainRecommendations(
        domainResults as SearchResult[],
        query,
        domain as ContentDomain,
        opts.maxPerDomain
      );

      byDomain[domain as ContentDomain] = domainRecommendations;
      recommendations.push(...domainRecommendations);
    });

    // Sort by relevance score and limit
    recommendations.sort((a, b) => b.relevanceScore - a.relevanceScore);
    const topRecommendations = recommendations.slice(0, opts.maxRecommendations);

    return {
      query,
      recommendations: topRecommendations,
      byDomain,
      totalCount: topRecommendations.length,
    };
  }

  /**
   * Generate domain-specific recommendations
   */
  private generateDomainRecommendations(
    results: SearchResult[],
    query: string,
    domain: ContentDomain,
    maxRecommendations: number
  ): Recommendation[] {
    if (results.length === 0) return [];

    const recommendations: Recommendation[] = [];

    switch (domain) {
      case "marketplace":
        return this.generateMarketplaceRecommendations(results, query, maxRecommendations);
      case "posts":
        return this.generatePostsRecommendations(results, query, maxRecommendations);
      case "videos":
        return this.generateVideosRecommendations(results, query, maxRecommendations);
      case "groups":
        return this.generateGroupsRecommendations(results, query, maxRecommendations);
      case "pages":
        return this.generatePagesRecommendations(results, query, maxRecommendations);
      case "news":
        return this.generateNewsRecommendations(results, query, maxRecommendations);
      default:
        return [];
    }
  }

  /**
   * Generate marketplace recommendations
   */
  private generateMarketplaceRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    return results.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "marketplace",
      title: result.title,
      description: result.description,
      reason: this.generateMarketplaceReason(result, query),
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate posts recommendations
   */
  private generatePostsRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    // Sort by engagement
    const sorted = [...results].sort((a, b) => {
      const engagementA = (a.metadata.likes || 0) + (a.metadata.comments || 0);
      const engagementB = (b.metadata.likes || 0) + (b.metadata.comments || 0);
      return engagementB - engagementA;
    });

    return sorted.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "posts",
      title: result.title,
      description: result.description,
      reason: this.generatePostsReason(result, query),
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate videos recommendations
   */
  private generateVideosRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    // Sort by views
    const sorted = [...results].sort((a, b) => {
      const viewsA = a.metadata.views || 0;
      const viewsB = b.metadata.views || 0;
      return viewsB - viewsA;
    });

    return sorted.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "videos",
      title: result.title,
      description: result.description,
      reason: this.generateVideosReason(result, query),
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate groups recommendations
   */
  private generateGroupsRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    return results.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "groups",
      title: result.title,
      description: result.description,
      reason: `Join this group to discuss "${query}" with like-minded people.`,
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate pages recommendations
   */
  private generatePagesRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    return results.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "pages",
      title: result.title,
      description: result.description,
      reason: `Follow this page for more information about "${query}".`,
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate news recommendations
   */
  private generateNewsRecommendations(
    results: SearchResult[],
    query: string,
    maxRecommendations: number
  ): Recommendation[] {
    // Sort by recency
    const sorted = [...results].sort((a, b) => b.metadata.createdAt - a.metadata.createdAt);

    return sorted.slice(0, maxRecommendations).map((result) => ({
      id: result.id,
      domain: "news",
      title: result.title,
      description: result.description,
      reason: `Latest news about "${query}"`,
      relevanceScore: this.calculateRelevanceScore(result, query),
      confidence: this.calculateConfidence(result),
    }));
  }

  /**
   * Generate marketplace-specific reason
   */
  private generateMarketplaceReason(result: SearchResult, query: string): string {
    if (result.metadata.price) {
      return `Popular product with ${result.metadata.rating ? `${result.metadata.rating}/5 rating` : "great reviews"}`;
    }
    return `Check out this marketplace item related to "${query}"`;
  }

  /**
   * Generate posts-specific reason
   */
  private generatePostsReason(result: SearchResult, query: string): string {
    const engagement = (result.metadata.likes || 0) + (result.metadata.comments || 0);
    if (engagement > 100) {
      return `Trending post with ${engagement} interactions`;
    }
    return `Popular post about "${query}"`;
  }

  /**
   * Generate videos-specific reason
   */
  private generateVideosReason(result: SearchResult, query: string): string {
    const views = result.metadata.views || 0;
    if (views > 1000) {
      return `Popular video with ${views} views`;
    }
    return `Watch this video about "${query}"`;
  }

  /**
   * Calculate relevance score (0-1)
   */
  private calculateRelevanceScore(result: SearchResult, query: string): number {
    const queryTerms = query.toLowerCase().split(/\s+/);
    const text = `${result.title} ${result.description || ""}`.toLowerCase();

    let matches = 0;
    queryTerms.forEach((term) => {
      if (text.includes(term)) {
        matches++;
      }
    });

    return Math.min(1, matches / Math.max(1, queryTerms.length));
  }

  /**
   * Calculate confidence score (0-1)
   */
  private calculateConfidence(result: SearchResult): number {
    let confidence = 0.5; // Base confidence

    // Boost for engagement
    const engagement = (result.metadata.likes || 0) + (result.metadata.comments || 0);
    if (engagement > 50) confidence += 0.2;
    if (engagement > 500) confidence += 0.2;

    // Boost for views
    const views = result.metadata.views || 0;
    if (views > 1000) confidence += 0.1;

    // Boost for rating
    if (result.metadata.rating && result.metadata.rating >= 4) {
      confidence += 0.1;
    }

    return Math.min(1, confidence);
  }

  /**
   * Get recommendations by domain
   */
  getRecommendationsByDomain(
    recommendationSet: RecommendationSet,
    domain: ContentDomain
  ): Recommendation[] {
    return recommendationSet.byDomain[domain];
  }

  /**
   * Get top recommendations
   */
  getTopRecommendations(
    recommendationSet: RecommendationSet,
    limit: number
  ): Recommendation[] {
    return recommendationSet.recommendations.slice(0, limit);
  }

  /**
   * Get recommendations above confidence threshold
   */
  getHighConfidenceRecommendations(
    recommendationSet: RecommendationSet,
    threshold: number
  ): Recommendation[] {
    return recommendationSet.recommendations.filter((r) => r.confidence >= threshold);
  }

  /**
   * Get diversified recommendations (mix of domains)
   */
  getDiversifiedRecommendations(
    recommendationSet: RecommendationSet,
    limit: number
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const domains: ContentDomain[] = [
      "posts",
      "marketplace",
      "pages",
      "groups",
      "videos",
      "news",
    ];

    let added = 0;
    for (const domain of domains) {
      if (added >= limit) break;

      const domainRecs = recommendationSet.byDomain[domain];
      if (domainRecs.length > 0) {
        recommendations.push(domainRecs[0]);
        added++;
      }
    }

    // Fill remaining with top recommendations
    while (added < limit && added < recommendationSet.recommendations.length) {
      const rec = recommendationSet.recommendations[added];
      if (!recommendations.find((r) => r.id === rec.id)) {
        recommendations.push(rec);
      }
      added++;
    }

    return recommendations;
  }
}

// Export singleton instance
export const recommendationEngine = new RecommendationEngine();
