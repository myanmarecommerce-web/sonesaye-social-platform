/**
 * Personalization Engine Service
 *
 * Calculates personalization scores for ranking content
 * across feed, search, and recommendations.
 */

export interface PersonalizationFactors {
  interestScore: number; // 0-100
  engagementScore: number; // 0-100
  recencyScore: number; // 0-100
  popularityScore: number; // 0-100
  relationshipScore: number; // 0-100
}

export interface PersonalizationResult {
  contentId: string;
  baseRank: number;
  personalizedRank: number;
  factors: PersonalizationFactors;
  confidence: number;
}

/**
 * Personalization Engine Service
 */
export class PersonalizationEngine {
  private weights = {
    interest: 0.35,
    engagement: 0.25,
    recency: 0.15,
    popularity: 0.15,
    relationship: 0.1,
  };

  /**
   * Calculate personalization score
   */
  calculateScore(factors: PersonalizationFactors): number {
    const score =
      factors.interestScore * this.weights.interest +
      factors.engagementScore * this.weights.engagement +
      factors.recencyScore * this.weights.recency +
      factors.popularityScore * this.weights.popularity +
      factors.relationshipScore * this.weights.relationship;

    return Math.round(Math.min(score, 100));
  }

  /**
   * Personalize ranking
   */
  personalizeRanking(
    contentId: string,
    baseRank: number,
    factors: PersonalizationFactors
  ): PersonalizationResult {
    const personalizedRank = this.calculateScore(factors);

    // Calculate confidence based on factor consistency
    const factorValues = Object.values(factors);
    const mean = factorValues.reduce((a, b) => a + b, 0) / factorValues.length;
    const variance = factorValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / factorValues.length;
    const stdDev = Math.sqrt(variance);
    const confidence = Math.max(0, 1 - stdDev / 100);

    return {
      contentId,
      baseRank,
      personalizedRank,
      factors,
      confidence: Math.round(confidence * 100),
    };
  }

  /**
   * Rank multiple items
   */
  rankItems(
    items: Array<{ id: string; baseRank: number; factors: PersonalizationFactors }>
  ): PersonalizationResult[] {
    return items
      .map((item) => this.personalizeRanking(item.id, item.baseRank, item.factors))
      .sort((a, b) => b.personalizedRank - a.personalizedRank);
  }

  /**
   * Adjust weights
   */
  setWeights(newWeights: Partial<typeof this.weights>): void {
    const updated = { ...this.weights, ...newWeights };

    // Normalize weights to sum to 1
    const sum = Object.values(updated).reduce((a, b) => a + b, 0);
    for (const key in updated) {
      updated[key as keyof typeof this.weights] = updated[key as keyof typeof this.weights] / sum;
    }

    this.weights = updated;
  }

  /**
   * Get current weights
   */
  getWeights(): typeof this.weights {
    return { ...this.weights };
  }

  /**
   * Calculate interest score from user interests
   */
  calculateInterestScore(userInterests: Record<string, number>, contentCategories: string[]): number {
    if (contentCategories.length === 0) return 50;

    let totalScore = 0;
    for (const category of contentCategories) {
      totalScore += (userInterests[category] || 0) * 100;
    }

    return Math.round(Math.min(totalScore / contentCategories.length, 100));
  }

  /**
   * Calculate recency score
   */
  calculateRecencyScore(contentAge: number): number {
    // contentAge in milliseconds
    const daysSinceCreation = contentAge / (24 * 60 * 60 * 1000);

    // Decay: 100 at 0 days, 50 at 7 days, 25 at 30 days
    if (daysSinceCreation <= 1) return 100;
    if (daysSinceCreation <= 7) return Math.round(100 - (daysSinceCreation - 1) * (50 / 6));
    if (daysSinceCreation <= 30) return Math.round(50 - (daysSinceCreation - 7) * (25 / 23));
    return Math.max(10, Math.round(25 - daysSinceCreation * 0.5));
  }

  /**
   * Calculate popularity score
   */
  calculatePopularityScore(engagement: number, maxEngagement: number): number {
    if (maxEngagement === 0) return 50;
    return Math.round((engagement / maxEngagement) * 100);
  }

  /**
   * Calculate relationship score
   */
  calculateRelationshipScore(
    userFollowing: boolean,
    userConnected: boolean,
    userInGroup: boolean
  ): number {
    let score = 0;
    if (userFollowing) score += 40;
    if (userConnected) score += 35;
    if (userInGroup) score += 25;
    return Math.min(score, 100);
  }

  /**
   * Blend base and personalized ranking
   */
  blendRankings(baseRank: number, personalizedRank: number, blendFactor: number = 0.7): number {
    // blendFactor: 0 = pure base, 1 = pure personalized
    return Math.round(baseRank * (1 - blendFactor) + personalizedRank * blendFactor);
  }

  /**
   * Apply diversity penalty
   */
  applyDiversityPenalty(rank: number, diversityScore: number): number {
    // Reduce rank if content is similar to recently shown content
    // diversityScore: 0 = very similar, 1 = very different
    const penalty = (1 - diversityScore) * 20;
    return Math.round(Math.max(0, rank - penalty));
  }

  /**
   * Get factor importance
   */
  getFactorImportance(): Record<string, number> {
    return {
      interest: Math.round(this.weights.interest * 100),
      engagement: Math.round(this.weights.engagement * 100),
      recency: Math.round(this.weights.recency * 100),
      popularity: Math.round(this.weights.popularity * 100),
      relationship: Math.round(this.weights.relationship * 100),
    };
  }
}

// Export factory function
export function createPersonalizationEngine(): PersonalizationEngine {
  return new PersonalizationEngine();
}
