/**
 * Recommendation Optimization Service
 * Improves recommendations using historical performance and user behavior
 */

export interface RecommendationMetrics {
  contentId: string;
  clickCount: number;
  likeCount: number;
  saveCount: number;
  skipCount: number;
  conversionCount: number;
  totalImpressions: number;
  ctr: number;
  conversionRate: number;
  engagementRate: number;
  lastUpdated: number;
}

export interface OptimizationResult {
  recommendations: Array<{
    contentId: string;
    originalScore: number;
    optimizedScore: number;
    improvementRatio: number;
  }>;
  totalImprovement: number;
  precision: number;
  recall: number;
  ndcg: number;
}

export interface PrecisionMetrics {
  precision: number;
  recall: number;
  f1Score: number;
  mrr: number;
  ndcg: number;
}

export class RecommendationOptimizationService {
  private metricsStore: Map<string, RecommendationMetrics> = new Map();
  private optimizationHistory: OptimizationResult[] = [];
  private maxHistorySize = 1000;

  /**
   * Optimize recommendations using historical performance
   */
  optimizeRecommendations(
    recommendations: Array<{ contentId: string; score: number }>,
    userBehavior: {
      clicks?: string[];
      likes?: string[];
      saves?: string[];
      skips?: string[];
      conversions?: string[];
    }
  ): OptimizationResult {
    const optimized = recommendations.map((rec) => {
      const metrics = this.metricsStore.get(rec.contentId) || this.initializeMetrics(rec.contentId);

      // Calculate performance score
      const performanceScore = this.calculatePerformanceScore(metrics);

      // Adjust recommendation score based on performance
      const optimizedScore = rec.score * 0.6 + performanceScore * 0.4;

      return {
        contentId: rec.contentId,
        originalScore: rec.score,
        optimizedScore,
        improvementRatio: optimizedScore / rec.score,
      };
    });

    // Sort by optimized score
    optimized.sort((a, b) => b.optimizedScore - a.optimizedScore);

    // Calculate metrics
    const totalImprovement = optimized.reduce((sum, r) => sum + (r.improvementRatio - 1), 0) / optimized.length;
    const precision = this.calculatePrecision(optimized, userBehavior);
    const recall = this.calculateRecall(optimized, userBehavior);
    const ndcg = this.calculateNDCG(optimized, userBehavior);

    const result: OptimizationResult = {
      recommendations: optimized,
      totalImprovement,
      precision,
      recall,
      ndcg,
    };

    this.optimizationHistory.push(result);
    if (this.optimizationHistory.length > this.maxHistorySize) {
      this.optimizationHistory.shift();
    }

    return result;
  }

  /**
   * Evaluate recommendations quality
   */
  evaluateRecommendations(
    recommendations: Array<{ contentId: string; score: number }>,
    userBehavior: {
      clicks?: string[];
      likes?: string[];
      saves?: string[];
      conversions?: string[];
    }
  ): PrecisionMetrics {
    const precision = this.calculatePrecision(recommendations, userBehavior);
    const recall = this.calculateRecall(recommendations, userBehavior);
    const f1Score = 2 * (precision * recall) / (precision + recall || 1);
    const mrr = this.calculateMRR(recommendations, userBehavior);
    const ndcg = this.calculateNDCG(recommendations, userBehavior);

    return {
      precision,
      recall,
      f1Score,
      mrr,
      ndcg,
    };
  }

  /**
   * Improve precision by filtering low-confidence recommendations
   */
  improvePrecision(
    recommendations: Array<{ contentId: string; score: number }>,
    minConfidence: number = 0.5
  ): Array<{ contentId: string; score: number }> {
    return recommendations.filter((rec) => {
      const metrics = this.metricsStore.get(rec.contentId);
      if (!metrics || metrics.totalImpressions === 0) return false;

      const confidence = metrics.ctr > 0 ? metrics.ctr : 0;
      return confidence >= minConfidence;
    });
  }

  /**
   * Record user engagement with recommendation
   */
  recordEngagement(
    contentId: string,
    engagement: "click" | "like" | "save" | "skip" | "conversion"
  ): void {
    let metrics = this.metricsStore.get(contentId);
    if (!metrics) {
      metrics = this.initializeMetrics(contentId);
    }

    metrics.totalImpressions += 1;

    switch (engagement) {
      case "click":
        metrics.clickCount += 1;
        break;
      case "like":
        metrics.likeCount += 1;
        break;
      case "save":
        metrics.saveCount += 1;
        break;
      case "skip":
        metrics.skipCount += 1;
        break;
      case "conversion":
        metrics.conversionCount += 1;
        break;
    }

    // Update derived metrics
    metrics.ctr = metrics.clickCount / metrics.totalImpressions;
    metrics.conversionRate = metrics.conversionCount / metrics.totalImpressions;
    metrics.engagementRate = (metrics.clickCount + metrics.likeCount + metrics.saveCount) / metrics.totalImpressions;
    metrics.lastUpdated = Date.now();

    this.metricsStore.set(contentId, metrics);
  }

  /**
   * Get metrics for content
   */
  getMetrics(contentId: string): RecommendationMetrics | undefined {
    return this.metricsStore.get(contentId);
  }

  /**
   * Get all metrics
   */
  getAllMetrics(): Record<string, RecommendationMetrics> {
    const metrics: Record<string, RecommendationMetrics> = {};
    for (const [contentId, metric] of this.metricsStore) {
      metrics[contentId] = metric;
    }
    return metrics;
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(limit: number = 100): OptimizationResult[] {
    return this.optimizationHistory.slice(-limit);
  }

  /**
   * Clear history
   */
  clearHistory(): void {
    this.optimizationHistory = [];
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metricsStore.clear();
  }

  // Private helper methods

  private initializeMetrics(contentId: string): RecommendationMetrics {
    return {
      contentId,
      clickCount: 0,
      likeCount: 0,
      saveCount: 0,
      skipCount: 0,
      conversionCount: 0,
      totalImpressions: 0,
      ctr: 0,
      conversionRate: 0,
      engagementRate: 0,
      lastUpdated: Date.now(),
    };
  }

  private calculatePerformanceScore(metrics: RecommendationMetrics): number {
    if (metrics.totalImpressions === 0) return 0.5; // Default score for new items

    const ctrScore = Math.min(metrics.ctr * 10, 1);
    const conversionScore = Math.min(metrics.conversionRate * 100, 1);
    const engagementScore = Math.min(metrics.engagementRate * 5, 1);

    return (ctrScore * 0.4 + conversionScore * 0.4 + engagementScore * 0.2);
  }

  private calculatePrecision(
    recommendations: Array<{ contentId: string; score?: number }>,
    userBehavior: { clicks?: string[]; likes?: string[]; saves?: string[]; conversions?: string[] }
  ): number {
    const relevantSet = new Set([
      ...(userBehavior.clicks || []),
      ...(userBehavior.likes || []),
      ...(userBehavior.saves || []),
      ...(userBehavior.conversions || []),
    ]);

    const topK = Math.min(10, recommendations.length);
    const topRecommendations = recommendations.slice(0, topK);

    const relevant = topRecommendations.filter((r) => relevantSet.has(r.contentId)).length;
    return topK > 0 ? relevant / topK : 0;
  }

  private calculateRecall(
    recommendations: Array<{ contentId: string }>,
    userBehavior: { clicks?: string[]; likes?: string[]; saves?: string[]; conversions?: string[] }
  ): number {
    const relevantSet = new Set([
      ...(userBehavior.clicks || []),
      ...(userBehavior.likes || []),
      ...(userBehavior.saves || []),
      ...(userBehavior.conversions || []),
    ]);

    if (relevantSet.size === 0) return 0;

    const recommendedSet = new Set(recommendations.map((r) => r.contentId));
    const intersection = [...relevantSet].filter((item) => recommendedSet.has(item)).length;

    return intersection / relevantSet.size;
  }

  private calculateMRR(
    recommendations: Array<{ contentId: string }>,
    userBehavior: { clicks?: string[]; likes?: string[]; saves?: string[]; conversions?: string[] }
  ): number {
    const relevantSet = new Set([
      ...(userBehavior.clicks || []),
      ...(userBehavior.likes || []),
      ...(userBehavior.saves || []),
      ...(userBehavior.conversions || []),
    ]);

    for (let i = 0; i < recommendations.length; i++) {
      if (relevantSet.has(recommendations[i].contentId)) {
        return 1 / (i + 1);
      }
    }

    return 0;
  }

  private calculateNDCG(
    recommendations: Array<{ contentId: string }>,
    userBehavior: { clicks?: string[]; likes?: string[]; saves?: string[]; conversions?: string[] }
  ): number {
    const relevantSet = new Set([
      ...(userBehavior.clicks || []),
      ...(userBehavior.likes || []),
      ...(userBehavior.saves || []),
      ...(userBehavior.conversions || []),
    ]);

    // Calculate DCG
    let dcg = 0;
    for (let i = 0; i < recommendations.length; i++) {
      if (relevantSet.has(recommendations[i].contentId)) {
        dcg += 1 / Math.log2(i + 2);
      }
    }

    // Calculate IDCG (ideal DCG)
    let idcg = 0;
    const maxRelevant = Math.min(relevantSet.size, recommendations.length);
    for (let i = 0; i < maxRelevant; i++) {
      idcg += 1 / Math.log2(i + 2);
    }

    return idcg > 0 ? dcg / idcg : 0;
  }
}

// Export singleton instance
export const recommendationOptimizationService = new RecommendationOptimizationService();
