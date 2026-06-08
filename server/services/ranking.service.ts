/**
 * Ranking Service
 *
 * Ranks search results based on multiple factors:
 * - Text relevance (TF-IDF based)
 * - Recency (newer is better)
 * - Popularity (engagement metrics)
 * - User permissions
 * - Content quality
 */

import { SearchResult } from "./search-result-aggregator.service";

export interface RankingFactors {
  relevance: number; // 0-1
  recency: number; // 0-1
  popularity: number; // 0-1
  quality: number; // 0-1
  permission: number; // 0-1
}

export interface RankedResult extends SearchResult {
  rankingFactors: RankingFactors;
  score: number; // 0-100
}

export interface RankingConfig {
  relevanceWeight: number; // default: 0.3
  recencyWeight: number; // default: 0.2
  popularityWeight: number; // default: 0.3
  qualityWeight: number; // default: 0.1
  permissionWeight: number; // default: 0.1
}

/**
 * Ranking Service
 */
export class RankingService {
  private config: RankingConfig = {
    relevanceWeight: 0.3,
    recencyWeight: 0.2,
    popularityWeight: 0.3,
    qualityWeight: 0.1,
    permissionWeight: 0.1,
  };

  /**
   * Set ranking configuration
   */
  setConfig(config: Partial<RankingConfig>) {
    this.config = { ...this.config, ...config };
  }

  /**
   * Rank results
   */
  rankResults(
    results: SearchResult[],
    query: string,
    options?: {
      config?: Partial<RankingConfig>;
      maxAge?: number; // hours
    }
  ): RankedResult[] {
    if (options?.config) {
      this.setConfig(options.config);
    }

    const ranked = results.map((result) => {
      const factors = this.calculateRankingFactors(result, query, options?.maxAge);
      const score = this.calculateScore(factors);

      return {
        ...result,
        rankingFactors: factors,
        score,
      };
    });

    // Sort by score descending
    return ranked.sort((a, b) => b.score - a.score);
  }

  /**
   * Calculate ranking factors for a result
   */
  private calculateRankingFactors(
    result: SearchResult,
    query: string,
    maxAge?: number
  ): RankingFactors {
    return {
      relevance: this.calculateRelevance(result, query),
      recency: this.calculateRecency(result, maxAge),
      popularity: this.calculatePopularity(result),
      quality: this.calculateQuality(result),
      permission: this.calculatePermission(result),
    };
  }

  /**
   * Calculate relevance score (0-1)
   * Based on query term matching in title and description
   */
  private calculateRelevance(result: SearchResult, query: string): number {
    const queryTerms = query.toLowerCase().split(/\s+/);
    const text = `${result.title} ${result.description || ""} ${result.content || ""}`.toLowerCase();

    let matches = 0;
    let maxMatches = queryTerms.length;

    queryTerms.forEach((term) => {
      if (text.includes(term)) {
        matches++;
      }
    });

    // Title matches count more
    const titleText = result.title.toLowerCase();
    let titleBonus = 0;
    queryTerms.forEach((term) => {
      if (titleText.includes(term)) {
        titleBonus += 0.1;
      }
    });

    const baseScore = maxMatches > 0 ? matches / maxMatches : 0;
    return Math.min(1, baseScore + titleBonus);
  }

  /**
   * Calculate recency score (0-1)
   * Newer content scores higher
   */
  private calculateRecency(result: SearchResult, maxAge?: number): number {
    const now = Date.now();
    const ageMs = now - result.metadata.createdAt;
    const ageHours = ageMs / (60 * 60 * 1000);

    // Default: content older than 30 days scores 0
    const maxAgeHours = maxAge || 30 * 24;

    if (ageHours >= maxAgeHours) {
      return 0;
    }

    // Linear decay: newer = 1, older = 0
    return 1 - ageHours / maxAgeHours;
  }

  /**
   * Calculate popularity score (0-1)
   * Based on engagement metrics
   */
  private calculatePopularity(result: SearchResult): number {
    const likes = result.metadata.likes || 0;
    const comments = result.metadata.comments || 0;
    const shares = result.metadata.shares || 0;
    const views = result.metadata.views || 0;

    // Engagement ratio: (likes + comments*2 + shares*3) / views
    const engagement = views > 0 ? (likes + comments * 2 + shares * 3) / views : 0;

    // Cap at 1.0 (normalize)
    return Math.min(1, engagement * 10);
  }

  /**
   * Calculate quality score (0-1)
   * Based on rating, domain type, and content completeness
   */
  private calculateQuality(result: SearchResult): number {
    let score = 0.5; // Base score

    // Rating boost
    if (result.metadata.rating) {
      score += (result.metadata.rating / 5) * 0.3;
    }

    // Content completeness
    if (result.description && result.description.length > 100) {
      score += 0.1;
    }
    if (result.imageUrl) {
      score += 0.1;
    }

    // Domain-specific quality
    if (result.domain === "marketplace" && result.metadata.price) {
      score += 0.1;
    }

    return Math.min(1, score);
  }

  /**
   * Calculate permission score (0-1)
   * Based on available actions
   */
  private calculatePermission(result: SearchResult): number {
    let score = result.permissions.canView ? 0.5 : 0;

    if (result.permissions.canLike) score += 0.15;
    if (result.permissions.canComment) score += 0.15;
    if (result.permissions.canShare) score += 0.2;

    return Math.min(1, score);
  }

  /**
   * Calculate final score (0-100)
   */
  private calculateScore(factors: RankingFactors): number {
    const score =
      factors.relevance * this.config.relevanceWeight +
      factors.recency * this.config.recencyWeight +
      factors.popularity * this.config.popularityWeight +
      factors.quality * this.config.qualityWeight +
      factors.permission * this.config.permissionWeight;

    return Math.round(score * 100);
  }

  /**
   * Re-rank results with custom weights
   */
  reRank(
    results: RankedResult[],
    weights: Partial<RankingConfig>
  ): RankedResult[] {
    const oldConfig = this.config;
    this.setConfig(weights);

    const reranked = results.map((result) => ({
      ...result,
      score: this.calculateScore(result.rankingFactors),
    }));

    this.config = oldConfig;
    return reranked.sort((a, b) => b.score - a.score);
  }

  /**
   * Get top results by score
   */
  getTopResults(results: RankedResult[], limit: number): RankedResult[] {
    return results.slice(0, limit);
  }

  /**
   * Get results above score threshold
   */
  getResultsAboveThreshold(
    results: RankedResult[],
    threshold: number
  ): RankedResult[] {
    return results.filter((r) => r.score >= threshold);
  }

  /**
   * Get score distribution
   */
  getScoreDistribution(results: RankedResult[]): {
    min: number;
    max: number;
    avg: number;
    median: number;
    distribution: Record<string, number>;
  } {
    if (results.length === 0) {
      return {
        min: 0,
        max: 0,
        avg: 0,
        median: 0,
        distribution: {},
      };
    }

    const scores = results.map((r) => r.score).sort((a, b) => a - b);
    const min = scores[0];
    const max = scores[scores.length - 1];
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const median = scores[Math.floor(scores.length / 2)];

    // Distribution by 10-point buckets
    const distribution: Record<string, number> = {};
    scores.forEach((score) => {
      const bucket = `${Math.floor(score / 10) * 10}-${Math.floor(score / 10) * 10 + 10}`;
      distribution[bucket] = (distribution[bucket] || 0) + 1;
    });

    return { min, max, avg, median, distribution };
  }

  /**
   * Compare two ranking configurations
   */
  compareConfigs(
    results: SearchResult[],
    query: string,
    config1: RankingConfig,
    config2: RankingConfig
  ): {
    config1Results: RankedResult[];
    config2Results: RankedResult[];
    differences: Array<{ resultId: string; rank1: number; rank2: number; diff: number }>;
  } {
    const ranked1 = this.rankResults(results, query, { config: config1 });
    const ranked2 = this.rankResults(results, query, { config: config2 });

    const differences = ranked1
      .map((r1, idx1) => {
        const idx2 = ranked2.findIndex((r2) => r2.id === r1.id);
        return {
          resultId: r1.id,
          rank1: idx1,
          rank2: idx2,
          diff: idx2 - idx1,
        };
      })
      .filter((d) => d.diff !== 0)
      .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

    return {
      config1Results: ranked1,
      config2Results: ranked2,
      differences,
    };
  }
}

// Export singleton instance
export const rankingService = new RankingService();
