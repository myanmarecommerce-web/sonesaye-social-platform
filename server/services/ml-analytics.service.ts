/**
 * ML Analytics Service
 * Tracks and analyzes ML model performance and ranking metrics
 */

export interface RankingMetrics {
  timestamp: number;
  mrr: number; // Mean Reciprocal Rank
  ndcg: number; // Normalized Discounted Cumulative Gain
  precision: number;
  recall: number;
  f1Score: number;
  mapScore: number; // Mean Average Precision
  modelVersion: string;
}

export interface FeatureUsageMetrics {
  featureName: string;
  usageCount: number;
  averageValue: number;
  minValue: number;
  maxValue: number;
  lastUsed: number;
}

export interface ModelPerformanceReport {
  modelVersion: string;
  totalPredictions: number;
  averageMRR: number;
  averageNDCG: number;
  averagePrecision: number;
  averageRecall: number;
  averageF1: number;
  averageMAP: number;
  bestMetric: string;
  worstMetric: string;
  generatedAt: number;
}

export interface RankingDistribution {
  bucket: string;
  count: number;
  percentage: number;
}

export interface PerformanceTrend {
  timestamp: number;
  metric: string;
  value: number;
}

export class MLAnalyticsService {
  private rankingMetricsHistory: RankingMetrics[] = [];
  private featureUsageMetrics: Map<string, FeatureUsageMetrics> = new Map();
  private maxHistorySize = 10000;
  private predictionCount = 0;

  /**
   * Record ranking metrics
   */
  recordRankingMetrics(metrics: Omit<RankingMetrics, "timestamp">): RankingMetrics {
    const record: RankingMetrics = {
      ...metrics,
      timestamp: Date.now(),
    };

    this.rankingMetricsHistory.push(record);
    if (this.rankingMetricsHistory.length > this.maxHistorySize) {
      this.rankingMetricsHistory.shift();
    }

    this.predictionCount++;
    return record;
  }

  /**
   * Record feature usage
   */
  recordFeatureUsage(featureName: string, value: number): void {
    let metrics = this.featureUsageMetrics.get(featureName);

    if (!metrics) {
      metrics = {
        featureName,
        usageCount: 0,
        averageValue: 0,
        minValue: value,
        maxValue: value,
        lastUsed: Date.now(),
      };
    }

    const oldCount = metrics.usageCount;
    const newCount = oldCount + 1;
    const oldAverage = metrics.averageValue;

    metrics.usageCount = newCount;
    metrics.averageValue = (oldAverage * oldCount + value) / newCount;
    metrics.minValue = Math.min(metrics.minValue, value);
    metrics.maxValue = Math.max(metrics.maxValue, value);
    metrics.lastUsed = Date.now();

    this.featureUsageMetrics.set(featureName, metrics);
  }

  /**
   * Get feature usage metrics
   */
  getFeatureUsageMetrics(featureName: string): FeatureUsageMetrics | undefined {
    return this.featureUsageMetrics.get(featureName);
  }

  /**
   * Get all feature usage metrics
   */
  getAllFeatureUsageMetrics(): FeatureUsageMetrics[] {
    return Array.from(this.featureUsageMetrics.values());
  }

  /**
   * Get model performance report
   */
  getPerformanceReport(modelVersion: string, limit: number = 1000): ModelPerformanceReport {
    const relevantMetrics = this.rankingMetricsHistory
      .filter((m) => m.modelVersion === modelVersion)
      .slice(-limit);

    if (relevantMetrics.length === 0) {
      return {
        modelVersion,
        totalPredictions: 0,
        averageMRR: 0,
        averageNDCG: 0,
        averagePrecision: 0,
        averageRecall: 0,
        averageF1: 0,
        averageMAP: 0,
        bestMetric: "N/A",
        worstMetric: "N/A",
        generatedAt: Date.now(),
      };
    }

    const averageMRR = relevantMetrics.reduce((sum, m) => sum + m.mrr, 0) / relevantMetrics.length;
    const averageNDCG = relevantMetrics.reduce((sum, m) => sum + m.ndcg, 0) / relevantMetrics.length;
    const averagePrecision = relevantMetrics.reduce((sum, m) => sum + m.precision, 0) / relevantMetrics.length;
    const averageRecall = relevantMetrics.reduce((sum, m) => sum + m.recall, 0) / relevantMetrics.length;
    const averageF1 = relevantMetrics.reduce((sum, m) => sum + m.f1Score, 0) / relevantMetrics.length;
    const averageMAP = relevantMetrics.reduce((sum, m) => sum + m.mapScore, 0) / relevantMetrics.length;

    const metrics = {
      MRR: averageMRR,
      NDCG: averageNDCG,
      Precision: averagePrecision,
      Recall: averageRecall,
      F1: averageF1,
      MAP: averageMAP,
    };

    const bestMetric = Object.entries(metrics).reduce((best, [name, value]) =>
      value > best[1] ? [name, value] : best
    )[0];

    const worstMetric = Object.entries(metrics).reduce((worst, [name, value]) =>
      value < worst[1] ? [name, value] : worst
    )[0];

    return {
      modelVersion,
      totalPredictions: relevantMetrics.length,
      averageMRR,
      averageNDCG,
      averagePrecision,
      averageRecall,
      averageF1,
      averageMAP,
      bestMetric,
      worstMetric,
      generatedAt: Date.now(),
    };
  }

  /**
   * Get ranking distribution
   */
  getRankingDistribution(modelVersion: string, bucketSize: number = 0.1): RankingDistribution[] {
    const relevantMetrics = this.rankingMetricsHistory.filter((m) => m.modelVersion === modelVersion);

    if (relevantMetrics.length === 0) return [];

    const buckets: Record<string, number> = {};
    const bucketCount = Math.ceil(1 / bucketSize);

    for (let i = 0; i < bucketCount; i++) {
      const start = i * bucketSize;
      const end = (i + 1) * bucketSize;
      buckets[`${(start * 100).toFixed(0)}-${(end * 100).toFixed(0)}%`] = 0;
    }

    for (const metric of relevantMetrics) {
      const bucketIndex = Math.floor(metric.ndcg / bucketSize);
      const bucketKey = Object.keys(buckets)[Math.min(bucketIndex, bucketCount - 1)];
      if (bucketKey) {
        buckets[bucketKey]++;
      }
    }

    return Object.entries(buckets).map(([bucket, count]) => ({
      bucket,
      count,
      percentage: (count / relevantMetrics.length) * 100,
    }));
  }

  /**
   * Get performance trends
   */
  getPerformanceTrends(modelVersion: string, metric: string, timeWindowMs: number = 3600000): PerformanceTrend[] {
    const now = Date.now();
    const startTime = now - timeWindowMs;

    const relevantMetrics = this.rankingMetricsHistory.filter(
      (m) => m.modelVersion === modelVersion && m.timestamp >= startTime
    );

    if (relevantMetrics.length === 0) return [];

    // Group by time buckets (10 buckets)
    const bucketSize = timeWindowMs / 10;
    const trends: Record<number, number[]> = {};

    for (const m of relevantMetrics) {
      const bucketTime = Math.floor((m.timestamp - startTime) / bucketSize) * bucketSize + startTime;

      if (!trends[bucketTime]) {
        trends[bucketTime] = [];
      }

      const metricValue = (m as unknown as Record<string, number>)[metric.toLowerCase()] || 0;
      trends[bucketTime].push(metricValue);
    }

    return Object.entries(trends)
      .map(([timestamp, values]) => ({
        timestamp: parseInt(timestamp),
        metric,
        value: values.reduce((sum, v) => sum + v, 0) / values.length,
      }))
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  /**
   * Get metrics history
   */
  getMetricsHistory(modelVersion: string, limit: number = 100): RankingMetrics[] {
    return this.rankingMetricsHistory
      .filter((m) => m.modelVersion === modelVersion)
      .slice(-limit);
  }

  /**
   * Get all metrics history
   */
  getAllMetricsHistory(limit: number = 100): RankingMetrics[] {
    return this.rankingMetricsHistory.slice(-limit);
  }

  /**
   * Compare model versions
   */
  compareModelVersions(version1: string, version2: string): {
    version1: ModelPerformanceReport;
    version2: ModelPerformanceReport;
    improvement: Record<string, number>;
  } {
    const report1 = this.getPerformanceReport(version1);
    const report2 = this.getPerformanceReport(version2);

    const improvement = {
      mrr: ((report2.averageMRR - report1.averageMRR) / (report1.averageMRR || 1)) * 100,
      ndcg: ((report2.averageNDCG - report1.averageNDCG) / (report1.averageNDCG || 1)) * 100,
      precision: ((report2.averagePrecision - report1.averagePrecision) / (report1.averagePrecision || 1)) * 100,
      recall: ((report2.averageRecall - report1.averageRecall) / (report1.averageRecall || 1)) * 100,
      f1: ((report2.averageF1 - report1.averageF1) / (report1.averageF1 || 1)) * 100,
      map: ((report2.averageMAP - report1.averageMAP) / (report1.averageMAP || 1)) * 100,
    };

    return {
      version1: report1,
      version2: report2,
      improvement,
    };
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary(): {
    totalPredictions: number;
    totalMetricsRecorded: number;
    uniqueFeatures: number;
    uniqueModelVersions: number;
    averageMetrics: Record<string, number>;
  } {
    const uniqueVersions = new Set(this.rankingMetricsHistory.map((m) => m.modelVersion));

    let sumMRR = 0,
      sumNDCG = 0,
      sumPrecision = 0,
      sumRecall = 0,
      sumF1 = 0,
      sumMAP = 0;

    for (const m of this.rankingMetricsHistory) {
      sumMRR += m.mrr;
      sumNDCG += m.ndcg;
      sumPrecision += m.precision;
      sumRecall += m.recall;
      sumF1 += m.f1Score;
      sumMAP += m.mapScore;
    }

    const count = this.rankingMetricsHistory.length || 1;

    return {
      totalPredictions: this.predictionCount,
      totalMetricsRecorded: count,
      uniqueFeatures: this.featureUsageMetrics.size,
      uniqueModelVersions: uniqueVersions.size,
      averageMetrics: {
        mrr: sumMRR / count,
        ndcg: sumNDCG / count,
        precision: sumPrecision / count,
        recall: sumRecall / count,
        f1: sumF1 / count,
        map: sumMAP / count,
      },
    };
  }

  /**
   * Clear analytics
   */
  clearAnalytics(): void {
    this.rankingMetricsHistory = [];
    this.featureUsageMetrics.clear();
    this.predictionCount = 0;
  }
}

// Export singleton instance
export const mlAnalyticsService = new MLAnalyticsService();
