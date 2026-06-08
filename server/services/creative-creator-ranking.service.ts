/**
 * Creative Creator Ranking Service
 *
 * Ranks and discovers creative creators based on:
 * - Followers
 * - Engagement
 * - Content Quality
 * - Consistency
 * - Growth Rate
 */

export interface CreatorMetrics {
  creatorId: string;
  followers: number;
  engagement: number;
  contentQuality: number;
  consistency: number;
  growthRate: number;
  totalWorks: number;
  averageEngagementPerWork: number;
  lastActiveDate: number;
}

export interface CreatorRankingScore {
  creatorId: string;
  overallScore: number;
  followersScore: number;
  engagementScore: number;
  qualityScore: number;
  consistencyScore: number;
  growthScore: number;
  rank: number;
  tier: "platinum" | "gold" | "silver" | "bronze" | "emerging";
}

export interface CreatorProfile {
  id: string;
  name: string;
  bio: string;
  creatorType: string;
  followers: number;
  following: number;
  totalWorks: number;
  verified: boolean;
  ranking: CreatorRankingScore;
}

/**
 * Creative Creator Ranking Service
 */
export class CreativeCreatorRankingService {
  private creatorMetrics: Map<string, CreatorMetrics> = new Map();
  private rankingCache: Map<string, CreatorRankingScore> = new Map();

  /**
   * Record creator metrics
   */
  recordMetrics(metrics: CreatorMetrics): void {
    this.creatorMetrics.set(metrics.creatorId, metrics);
    // Invalidate cache
    this.rankingCache.delete(metrics.creatorId);
  }

  /**
   * Calculate ranking score for creator
   */
  calculateRankingScore(creatorId: string): CreatorRankingScore | null {
    const metrics = this.creatorMetrics.get(creatorId);
    if (!metrics) return null;

    // Check cache
    const cached = this.rankingCache.get(creatorId);
    if (cached) return cached;

    // Calculate individual scores (0-100)
    const followersScore = this.calculateFollowersScore(metrics.followers);
    const engagementScore = this.calculateEngagementScore(metrics.engagement);
    const qualityScore = this.calculateQualityScore(metrics.contentQuality);
    const consistencyScore = this.calculateConsistencyScore(metrics.consistency);
    const growthScore = this.calculateGrowthScore(metrics.growthRate);

    // Calculate weighted overall score
    const overallScore =
      followersScore * 0.25 +
      engagementScore * 0.25 +
      qualityScore * 0.25 +
      consistencyScore * 0.15 +
      growthScore * 0.1;

    const score: CreatorRankingScore = {
      creatorId,
      overallScore: Math.round(overallScore),
      followersScore: Math.round(followersScore),
      engagementScore: Math.round(engagementScore),
      qualityScore: Math.round(qualityScore),
      consistencyScore: Math.round(consistencyScore),
      growthScore: Math.round(growthScore),
      rank: 0, // Will be set after sorting
      tier: this.calculateTier(overallScore),
    };

    this.rankingCache.set(creatorId, score);
    return score;
  }

  /**
   * Get top creators
   */
  getTopCreators(limit: number = 20): CreatorRankingScore[] {
    const scores: CreatorRankingScore[] = [];

    for (const creatorId of this.creatorMetrics.keys()) {
      const score = this.calculateRankingScore(creatorId);
      if (score) scores.push(score);
    }

    // Sort by overall score
    scores.sort((a, b) => b.overallScore - a.overallScore);

    // Assign ranks
    scores.forEach((score, index) => {
      score.rank = index + 1;
    });

    return scores.slice(0, limit);
  }

  /**
   * Get creators by tier
   */
  getCreatorsByTier(tier: "platinum" | "gold" | "silver" | "bronze" | "emerging"): CreatorRankingScore[] {
    const scores: CreatorRankingScore[] = [];

    for (const creatorId of this.creatorMetrics.keys()) {
      const score = this.calculateRankingScore(creatorId);
      if (score && score.tier === tier) {
        scores.push(score);
      }
    }

    return scores.sort((a, b) => b.overallScore - a.overallScore);
  }

  /**
   * Get trending creators
   */
  getTrendingCreators(limit: number = 10): CreatorRankingScore[] {
    const scores: CreatorRankingScore[] = [];

    for (const creatorId of this.creatorMetrics.keys()) {
      const score = this.calculateRankingScore(creatorId);
      if (score && score.growthScore > 70) {
        scores.push(score);
      }
    }

    // Sort by growth score
    scores.sort((a, b) => b.growthScore - a.growthScore);

    return scores.slice(0, limit);
  }

  /**
   * Get similar creators
   */
  getSimilarCreators(creatorId: string, limit: number = 5): CreatorRankingScore[] {
    const targetMetrics = this.creatorMetrics.get(creatorId);
    if (!targetMetrics) return [];

    const similarities: Array<{ creatorId: string; similarity: number }> = [];

    for (const [otherId, metrics] of this.creatorMetrics) {
      if (otherId === creatorId) continue;

      // Calculate similarity based on metrics
      const similarity = this.calculateSimilarity(targetMetrics, metrics);
      similarities.push({ creatorId: otherId, similarity });
    }

    // Sort by similarity
    similarities.sort((a, b) => b.similarity - a.similarity);

    // Get top similar creators
    return similarities.slice(0, limit).map((s) => {
      const score = this.calculateRankingScore(s.creatorId);
      return score!;
    });
  }

  /**
   * Calculate followers score
   */
  private calculateFollowersScore(followers: number): number {
    // Logarithmic scale (0-100)
    // 100 followers = 20, 1000 = 40, 10000 = 60, 100000 = 80, 1000000 = 100
    if (followers === 0) return 0;
    return Math.min(100, Math.log10(followers + 1) * 20);
  }

  /**
   * Calculate engagement score
   */
  private calculateEngagementScore(engagement: number): number {
    // Engagement as percentage (0-100)
    return Math.min(100, engagement);
  }

  /**
   * Calculate quality score
   */
  private calculateQualityScore(quality: number): number {
    // Quality rating (0-100)
    return Math.min(100, quality);
  }

  /**
   * Calculate consistency score
   */
  private calculateConsistencyScore(consistency: number): number {
    // Consistency as percentage (0-100)
    return Math.min(100, consistency);
  }

  /**
   * Calculate growth score
   */
  private calculateGrowthScore(growthRate: number): number {
    // Growth rate as percentage (0-100)
    return Math.min(100, growthRate);
  }

  /**
   * Calculate tier based on score
   */
  private calculateTier(score: number): "platinum" | "gold" | "silver" | "bronze" | "emerging" {
    if (score >= 90) return "platinum";
    if (score >= 75) return "gold";
    if (score >= 60) return "silver";
    if (score >= 45) return "bronze";
    return "emerging";
  }

  /**
   * Calculate similarity between two creators
   */
  private calculateSimilarity(metrics1: CreatorMetrics, metrics2: CreatorMetrics): number {
    // Normalize metrics for comparison
    const followersSimilarity = 1 - Math.abs(metrics1.followers - metrics2.followers) / Math.max(metrics1.followers, metrics2.followers, 1);
    const engagementSimilarity = 1 - Math.abs(metrics1.engagement - metrics2.engagement) / 100;
    const qualitySimilarity = 1 - Math.abs(metrics1.contentQuality - metrics2.contentQuality) / 100;
    const consistencySimilarity = 1 - Math.abs(metrics1.consistency - metrics2.consistency) / 100;

    // Weighted average
    return (
      followersSimilarity * 0.3 +
      engagementSimilarity * 0.3 +
      qualitySimilarity * 0.2 +
      consistencySimilarity * 0.2
    );
  }

  /**
   * Get creator statistics
   */
  getCreatorStats(): {
    totalCreators: number;
    platinumCreators: number;
    goldCreators: number;
    silverCreators: number;
    bronzeCreators: number;
    emergingCreators: number;
    averageFollowers: number;
    averageEngagement: number;
  } {
    const stats = {
      totalCreators: this.creatorMetrics.size,
      platinumCreators: 0,
      goldCreators: 0,
      silverCreators: 0,
      bronzeCreators: 0,
      emergingCreators: 0,
      averageFollowers: 0,
      averageEngagement: 0,
    };

    let totalFollowers = 0;
    let totalEngagement = 0;

    for (const metrics of this.creatorMetrics.values()) {
      const score = this.calculateRankingScore(metrics.creatorId);
      if (score) {
        switch (score.tier) {
          case "platinum":
            stats.platinumCreators++;
            break;
          case "gold":
            stats.goldCreators++;
            break;
          case "silver":
            stats.silverCreators++;
            break;
          case "bronze":
            stats.bronzeCreators++;
            break;
          case "emerging":
            stats.emergingCreators++;
            break;
        }
      }

      totalFollowers += metrics.followers;
      totalEngagement += metrics.engagement;
    }

    if (stats.totalCreators > 0) {
      stats.averageFollowers = Math.round(totalFollowers / stats.totalCreators);
      stats.averageEngagement = Math.round(totalEngagement / stats.totalCreators);
    }

    return stats;
  }

  /**
   * Clear metrics
   */
  clearMetrics(): void {
    this.creatorMetrics.clear();
    this.rankingCache.clear();
  }

  /**
   * Export metrics
   */
  exportMetrics(): Map<string, CreatorMetrics> {
    return new Map(this.creatorMetrics);
  }
}

// Export factory function
export function createCreativeCreatorRankingService(): CreativeCreatorRankingService {
  return new CreativeCreatorRankingService();
}
