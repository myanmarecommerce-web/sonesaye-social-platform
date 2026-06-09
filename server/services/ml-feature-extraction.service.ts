import { z } from "zod";

/**
 * ML Feature Extraction Service
 * Extracts ranking features from user behavior, engagement, search history, etc.
 */

// Feature types
export interface UserFeatures {
  userId: string;
  engagementScore: number;
  activityLevel: number;
  interestDiversity: number;
  followingCount: number;
  followerCount: number;
  averageEngagementRate: number;
  purchaseFrequency: number;
  lastActivityTime: number;
}

export interface ContentFeatures {
  contentId: string;
  type: "post" | "reel" | "product" | "page" | "group" | "creator";
  engagementScore: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  saveCount: number;
  viewCount: number;
  createdAt: number;
  updatedAt: number;
  authorEngagementScore: number;
  categoryRelevance: number;
}

export interface InteractionFeatures {
  userId: string;
  contentId: string;
  interactionType: "view" | "like" | "comment" | "share" | "save" | "purchase" | "follow";
  timestamp: number;
  duration?: number;
  context?: Record<string, any>;
}

export interface FeatureVector {
  userId: string;
  contentId: string;
  features: Record<string, number>;
  timestamp: number;
  normalized: boolean;
}

export interface FeatureStats {
  featureName: string;
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  count: number;
}

// Feature extraction implementation
export class MLFeatureExtractionService {
  private featureStats: Map<string, FeatureStats> = new Map();
  private extractionHistory: FeatureVector[] = [];
  private maxHistorySize = 10000;

  /**
   * Extract features from user behavior
   */
  extractUserFeatures(userData: any): UserFeatures {
    return {
      userId: userData.id,
      engagementScore: this.calculateEngagementScore(userData),
      activityLevel: this.calculateActivityLevel(userData),
      interestDiversity: this.calculateInterestDiversity(userData),
      followingCount: userData.followingCount || 0,
      followerCount: userData.followerCount || 0,
      averageEngagementRate: this.calculateAverageEngagementRate(userData),
      purchaseFrequency: this.calculatePurchaseFrequency(userData),
      lastActivityTime: userData.lastActivityTime || Date.now(),
    };
  }

  /**
   * Extract features from content
   */
  extractContentFeatures(contentData: any): ContentFeatures {
    return {
      contentId: contentData.id,
      type: contentData.type || "post",
      engagementScore: this.calculateContentEngagementScore(contentData),
      likeCount: contentData.likeCount || 0,
      commentCount: contentData.commentCount || 0,
      shareCount: contentData.shareCount || 0,
      saveCount: contentData.saveCount || 0,
      viewCount: contentData.viewCount || 0,
      createdAt: contentData.createdAt || Date.now(),
      updatedAt: contentData.updatedAt || Date.now(),
      authorEngagementScore: contentData.authorEngagementScore || 0.5,
      categoryRelevance: contentData.categoryRelevance || 0.5,
    };
  }

  /**
   * Extract features from interaction
   */
  extractInteractionFeatures(interaction: any): InteractionFeatures {
    return {
      userId: interaction.userId,
      contentId: interaction.contentId,
      interactionType: interaction.type || "view",
      timestamp: interaction.timestamp || Date.now(),
      duration: interaction.duration,
      context: interaction.context,
    };
  }

  /**
   * Build feature vector for ranking
   */
  buildFeatureVector(
    userId: string,
    contentId: string,
    userFeatures: UserFeatures,
    contentFeatures: ContentFeatures,
    interactions: InteractionFeatures[]
  ): FeatureVector {
    const features: Record<string, number> = {
      // User features (normalized 0-1)
      user_engagement: Math.min(userFeatures.engagementScore / 100, 1),
      user_activity: Math.min(userFeatures.activityLevel / 100, 1),
      user_interest_diversity: userFeatures.interestDiversity,
      user_social_score: Math.min((userFeatures.followingCount + userFeatures.followerCount) / 1000, 1),
      user_purchase_frequency: Math.min(userFeatures.purchaseFrequency / 100, 1),

      // Content features (normalized 0-1)
      content_engagement: Math.min(contentFeatures.engagementScore / 1000, 1),
      content_likes: Math.min(contentFeatures.likeCount / 1000, 1),
      content_comments: Math.min(contentFeatures.commentCount / 500, 1),
      content_shares: Math.min(contentFeatures.shareCount / 200, 1),
      content_saves: Math.min(contentFeatures.saveCount / 500, 1),
      content_views: Math.min(contentFeatures.viewCount / 10000, 1),
      content_recency: this.calculateRecency(contentFeatures.createdAt),
      content_author_score: contentFeatures.authorEngagementScore,
      content_category_relevance: contentFeatures.categoryRelevance,

      // Interaction features
      interaction_count: Math.min(interactions.length / 10, 1),
      interaction_recency: interactions.length > 0 ? this.calculateRecency(interactions[0].timestamp) : 0,
      interaction_diversity: this.calculateInteractionDiversity(interactions),

      // Composite features
      content_quality_score: this.calculateContentQualityScore(contentFeatures),
      user_content_affinity: this.calculateUserContentAffinity(userFeatures, contentFeatures),
    };

    const vector: FeatureVector = {
      userId,
      contentId,
      features,
      timestamp: Date.now(),
      normalized: false,
    };

    this.extractionHistory.push(vector);
    if (this.extractionHistory.length > this.maxHistorySize) {
      this.extractionHistory.shift();
    }

    return vector;
  }

  /**
   * Normalize features using z-score normalization
   */
  normalizeFeatures(vector: FeatureVector): FeatureVector {
    const normalized: Record<string, number> = {};

    for (const [featureName, value] of Object.entries(vector.features)) {
      const stats = this.featureStats.get(featureName);
      if (stats && stats.stdDev > 0) {
        normalized[featureName] = (value - stats.mean) / stats.stdDev;
      } else {
        normalized[featureName] = value;
      }
    }

    return {
      ...vector,
      features: normalized,
      normalized: true,
    };
  }

  /**
   * Score features for ranking
   */
  scoreFeatures(vector: FeatureVector, weights?: Record<string, number>): number {
    const defaultWeights: Record<string, number> = {
      user_engagement: 0.15,
      user_activity: 0.1,
      user_interest_diversity: 0.05,
      user_social_score: 0.05,
      user_purchase_frequency: 0.05,
      content_engagement: 0.2,
      content_likes: 0.08,
      content_comments: 0.08,
      content_shares: 0.05,
      content_saves: 0.05,
      content_views: 0.05,
      content_recency: 0.1,
      content_author_score: 0.08,
      content_category_relevance: 0.1,
      interaction_count: 0.05,
      interaction_recency: 0.08,
      interaction_diversity: 0.05,
      content_quality_score: 0.12,
      user_content_affinity: 0.15,
    };

    const w = weights || defaultWeights;
    let score = 0;
    let totalWeight = 0;

    for (const [featureName, value] of Object.entries(vector.features)) {
      const weight = w[featureName] || 0;
      score += value * weight;
      totalWeight += weight;
    }

    return totalWeight > 0 ? score / totalWeight : 0;
  }

  /**
   * Update feature statistics
   */
  updateFeatureStats(): void {
    const featureNames = new Set<string>();

    for (const vector of this.extractionHistory) {
      for (const featureName of Object.keys(vector.features)) {
        featureNames.add(featureName);
      }
    }

    for (const featureName of featureNames) {
      const values = this.extractionHistory
        .map((v) => v.features[featureName])
        .filter((v) => v !== undefined);

      if (values.length > 0) {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);

        this.featureStats.set(featureName, {
          featureName,
          mean,
          stdDev,
          min: Math.min(...values),
          max: Math.max(...values),
          count: values.length,
        });
      }
    }
  }

  /**
   * Get feature statistics
   */
  getFeatureStats(): Record<string, FeatureStats> {
    const stats: Record<string, FeatureStats> = {};
    for (const [name, stat] of this.featureStats) {
      stats[name] = stat;
    }
    return stats;
  }

  /**
   * Get extraction history
   */
  getExtractionHistory(limit: number = 100): FeatureVector[] {
    return this.extractionHistory.slice(-limit);
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.extractionHistory = [];
    this.featureStats.clear();
  }

  // Private helper methods

  private calculateEngagementScore(userData: any): number {
    const likes = userData.totalLikes || 0;
    const comments = userData.totalComments || 0;
    const shares = userData.totalShares || 0;
    const followers = userData.followerCount || 0;

    return (likes * 1 + comments * 2 + shares * 3 + followers * 0.5) / 10;
  }

  private calculateActivityLevel(userData: any): number {
    const postCount = userData.postCount || 0;
    const reelCount = userData.reelCount || 0;
    const commentCount = userData.commentCount || 0;
    const lastActivityDays = (Date.now() - (userData.lastActivityTime || Date.now())) / (1000 * 60 * 60 * 24);

    const activityScore = (postCount * 2 + reelCount * 3 + commentCount * 1) / 10;
    const recencyScore = Math.max(0, 1 - lastActivityDays / 30);

    return (activityScore + recencyScore) / 2;
  }

  private calculateInterestDiversity(userData: any): number {
    const interests = userData.interests || [];
    const maxInterests = 20;
    return Math.min(interests.length / maxInterests, 1);
  }

  private calculateAverageEngagementRate(userData: any): number {
    const totalPosts = userData.postCount || 1;
    const totalEngagement = (userData.totalLikes || 0) + (userData.totalComments || 0) + (userData.totalShares || 0);

    return Math.min(totalEngagement / (totalPosts * 100), 1);
  }

  private calculatePurchaseFrequency(userData: any): number {
    const purchaseCount = userData.purchaseCount || 0;
    const accountAgeDays = (Date.now() - (userData.createdAt || Date.now())) / (1000 * 60 * 60 * 24);

    if (accountAgeDays === 0) return 0;
    return Math.min(purchaseCount / accountAgeDays, 1);
  }

  private calculateContentEngagementScore(contentData: any): number {
    const likes = contentData.likeCount || 0;
    const comments = contentData.commentCount || 0;
    const shares = contentData.shareCount || 0;
    const saves = contentData.saveCount || 0;

    return likes * 1 + comments * 2 + shares * 3 + saves * 1.5;
  }

  private calculateRecency(timestamp: number): number {
    const ageMs = Date.now() - timestamp;
    const ageDays = ageMs / (1000 * 60 * 60 * 24);

    // Decay function: newer content scores higher
    return Math.max(0, 1 - ageDays / 30);
  }

  private calculateInteractionDiversity(interactions: InteractionFeatures[]): number {
    const types = new Set(interactions.map((i) => i.interactionType));
    const maxTypes = 7; // view, like, comment, share, save, purchase, follow
    return Math.min(types.size / maxTypes, 1);
  }

  private calculateContentQualityScore(contentFeatures: ContentFeatures): number {
    const engagementScore = Math.min(contentFeatures.engagementScore / 1000, 1);
    const recencyScore = this.calculateRecency(contentFeatures.createdAt);
    const authorScore = contentFeatures.authorEngagementScore;

    return (engagementScore * 0.5 + recencyScore * 0.3 + authorScore * 0.2);
  }

  private calculateUserContentAffinity(userFeatures: UserFeatures, contentFeatures: ContentFeatures): number {
    // Simple affinity: higher engagement users prefer higher quality content
    const userEngagementNorm = Math.min(userFeatures.engagementScore / 100, 1);
    const contentQuality = this.calculateContentQualityScore({
      ...contentFeatures,
      authorEngagementScore: contentFeatures.authorEngagementScore,
    });

    return (userEngagementNorm + contentQuality) / 2;
  }
}

// Export singleton instance
export const mlFeatureExtractionService = new MLFeatureExtractionService();
