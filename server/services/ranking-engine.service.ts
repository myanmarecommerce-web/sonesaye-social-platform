import { MLFeatureExtractionService, FeatureVector } from "./ml-feature-extraction.service";

/**
 * Ranking Engine Service
 * Calculates ranking scores using ML features
 */

export interface RankingResult {
  contentId: string;
  score: number;
  rank: number;
  features: Record<string, number>;
  explanation?: string;
}

export interface RankingConfig {
  weights?: Record<string, number>;
  minScore?: number;
  maxResults?: number;
  diversityPenalty?: number;
  personalizedWeights?: boolean;
}

export interface RankingMetrics {
  totalRankings: number;
  averageScore: number;
  scoreDistribution: Record<string, number>;
  topContentIds: string[];
  bottomContentIds: string[];
  executionTime: number;
}

export class RankingEngineService {
  private featureExtraction: MLFeatureExtractionService;
  private rankingHistory: RankingResult[] = [];
  private maxHistorySize = 10000;
  private metrics: RankingMetrics = {
    totalRankings: 0,
    averageScore: 0,
    scoreDistribution: {},
    topContentIds: [],
    bottomContentIds: [],
    executionTime: 0,
  };

  constructor(featureExtraction: MLFeatureExtractionService) {
    this.featureExtraction = featureExtraction;
  }

  /**
   * Rank results using feature vectors
   */
  rankResults(
    userId: string,
    contentList: any[],
    userFeatures: any,
    config: RankingConfig = {}
  ): RankingResult[] {
    const startTime = Date.now();
    let results: RankingResult[] = [];

    for (const content of contentList) {
      const contentFeatures = this.featureExtraction.extractContentFeatures(content);
      const interactions = content.interactions || [];

      const vector = this.featureExtraction.buildFeatureVector(
        userId,
        content.id,
        userFeatures,
        contentFeatures,
        interactions
      );

      const normalizedVector = this.featureExtraction.normalizeFeatures(vector);
      const score = this.featureExtraction.scoreFeatures(normalizedVector, config.weights);

      if (score >= (config.minScore || 0)) {
        results.push({
          contentId: content.id,
          score,
          rank: 0,
          features: vector.features,
        });
      }
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    // Apply diversity penalty
    if (config.diversityPenalty && config.diversityPenalty > 0) {
      results = this.applyDiversityPenalty(results, config.diversityPenalty);
    }

    // Limit results
    if (config.maxResults) {
      results = results.slice(0, config.maxResults);
    }

    // Add ranks
    results.forEach((result, index) => {
      result.rank = index + 1;
    });

    // Update metrics
    this.updateMetrics(results, Date.now() - startTime);

    // Store in history
    for (const result of results) {
      this.rankingHistory.push(result);
      if (this.rankingHistory.length > this.maxHistorySize) {
        this.rankingHistory.shift();
      }
    }

    return results;
  }

  /**
   * Calculate ranking score for single content
   */
  calculateScore(
    userId: string,
    content: any,
    userFeatures: any,
    weights?: Record<string, number>
  ): number {
    const contentFeatures = this.featureExtraction.extractContentFeatures(content);
    const interactions = content.interactions || [];

    const vector = this.featureExtraction.buildFeatureVector(
      userId,
      content.id,
      userFeatures,
      contentFeatures,
      interactions
    );

    const normalizedVector = this.featureExtraction.normalizeFeatures(vector);
    return this.featureExtraction.scoreFeatures(normalizedVector, weights);
  }

  /**
   * Re-rank results based on new signals
   */
  rerank(
    results: RankingResult[],
    newSignals: Record<string, number>,
    signalWeights: Record<string, number> = {}
  ): RankingResult[] {
    const reranked = results.map((result) => ({
      ...result,
      score: this.recalculateScore(result.score, newSignals, signalWeights),
    }));

    // Sort by new score
    reranked.sort((a, b) => b.score - a.score);

    // Update ranks
    reranked.forEach((result, index) => {
      result.rank = index + 1;
    });

    return reranked;
  }

  /**
   * Optimize ranking using feedback
   */
  optimizeRanking(
    results: RankingResult[],
    feedback: Array<{ contentId: string; action: "click" | "like" | "save" | "skip"; weight: number }>
  ): RankingResult[] {
    const feedbackMap = new Map<string, number>();

    for (const f of feedback) {
      const weight = f.action === "click" ? 1 : f.action === "like" ? 1.5 : f.action === "save" ? 2 : -0.5;
      feedbackMap.set(f.contentId, (feedbackMap.get(f.contentId) || 0) + weight * f.weight);
    }

    const optimized = results.map((result) => ({
      ...result,
      score: result.score + (feedbackMap.get(result.contentId) || 0) * 0.1,
    }));

    // Sort by optimized score
    optimized.sort((a, b) => b.score - a.score);

    // Update ranks
    optimized.forEach((result, index) => {
      result.rank = index + 1;
    });

    return optimized;
  }

  /**
   * Get ranking metrics
   */
  getMetrics(): RankingMetrics {
    return { ...this.metrics };
  }

  /**
   * Get ranking history
   */
  getHistory(limit: number = 100): RankingResult[] {
    return this.rankingHistory.slice(-limit);
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.rankingHistory = [];
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalRankings: 0,
      averageScore: 0,
      scoreDistribution: {},
      topContentIds: [],
      bottomContentIds: [],
      executionTime: 0,
    };
  }

  // Private helper methods

  private applyDiversityPenalty(results: RankingResult[], penalty: number): RankingResult[] {
    const categoryMap = new Map<string, number>();
    const penalized = results.map((result) => {
      const categoryValue = result.features["content_category_relevance"] || 0.5;
      const category = `cat_${Math.floor(categoryValue * 10)}`;
      const categoryCount = categoryMap.get(category) || 0;

      const penaltyFactor = 1 - penalty * categoryCount;
      const newScore = result.score * penaltyFactor;

      categoryMap.set(category, categoryCount + 1);

      return {
        ...result,
        score: newScore,
      };
    });

    return penalized.sort((a, b) => b.score - a.score);
  }

  private recalculateScore(
    baseScore: number,
    newSignals: Record<string, number>,
    weights: Record<string, number>
  ): number {
    let adjustedScore = baseScore;

    for (const [signal, value] of Object.entries(newSignals)) {
      const weight = weights[signal] || 0.1;
      adjustedScore += value * weight;
    }

    return Math.max(0, Math.min(1, adjustedScore));
  }

  private updateMetrics(results: RankingResult[], executionTime: number): void {
    const previousTotal = this.metrics.totalRankings;
    this.metrics.totalRankings += results.length;
    this.metrics.executionTime = executionTime;

    if (results.length > 0) {
      const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
      this.metrics.averageScore = (this.metrics.averageScore * previousTotal + avgScore * results.length) / this.metrics.totalRankings;

      // Update score distribution
      for (const result of results) {
        const bucket = Math.floor(result.score * 10) / 10;
        const bucketKey = bucket.toFixed(1);
        this.metrics.scoreDistribution[bucketKey] = (this.metrics.scoreDistribution[bucketKey] || 0) + 1;
      }

      // Update top/bottom content
      this.metrics.topContentIds = results.slice(0, 10).map((r) => r.contentId);
      this.metrics.bottomContentIds = results.slice(-10).map((r) => r.contentId);
    }
  }
}

// Export singleton instance factory
export function createRankingEngineService(featureExtraction: MLFeatureExtractionService): RankingEngineService {
  return new RankingEngineService(featureExtraction);
}
