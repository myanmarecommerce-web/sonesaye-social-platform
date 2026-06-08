/**
 * Index Monitoring Dashboard Service
 *
 * Provides real-time monitoring and observability for search index:
 * - Index health metrics
 * - Performance metrics
 * - Search analytics
 * - System metrics
 */

import { SearchIndexService, SearchIndexStats } from "./search-index.service";
import { IndexSyncService, SyncStats } from "./index-sync.service";

export interface IndexHealthMetrics {
  status: "healthy" | "degraded" | "unhealthy";
  indexSize: number;
  totalDocuments: number;
  lastUpdate: number;
  failedOperations: number;
  issues: string[];
}

export interface PerformanceMetrics {
  averageSearchTime: number;
  p50SearchTime: number;
  p95SearchTime: number;
  p99SearchTime: number;
  searchesPerSecond: number;
  averageIndexingTime: number;
  indexingOperationsPerSecond: number;
}

export interface SearchAnalytics {
  totalSearches: number;
  searchesByType: Record<string, number>;
  topQueries: Array<{ query: string; count: number }>;
  averageResultsPerSearch: number;
  clickThroughRate: number;
}

export interface DashboardSnapshot {
  timestamp: number;
  health: IndexHealthMetrics;
  performance: PerformanceMetrics;
  analytics: SearchAnalytics;
  indexStats: SearchIndexStats;
  syncStats: SyncStats;
}

/**
 * Index Monitoring Dashboard Service
 */
export class IndexMonitoringDashboardService {
  private indexService: SearchIndexService;
  private syncService: IndexSyncService;
  private searchMetrics: Array<{ query: string; duration: number; timestamp: number }> = [];
  private indexingMetrics: Array<{ operation: string; duration: number; timestamp: number }> = [];
  private searchAnalytics: Map<string, number> = new Map();
  private snapshots: DashboardSnapshot[] = [];

  constructor(indexService: SearchIndexService, syncService: IndexSyncService) {
    this.indexService = indexService;
    this.syncService = syncService;
  }

  /**
   * Record search metric
   */
  recordSearch(query: string, duration: number): void {
    this.searchMetrics.push({
      query,
      duration,
      timestamp: Date.now(),
    });

    // Update analytics
    const count = this.searchAnalytics.get(query) || 0;
    this.searchAnalytics.set(query, count + 1);

    // Keep last 1000 metrics
    if (this.searchMetrics.length > 1000) {
      this.searchMetrics.shift();
    }
  }

  /**
   * Record indexing metric
   */
  recordIndexing(operation: string, duration: number): void {
    this.indexingMetrics.push({
      operation,
      duration,
      timestamp: Date.now(),
    });

    // Keep last 1000 metrics
    if (this.indexingMetrics.length > 1000) {
      this.indexingMetrics.shift();
    }
  }

  /**
   * Get index health metrics
   */
  getHealthMetrics(): IndexHealthMetrics {
    const indexStats = this.indexService.getStats();
    const issues: string[] = [];

    // Check for issues
    if (indexStats.failedIndexing > 100) {
      issues.push(`High failed indexing count: ${indexStats.failedIndexing}`);
    }

    if (indexStats.indexSize > 1000000000) {
      // 1GB
      issues.push(`Large index size: ${(indexStats.indexSize / 1000000000).toFixed(2)}GB`);
    }

    if (indexStats.totalDocuments === 0) {
      issues.push("Empty index");
    }

    // Determine status
    let status: "healthy" | "degraded" | "unhealthy" = "healthy";
    if (issues.length > 0) {
      status = issues.length > 2 ? "unhealthy" : "degraded";
    }

    return {
      status,
      indexSize: indexStats.indexSize,
      totalDocuments: indexStats.totalDocuments,
      lastUpdate: indexStats.lastUpdate,
      failedOperations: indexStats.failedIndexing,
      issues,
    };
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    // Calculate search metrics
    const searchDurations = this.searchMetrics.map((m) => m.duration);
    const avgSearchTime =
      searchDurations.length > 0
        ? searchDurations.reduce((a, b) => a + b, 0) / searchDurations.length
        : 0;

    const sortedSearchDurations = [...searchDurations].sort((a, b) => a - b);
    const p50SearchTime = sortedSearchDurations[Math.floor(searchDurations.length * 0.5)] || 0;
    const p95SearchTime = sortedSearchDurations[Math.floor(searchDurations.length * 0.95)] || 0;
    const p99SearchTime = sortedSearchDurations[Math.floor(searchDurations.length * 0.99)] || 0;

    // Calculate searches per second (last minute)
    const oneMinuteAgo = Date.now() - 60 * 1000;
    const recentSearches = this.searchMetrics.filter((m) => m.timestamp > oneMinuteAgo);
    const searchesPerSecond = recentSearches.length / 60;

    // Calculate indexing metrics
    const indexingDurations = this.indexingMetrics.map((m) => m.duration);
    const avgIndexingTime =
      indexingDurations.length > 0
        ? indexingDurations.reduce((a, b) => a + b, 0) / indexingDurations.length
        : 0;

    const recentIndexing = this.indexingMetrics.filter((m) => m.timestamp > oneMinuteAgo);
    const indexingOperationsPerSecond = recentIndexing.length / 60;

    return {
      averageSearchTime: Math.round(avgSearchTime),
      p50SearchTime,
      p95SearchTime,
      p99SearchTime,
      searchesPerSecond: Math.round(searchesPerSecond * 100) / 100,
      averageIndexingTime: Math.round(avgIndexingTime),
      indexingOperationsPerSecond: Math.round(indexingOperationsPerSecond * 100) / 100,
    };
  }

  /**
   * Get search analytics
   */
  getSearchAnalytics(): SearchAnalytics {
    const topQueries = Array.from(this.searchAnalytics.entries())
      .map(([query, count]) => ({ query, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const totalSearches = Array.from(this.searchAnalytics.values()).reduce((a, b) => a + b, 0);
    const avgResultsPerSearch = this.searchMetrics.length > 0 ? totalSearches / this.searchMetrics.length : 0;

    return {
      totalSearches,
      searchesByType: {}, // Would be populated from actual search data
      topQueries,
      averageResultsPerSearch: Math.round(avgResultsPerSearch * 100) / 100,
      clickThroughRate: 0.4, // Placeholder
    };
  }

  /**
   * Get complete dashboard snapshot
   */
  getDashboardSnapshot(): DashboardSnapshot {
    const snapshot: DashboardSnapshot = {
      timestamp: Date.now(),
      health: this.getHealthMetrics(),
      performance: this.getPerformanceMetrics(),
      analytics: this.getSearchAnalytics(),
      indexStats: this.indexService.getStats(),
      syncStats: this.syncService.getStats(),
    };

    this.snapshots.push(snapshot);

    // Keep last 100 snapshots
    if (this.snapshots.length > 100) {
      this.snapshots.shift();
    }

    return snapshot;
  }

  /**
   * Get historical snapshots
   */
  getHistoricalSnapshots(limit?: number): DashboardSnapshot[] {
    return limit ? this.snapshots.slice(-limit) : this.snapshots;
  }

  /**
   * Get performance trends
   */
  getPerformanceTrends(timeWindow: number = 3600000): {
    searchTimeTrend: Array<{ timestamp: number; avgTime: number }>;
    indexingTimeTrend: Array<{ timestamp: number; avgTime: number }>;
    searchVolumetTrend: Array<{ timestamp: number; count: number }>;
  } {
    const cutoffTime = Date.now() - timeWindow;

    // Search time trend
    const searchTimeTrend: Array<{ timestamp: number; avgTime: number }> = [];
    const recentSearches = this.searchMetrics.filter((m) => m.timestamp > cutoffTime);
    const searchBuckets = new Map<number, number[]>();

    recentSearches.forEach((m) => {
      const bucket = Math.floor(m.timestamp / 60000) * 60000; // 1-minute buckets
      if (!searchBuckets.has(bucket)) {
        searchBuckets.set(bucket, []);
      }
      searchBuckets.get(bucket)!.push(m.duration);
    });

    searchBuckets.forEach((durations: number[], timestamp: number) => {
      const avgTime = durations.reduce((a, b) => a + b, 0) / durations.length;
      searchTimeTrend.push({ timestamp, avgTime: Math.round(avgTime) });
    });

    // Indexing time trend
    const indexingTimeTrend: Array<{ timestamp: number; avgTime: number }> = [];
    const recentIndexing = this.indexingMetrics.filter((m) => m.timestamp > cutoffTime);
    const indexingBuckets = new Map<number, number[]>();

    recentIndexing.forEach((m) => {
      const bucket = Math.floor(m.timestamp / 60000) * 60000;
      if (!indexingBuckets.has(bucket)) {
        indexingBuckets.set(bucket, []);
      }
      indexingBuckets.get(bucket)!.push(m.duration);
    });

    indexingBuckets.forEach((durations: number[], timestamp: number) => {
      const avgTime = durations.reduce((a, b) => a + b, 0) / durations.length;
      indexingTimeTrend.push({ timestamp, avgTime: Math.round(avgTime) });
    });

    // Search volume trend
    const searchVolumeTrend: Array<{ timestamp: number; count: number }> = [];
    const volumeBuckets = new Map<number, number>();

    recentSearches.forEach((m) => {
      const bucket = Math.floor(m.timestamp / 60000) * 60000;
      volumeBuckets.set(bucket, (volumeBuckets.get(bucket) || 0) + 1);
    });

    volumeBuckets.forEach((count: number, timestamp: number) => {
      searchVolumeTrend.push({ timestamp, count });
    });

    return {
      searchTimeTrend: searchTimeTrend.sort((a, b) => a.timestamp - b.timestamp),
      indexingTimeTrend: indexingTimeTrend.sort((a, b) => a.timestamp - b.timestamp),
      searchVolumetTrend: searchVolumeTrend.sort((a, b) => a.timestamp - b.timestamp),
    };
  }

  /**
   * Get alerts
   */
  getAlerts(): Array<{
    severity: "critical" | "high" | "medium" | "low";
    message: string;
    timestamp: number;
  }> {
    const alerts: Array<{
      severity: "critical" | "high" | "medium" | "low";
      message: string;
      timestamp: number;
    }> = [];

    const health = this.getHealthMetrics();
    const performance = this.getPerformanceMetrics();

    // Health alerts
    if (health.status === "unhealthy") {
      alerts.push({
        severity: "critical",
        message: `Index unhealthy: ${health.issues.join(", ")}`,
        timestamp: Date.now(),
      });
    } else if (health.status === "degraded") {
      alerts.push({
        severity: "high",
        message: `Index degraded: ${health.issues.join(", ")}`,
        timestamp: Date.now(),
      });
    }

    // Performance alerts
    if (performance.p99SearchTime > 3000) {
      alerts.push({
        severity: "high",
        message: `High p99 search time: ${performance.p99SearchTime}ms`,
        timestamp: Date.now(),
      });
    }

    if (performance.averageSearchTime > 1500) {
      alerts.push({
        severity: "medium",
        message: `High average search time: ${performance.averageSearchTime}ms`,
        timestamp: Date.now(),
      });
    }

    return alerts;
  }

  /**
   * Clear metrics
   */
  clearMetrics(): void {
    this.searchMetrics = [];
    this.indexingMetrics = [];
    this.searchAnalytics.clear();
    this.snapshots = [];
  }

  /**
   * Export metrics
   */
  exportMetrics(): {
    searchMetrics: Array<{ query: string; duration: number; timestamp: number }>;
    indexingMetrics: Array<{ operation: string; duration: number; timestamp: number }>;
    snapshots: DashboardSnapshot[];
  } {
    return {
      searchMetrics: this.searchMetrics,
      indexingMetrics: this.indexingMetrics,
      snapshots: this.snapshots,
    };
  }
}

// Export factory function
export function createIndexMonitoringDashboardService(
  indexService: SearchIndexService,
  syncService: IndexSyncService
): IndexMonitoringDashboardService {
  return new IndexMonitoringDashboardService(indexService, syncService);
}
