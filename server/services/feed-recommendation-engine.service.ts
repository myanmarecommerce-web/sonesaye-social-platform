/**
 * Feed Recommendation Engine
 *
 * Personalizes feed ranking based on user interests and engagement.
 */

export interface FeedItem {
  id: string;
  authorId: string;
  content: string;
  category: string;
  engagement: number;
  createdAt: number;
  baseRank: number;
}

export interface PersonalizedFeedItem extends FeedItem {
  personalizedRank: number;
  personalizedScore: number;
  factors: {
    relevance: number;
    engagement: number;
    recency: number;
    personalization: number;
  };
}

/**
 * Feed Recommendation Engine
 */
export class FeedRecommendationEngine {
  private weights = {
    relevance: 0.35,
    engagement: 0.25,
    recency: 0.2,
    personalization: 0.2,
  };

  /**
   * Personalize feed
   */
  personalizeFeed(
    items: FeedItem[],
    userInterests: Record<string, number>,
    userEngagementHistory: Record<string, number>
  ): PersonalizedFeedItem[] {
    const personalizedItems = items.map((item) => {
      const relevanceScore = this.calculateRelevance(item, userInterests);
      const engagementScore = this.calculateEngagementScore(item);
      const recencyScore = this.calculateRecencyScore(item.createdAt);
      const personalizationScore = this.calculatePersonalizationScore(item, userEngagementHistory);

      const personalizedScore =
        relevanceScore * this.weights.relevance +
        engagementScore * this.weights.engagement +
        recencyScore * this.weights.recency +
        personalizationScore * this.weights.personalization;

      return {
        ...item,
        personalizedRank: Math.round(personalizedScore),
        personalizedScore: Math.round(personalizedScore * 100) / 100,
        factors: {
          relevance: Math.round(relevanceScore),
          engagement: Math.round(engagementScore),
          recency: Math.round(recencyScore),
          personalization: Math.round(personalizationScore),
        },
      };
    });

    // Sort by personalized score
    personalizedItems.sort((a, b) => b.personalizedScore - a.personalizedScore);

    return personalizedItems;
  }

  /**
   * Calculate relevance score
   */
  private calculateRelevance(item: FeedItem, userInterests: Record<string, number>): number {
    const interestScore = (userInterests[item.category] || 0) * 100;
    const baseRelevance = item.baseRank;
    return (interestScore + baseRelevance) / 2;
  }

  /**
   * Calculate engagement score
   */
  private calculateEngagementScore(item: FeedItem): number {
    // Normalize engagement to 0-100
    return Math.min(item.engagement * 10, 100);
  }

  /**
   * Calculate recency score
   */
  private calculateRecencyScore(createdAt: number): number {
    const ageInHours = (Date.now() - createdAt) / (60 * 60 * 1000);

    if (ageInHours <= 1) return 100;
    if (ageInHours <= 24) return Math.round(100 - (ageInHours - 1) * (30 / 23));
    if (ageInHours <= 168) return Math.round(70 - (ageInHours - 24) * (40 / 144));
    return Math.max(10, Math.round(30 - ageInHours * 0.1));
  }

  /**
   * Calculate personalization score
   */
  private calculatePersonalizationScore(item: FeedItem, engagementHistory: Record<string, number>): number {
    const categoryEngagement = engagementHistory[item.category] || 0;
    return categoryEngagement * 100;
  }

  /**
   * Apply diversity filter
   */
  applyDiversityFilter(items: PersonalizedFeedItem[], maxItemsPerCategory: number = 3): PersonalizedFeedItem[] {
    const categoryCount: Record<string, number> = {};
    const filtered: PersonalizedFeedItem[] = [];

    for (const item of items) {
      const count = categoryCount[item.category] || 0;
      if (count < maxItemsPerCategory) {
        filtered.push(item);
        categoryCount[item.category] = count + 1;
      }
    }

    return filtered;
  }

  /**
   * Apply author diversity filter
   */
  applyAuthorDiversityFilter(items: PersonalizedFeedItem[], maxItemsPerAuthor: number = 2): PersonalizedFeedItem[] {
    const authorCount: Record<string, number> = {};
    const filtered: PersonalizedFeedItem[] = [];

    for (const item of items) {
      const count = authorCount[item.authorId] || 0;
      if (count < maxItemsPerAuthor) {
        filtered.push(item);
        authorCount[item.authorId] = count + 1;
      }
    }

    return filtered;
  }

  /**
   * Get feed statistics
   */
  getFeedStats(items: PersonalizedFeedItem[]): {
    avgScore: number;
    topCategory: string;
    topAuthor: string;
    scoreDistribution: Record<string, number>;
  } {
    const avgScore = items.length > 0 ? Math.round((items.reduce((sum, item) => sum + item.personalizedScore, 0) / items.length) * 100) / 100 : 0;

    const categoryScores: Record<string, number[]> = {};
    const authorScores: Record<string, number[]> = {};

    for (const item of items) {
      if (!categoryScores[item.category]) categoryScores[item.category] = [];
      categoryScores[item.category].push(item.personalizedScore);

      if (!authorScores[item.authorId]) authorScores[item.authorId] = [];
      authorScores[item.authorId].push(item.personalizedScore);
    }

    const topCategory = Object.entries(categoryScores).sort((a, b) => {
      const avgA = a[1].reduce((sum, s) => sum + s, 0) / a[1].length;
      const avgB = b[1].reduce((sum, s) => sum + s, 0) / b[1].length;
      return avgB - avgA;
    })[0]?.[0] || "unknown";

    const topAuthor = Object.entries(authorScores).sort((a, b) => {
      const avgA = a[1].reduce((sum, s) => sum + s, 0) / a[1].length;
      const avgB = b[1].reduce((sum, s) => sum + s, 0) / b[1].length;
      return avgB - avgA;
    })[0]?.[0] || "unknown";

    const scoreDistribution: Record<string, number> = {
      "0-20": 0,
      "20-40": 0,
      "40-60": 0,
      "60-80": 0,
      "80-100": 0,
    };

    for (const item of items) {
      if (item.personalizedScore < 20) scoreDistribution["0-20"]++;
      else if (item.personalizedScore < 40) scoreDistribution["20-40"]++;
      else if (item.personalizedScore < 60) scoreDistribution["40-60"]++;
      else if (item.personalizedScore < 80) scoreDistribution["60-80"]++;
      else scoreDistribution["80-100"]++;
    }

    return {
      avgScore,
      topCategory,
      topAuthor,
      scoreDistribution,
    };
  }
}

// Export factory function
export function createFeedRecommendationEngine(): FeedRecommendationEngine {
  return new FeedRecommendationEngine();
}
