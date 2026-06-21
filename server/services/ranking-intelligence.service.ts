/**
 * Ranking Intelligence Service
 * 
 * Advanced ranking with engagement signals and personalization
 * Part of Phase 4C Search Intelligence Implementation
 */

import { featureFlagsService } from './search-feature-flags';

// ============================================================================
// TYPES
// ============================================================================

export interface RankingSignals {
  // Content signals
  relevanceScore: number; // 0-1: TF-IDF relevance
  recencyScore: number; // 0-1: How recent the content is
  
  // Engagement signals
  clickThroughRate: number; // 0-1: CTR from search results
  durationScore: number; // 0-1: How long users spend on content
  shareScore: number; // 0-1: Normalized shares
  likeScore: number; // 0-1: Normalized likes
  commentScore: number; // 0-1: Normalized comments
  
  // Quality signals
  authorReputationScore: number; // 0-1: Author's credibility
  contentQualityScore: number; // 0-1: Content quality metrics
  freshness: number; // 0-1: Content freshness
  
  // Personalization signals (future)
  userAffinityScore: number; // 0-1: User's interest in topic
  userHistoryScore: number; // 0-1: User's past interactions
  
  // Diversity signals
  diversityScore: number; // 0-1: Content diversity in results
  
  // Spam/quality signals
  spamScore: number; // 0-1: Likelihood of spam (lower is better)
  trustScore: number; // 0-1: Trust in source
}

export interface RankingWeights {
  // Base weights
  relevance: number;
  recency: number;
  
  // Engagement weights
  engagement: number; // Combined engagement weight
  clickThroughRate: number;
  duration: number;
  shares: number;
  likes: number;
  comments: number;
  
  // Quality weights
  quality: number; // Combined quality weight
  authorReputation: number;
  contentQuality: number;
  freshness: number;
  
  // Personalization weights
  personalization: number; // Combined personalization weight
  userAffinity: number;
  userHistory: number;
  
  // Diversity weight
  diversity: number;
  
  // Anti-spam weight
  antiSpam: number;
}

export interface RankingContext {
  userId?: string;
  query: string;
  contentType?: string;
  timeWindow?: 'hour' | 'day' | 'week' | 'month';
  includePersonalization?: boolean;
}

export interface RankedResult {
  documentId: string;
  title: string;
  score: number;
  signals: RankingSignals;
  explanation?: string; // Debug info
}

// ============================================================================
// RANKING INTELLIGENCE SERVICE
// ============================================================================

export class RankingIntelligenceService {
  private weights: RankingWeights = {
    // Base weights (40% of total)
    relevance: 0.25,
    recency: 0.15,
    
    // Engagement weights (35% of total)
    engagement: 0.35,
    clickThroughRate: 0.12,
    duration: 0.10,
    shares: 0.08,
    likes: 0.03,
    comments: 0.02,
    
    // Quality weights (20% of total)
    quality: 0.20,
    authorReputation: 0.08,
    contentQuality: 0.07,
    freshness: 0.05,
    
    // Personalization weights (0% by default, enabled per-user)
    personalization: 0.0,
    userAffinity: 0.0,
    userHistory: 0.0,
    
    // Diversity weight (5% of total)
    diversity: 0.05,
    
    // Anti-spam weight (0% by default, only penalizes)
    antiSpam: 0.0,
  };

  /**
   * Calculate final ranking score from signals
   */
  calculateScore(signals: RankingSignals, context?: RankingContext): number {
    let score = 0;
    let totalWeight = 0;

    // Base signals
    score += signals.relevanceScore * this.weights.relevance;
    score += signals.recencyScore * this.weights.recency;
    totalWeight += this.weights.relevance + this.weights.recency;

    // Engagement signals
    score += signals.clickThroughRate * this.weights.clickThroughRate;
    score += signals.durationScore * this.weights.duration;
    score += signals.shareScore * this.weights.shares;
    score += signals.likeScore * this.weights.likes;
    score += signals.commentScore * this.weights.comments;
    totalWeight += this.weights.engagement;

    // Quality signals
    score += signals.authorReputationScore * this.weights.authorReputation;
    score += signals.contentQualityScore * this.weights.contentQuality;
    score += signals.freshness * this.weights.freshness;
    totalWeight += this.weights.quality;

    // Personalization signals (if enabled)
    if (context?.includePersonalization && this.weights.personalization > 0) {
      score += signals.userAffinityScore * this.weights.userAffinity;
      score += signals.userHistoryScore * this.weights.userHistory;
      totalWeight += this.weights.personalization;
    }

    // Diversity signal
    score += signals.diversityScore * this.weights.diversity;
    totalWeight += this.weights.diversity;

    // Anti-spam penalty (multiplicative)
    const spamPenalty = 1 - signals.spamScore * 0.5; // Up to 50% penalty
    score *= spamPenalty;

    // Normalize to 0-100 scale
    if (totalWeight > 0) {
      score = (score / totalWeight) * 100;
    }

    // Clamp to 0-100
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate engagement score from engagement metrics
   */
  calculateEngagementScore(
    clicks: number,
    duration: number,
    shares: number,
    likes: number,
    comments: number,
    totalImpressions: number = 100,
  ): number {
    // CTR (0-1)
    const ctr = Math.min(1, clicks / Math.max(1, totalImpressions));

    // Duration score (0-1, assuming 5min is max)
    const durationScore = Math.min(1, duration / 300);

    // Engagement rate (0-1)
    const engagementRate = Math.min(1, (shares + likes + comments) / Math.max(1, clicks));

    // Combined engagement score
    const engagementScore = ctr * 0.4 + durationScore * 0.3 + engagementRate * 0.3;

    return engagementScore;
  }

  /**
   * Calculate freshness score based on age
   */
  calculateFreshnessScore(createdAtMs: number, now: number = Date.now()): number {
    const ageMs = now - createdAtMs;
    const ageHours = ageMs / (1000 * 60 * 60);

    // Decay function: fresh content scores higher
    // 0 hours = 1.0, 24 hours = 0.7, 7 days = 0.3, 30 days = 0.1
    if (ageHours <= 24) {
      return 1 - ageHours / 24 * 0.3; // 1.0 to 0.7
    } else if (ageHours <= 7 * 24) {
      return 0.7 - (ageHours - 24) / (7 * 24 - 24) * 0.4; // 0.7 to 0.3
    } else if (ageHours <= 30 * 24) {
      return 0.3 - (ageHours - 7 * 24) / (30 * 24 - 7 * 24) * 0.2; // 0.3 to 0.1
    } else {
      return 0.1; // Very old content
    }
  }

  /**
   * Calculate content quality score
   */
  calculateContentQualityScore(
    titleLength: number,
    contentLength: number,
    mediaCount: number,
    readabilityScore: number = 0.5,
  ): number {
    let score = 0;

    // Title quality (0-0.2)
    const titleScore = titleLength >= 10 && titleLength <= 100 ? 0.2 : Math.min(0.2, titleLength / 50);
    score += titleScore;

    // Content length (0-0.3)
    const contentScore = Math.min(0.3, contentLength / 1000);
    score += contentScore;

    // Media richness (0-0.2)
    const mediaScore = Math.min(0.2, mediaCount / 5);
    score += mediaScore;

    // Readability (0-0.3)
    score += readabilityScore * 0.3;

    return Math.min(1, score);
  }

  /**
   * Calculate author reputation score
   */
  calculateAuthorReputationScore(
    followerCount: number,
    verificationStatus: boolean,
    historicalQualityScore: number,
  ): number {
    // Follower score (0-0.4)
    const followerScore = Math.min(0.4, Math.log(followerCount + 1) / Math.log(10000));

    // Verification bonus (0-0.2)
    const verificationScore = verificationStatus ? 0.2 : 0;

    // Historical quality (0-0.4)
    const qualityScore = historicalQualityScore * 0.4;

    return Math.min(1, followerScore + verificationScore + qualityScore);
  }

  /**
   * Set ranking weights
   */
  setWeights(weights: Partial<RankingWeights>): void {
    this.weights = { ...this.weights, ...weights };
    console.log('[RankingIntelligence] Updated weights:', weights);
  }

  /**
   * Get current weights
   */
  getWeights(): RankingWeights {
    return { ...this.weights };
  }

  /**
   * Get weight explanation for debugging
   */
  getWeightExplanation(): string {
    const baseTotal = this.weights.relevance + this.weights.recency;
    const engagementTotal = this.weights.engagement;
    const qualityTotal = this.weights.quality;
    const personalizationTotal = this.weights.personalization;
    const diversityTotal = this.weights.diversity;

    return `
Ranking Weights Distribution:
- Base Signals: ${(baseTotal * 100).toFixed(1)}%
  - Relevance: ${(this.weights.relevance * 100).toFixed(1)}%
  - Recency: ${(this.weights.recency * 100).toFixed(1)}%
- Engagement Signals: ${(engagementTotal * 100).toFixed(1)}%
  - CTR: ${(this.weights.clickThroughRate * 100).toFixed(1)}%
  - Duration: ${(this.weights.duration * 100).toFixed(1)}%
  - Shares: ${(this.weights.shares * 100).toFixed(1)}%
  - Likes: ${(this.weights.likes * 100).toFixed(1)}%
  - Comments: ${(this.weights.comments * 100).toFixed(1)}%
- Quality Signals: ${(qualityTotal * 100).toFixed(1)}%
  - Author Reputation: ${(this.weights.authorReputation * 100).toFixed(1)}%
  - Content Quality: ${(this.weights.contentQuality * 100).toFixed(1)}%
  - Freshness: ${(this.weights.freshness * 100).toFixed(1)}%
- Personalization: ${(personalizationTotal * 100).toFixed(1)}%
- Diversity: ${(diversityTotal * 100).toFixed(1)}%
    `.trim();
  }

  /**
   * Create ranking signals from raw data
   */
  createSignals(data: {
    relevance?: number;
    recency?: number;
    clicks?: number;
    duration?: number;
    shares?: number;
    likes?: number;
    comments?: number;
    authorReputation?: number;
    contentQuality?: number;
    freshness?: number;
    userAffinity?: number;
    userHistory?: number;
    diversity?: number;
    spam?: number;
    trust?: number;
  }): RankingSignals {
    return {
      relevanceScore: Math.min(1, Math.max(0, data.relevance ?? 0.5)),
      recencyScore: Math.min(1, Math.max(0, data.recency ?? 0.5)),
      clickThroughRate: Math.min(1, Math.max(0, data.clicks ?? 0)),
      durationScore: Math.min(1, Math.max(0, data.duration ?? 0)),
      shareScore: Math.min(1, Math.max(0, data.shares ?? 0)),
      likeScore: Math.min(1, Math.max(0, data.likes ?? 0)),
      commentScore: Math.min(1, Math.max(0, data.comments ?? 0)),
      authorReputationScore: Math.min(1, Math.max(0, data.authorReputation ?? 0.5)),
      contentQualityScore: Math.min(1, Math.max(0, data.contentQuality ?? 0.5)),
      freshness: Math.min(1, Math.max(0, data.freshness ?? 0.5)),
      userAffinityScore: Math.min(1, Math.max(0, data.userAffinity ?? 0)),
      userHistoryScore: Math.min(1, Math.max(0, data.userHistory ?? 0)),
      diversityScore: Math.min(1, Math.max(0, data.diversity ?? 0.5)),
      spamScore: Math.min(1, Math.max(0, data.spam ?? 0)),
      trustScore: Math.min(1, Math.max(0, data.trust ?? 1)),
    };
  }

  /**
   * Boost score for specific conditions
   */
  boostScore(score: number, boosts: { exact?: boolean; recent?: boolean; verified?: boolean }): number {
    let boosted = score;

    if (boosts.exact) {
      boosted *= 1.2; // 20% boost for exact match
    }

    if (boosts.recent) {
      boosted *= 1.1; // 10% boost for recent content
    }

    if (boosts.verified) {
      boosted *= 1.15; // 15% boost for verified content
    }

    return Math.min(100, boosted);
  }

  /**
   * Penalize score for specific conditions
   */
  penalizeScore(score: number, penalties: { duplicate?: boolean; low_quality?: boolean; spam?: boolean }): number {
    let penalized = score;

    if (penalties.duplicate) {
      penalized *= 0.8; // 20% penalty for duplicates
    }

    if (penalties.low_quality) {
      penalized *= 0.7; // 30% penalty for low quality
    }

    if (penalties.spam) {
      penalized *= 0.5; // 50% penalty for spam
    }

    return Math.max(0, penalized);
  }
}

// Export singleton instance
export const rankingIntelligenceService = new RankingIntelligenceService();

// Load feature flags on startup
if (featureFlagsService.get('enableAdvancedRanking')) {
  console.log('[RankingIntelligence] Advanced ranking enabled');
  console.log(rankingIntelligenceService.getWeightExplanation());
}
