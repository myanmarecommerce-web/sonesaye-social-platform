/**
 * Search Analytics Service
 * 
 * Tracks search metrics and provides observability
 * Part of Phase 4C Observability Layer Implementation
 */

import { searchPersistenceService } from './search-persistence.service';

// ============================================================================
// TYPES
// ============================================================================

export interface SearchMetric {
  query: string;
  contentType?: string;
  resultCount: number;
  executionTimeMs: number;
  userId?: string;
  timestamp: Date;
  cacheHit: boolean;
  indexHit: boolean;
  resultClicked: boolean;
  clickPosition?: number;
}

export interface SearchAnalytics {
  totalSearches: number;
  uniqueUsers: number;
  averageResultCount: number;
  averageExecutionTimeMs: number;
  cacheHitRate: number;
  indexHitRate: number;
  topQueries: Array<{ query: string; count: number }>;
  contentTypeDistribution: Record<string, number>;
  timeDistribution: Record<string, number>; // By hour
}

export interface PerformanceMetrics {
  p50: number; // 50th percentile
  p95: number; // 95th percentile
  p99: number; // 99th percentile
  min: number;
  max: number;
  avg: number;
}

// ============================================================================
// SEARCH ANALYTICS SERVICE
// ============================================================================

export class SearchAnalyticsService {
  private metrics: SearchMetric[] = [];
  private readonly MAX_METRICS = 10000; // Keep last 10k metrics in memory
  private flushInterval: NodeJS.Timeout | null = null;
  private lastFlushTime = Date.now();

  constructor() {
    this.startAutoFlush();
  }

  /**
   * Record a search metric
   */
  recordMetric(metric: SearchMetric): void {
    this.metrics.push(metric);

    // Keep only recent metrics in memory
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS);
    }
  }

  /**
   * Record search with all details
   */
  recordSearch(
    query: string,
    resultCount: number,
    executionTimeMs: number,
    options?: {
      contentType?: string;
      userId?: string;
      cacheHit?: boolean;
      indexHit?: boolean;
      resultClicked?: boolean;
      clickPosition?: number;
    },
  ): void {
    const metric: SearchMetric = {
      query,
      contentType: options?.contentType,
      resultCount,
      executionTimeMs,
      userId: options?.userId,
      timestamp: new Date(),
      cacheHit: options?.cacheHit ?? false,
      indexHit: options?.indexHit ?? true,
      resultClicked: options?.resultClicked ?? false,
      clickPosition: options?.clickPosition,
    };

    this.recordMetric(metric);
  }

  /**
   * Get analytics for a time period
   */
  getAnalytics(timeWindowMs: number = 24 * 60 * 60 * 1000): SearchAnalytics {
    const now = Date.now();
    const cutoff = now - timeWindowMs;

    const recentMetrics = this.metrics.filter((m) => m.timestamp.getTime() >= cutoff);

    if (recentMetrics.length === 0) {
      return {
        totalSearches: 0,
        uniqueUsers: 0,
        averageResultCount: 0,
        averageExecutionTimeMs: 0,
        cacheHitRate: 0,
        indexHitRate: 0,
        topQueries: [],
        contentTypeDistribution: {},
        timeDistribution: {},
      };
    }

    // Calculate unique users
    const uniqueUsers = new Set(recentMetrics.map((m) => m.userId).filter((id) => id)).size;

    // Calculate averages
    const totalResultCount = recentMetrics.reduce((sum, m) => sum + m.resultCount, 0);
    const totalExecutionTime = recentMetrics.reduce((sum, m) => sum + m.executionTimeMs, 0);

    // Calculate cache/index hit rates
    const cacheHits = recentMetrics.filter((m) => m.cacheHit).length;
    const indexHits = recentMetrics.filter((m) => m.indexHit).length;

    // Top queries
    const queryMap = new Map<string, number>();
    for (const metric of recentMetrics) {
      queryMap.set(metric.query, (queryMap.get(metric.query) ?? 0) + 1);
    }
    const topQueries = Array.from(queryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([query, count]) => ({ query, count }));

    // Content type distribution
    const contentTypeMap = new Map<string, number>();
    for (const metric of recentMetrics) {
      const type = metric.contentType ?? 'all';
      contentTypeMap.set(type, (contentTypeMap.get(type) ?? 0) + 1);
    }
    const contentTypeDistribution = Object.fromEntries(contentTypeMap);

    // Time distribution (by hour)
    const timeMap = new Map<string, number>();
    for (const metric of recentMetrics) {
      const hour = new Date(metric.timestamp).getHours().toString().padStart(2, '0');
      timeMap.set(hour, (timeMap.get(hour) ?? 0) + 1);
    }
    const timeDistribution = Object.fromEntries(timeMap);

    return {
      totalSearches: recentMetrics.length,
      uniqueUsers,
      averageResultCount: totalResultCount / recentMetrics.length,
      averageExecutionTimeMs: totalExecutionTime / recentMetrics.length,
      cacheHitRate: cacheHits / recentMetrics.length,
      indexHitRate: indexHits / recentMetrics.length,
      topQueries,
      contentTypeDistribution,
      timeDistribution,
    };
  }

  /**
   * Get performance metrics for execution time
   */
  getPerformanceMetrics(timeWindowMs: number = 24 * 60 * 60 * 1000): PerformanceMetrics {
    const now = Date.now();
    const cutoff = now - timeWindowMs;

    const executionTimes = this.metrics
      .filter((m) => m.timestamp.getTime() >= cutoff)
      .map((m) => m.executionTimeMs)
      .sort((a, b) => a - b);

    if (executionTimes.length === 0) {
      return { p50: 0, p95: 0, p99: 0, min: 0, max: 0, avg: 0 };
    }

    const getPercentile = (arr: number[], p: number) => {
      const index = Math.ceil((p / 100) * arr.length) - 1;
      return arr[Math.max(0, index)];
    };

    const sum = executionTimes.reduce((a, b) => a + b, 0);

    return {
      p50: getPercentile(executionTimes, 50),
      p95: getPercentile(executionTimes, 95),
      p99: getPercentile(executionTimes, 99),
      min: executionTimes[0],
      max: executionTimes[executionTimes.length - 1],
      avg: sum / executionTimes.length,
    };
  }

  /**
   * Get slow queries (above threshold)
   */
  getSlowQueries(thresholdMs: number = 1000, limit: number = 10): SearchMetric[] {
    return this.metrics
      .filter((m) => m.executionTimeMs > thresholdMs)
      .sort((a, b) => b.executionTimeMs - a.executionTimeMs)
      .slice(0, limit);
  }

  /**
   * Get most clicked queries
   */
  getMostClickedQueries(limit: number = 10): Array<{ query: string; clickCount: number; clickRate: number }> {
    const queryStats = new Map<
      string,
      { totalSearches: number; clickCount: number }
    >();

    for (const metric of this.metrics) {
      const stats = queryStats.get(metric.query) ?? { totalSearches: 0, clickCount: 0 };
      stats.totalSearches++;
      if (metric.resultClicked) {
        stats.clickCount++;
      }
      queryStats.set(metric.query, stats);
    }

    return Array.from(queryStats.entries())
      .map(([query, stats]) => ({
        query,
        clickCount: stats.clickCount,
        clickRate: stats.totalSearches > 0 ? stats.clickCount / stats.totalSearches : 0,
      }))
      .sort((a, b) => b.clickCount - a.clickCount)
      .slice(0, limit);
  }

  /**
   * Flush metrics to persistent storage
   */
  async flushMetrics(): Promise<void> {
    if (this.metrics.length === 0) return;

    try {
      const analytics = this.getAnalytics();

      // Store analytics snapshot
      const record = {
        id: `analytics-${Date.now()}`,
        date: new Date(),
        totalSearches: analytics.totalSearches,
        uniqueUsers: analytics.uniqueUsers,
        averageResultCount: analytics.averageResultCount,
        averageResponseTimeMs: analytics.averageExecutionTimeMs,
        postSearches: analytics.contentTypeDistribution['post'] ?? 0,
        marketplaceSearches: analytics.contentTypeDistribution['marketplace'] ?? 0,
        pageSearches: analytics.contentTypeDistribution['page'] ?? 0,
        groupSearches: analytics.contentTypeDistribution['group'] ?? 0,
        videoSearches: analytics.contentTypeDistribution['video'] ?? 0,
        newsSearches: analytics.contentTypeDistribution['news'] ?? 0,
        artsSearches: analytics.contentTypeDistribution['arts'] ?? 0,
        cacheHitRate: analytics.cacheHitRate,
        indexHitRate: analytics.indexHitRate,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Try to persist (best-effort)
      await searchPersistenceService.insertSearchHistory(record as any);
      this.lastFlushTime = Date.now();

      console.log(`[SearchAnalytics] Flushed ${this.metrics.length} metrics to persistence`);
    } catch (error) {
      console.warn('[SearchAnalytics] Error flushing metrics:', error);
    }
  }

  /**
   * Start automatic flush interval
   */
  private startAutoFlush(): void {
    const flushIntervalMs = 60000; // 1 minute

    this.flushInterval = setInterval(async () => {
      await this.flushMetrics();
    }, flushIntervalMs);

    console.log('[SearchAnalytics] Auto-flush started (interval: 1 minute)');
  }

  /**
   * Stop automatic flush
   */
  stopAutoFlush(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
      console.log('[SearchAnalytics] Auto-flush stopped');
    }
  }

  /**
   * Get current metrics count
   */
  getMetricsCount(): number {
    return this.metrics.length;
  }

  /**
   * Clear all metrics
   */
  clearMetrics(): void {
    this.metrics = [];
    console.log('[SearchAnalytics] Metrics cleared');
  }

  /**
   * Get metrics summary
   */
  getSummary(): Record<string, any> {
    const analytics = this.getAnalytics();
    const performance = this.getPerformanceMetrics();

    return {
      metrics: {
        totalSearches: analytics.totalSearches,
        uniqueUsers: analytics.uniqueUsers,
        averageResultCount: analytics.averageResultCount.toFixed(2),
        averageExecutionTimeMs: analytics.averageExecutionTimeMs.toFixed(2),
        cacheHitRate: (analytics.cacheHitRate * 100).toFixed(2) + '%',
        indexHitRate: (analytics.indexHitRate * 100).toFixed(2) + '%',
      },
      performance,
      topQueries: analytics.topQueries.slice(0, 5),
      contentTypeDistribution: analytics.contentTypeDistribution,
      lastFlushTime: new Date(this.lastFlushTime).toISOString(),
      metricsInMemory: this.metrics.length,
    };
  }
}

// Export singleton instance
export const searchAnalyticsService = new SearchAnalyticsService();
