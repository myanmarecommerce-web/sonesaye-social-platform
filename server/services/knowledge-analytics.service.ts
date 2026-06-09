/**
 * Knowledge Analytics Service
 *
 * Tracks knowledge usage, reasoning performance, and recommendation effectiveness.
 */

export interface KnowledgeUsageEvent {
  timestamp: number;
  query: string;
  sourceCount: number;
  confidence: number;
  responseTime: number;
  successful: boolean;
}

export interface ReasoningPerformanceMetrics {
  totalReasoningChains: number;
  avgStepsPerChain: number;
  avgConfidence: number;
  avgProcessingTime: number;
  successRate: number;
}

export interface KnowledgeAnalytics {
  timestamp: number;
  totalQueries: number;
  avgConfidence: number;
  avgResponseTime: number;
  sourceUtilization: Record<string, number>;
  recommendationEffectiveness: number;
  successRate: number;
}

/**
 * Knowledge Analytics Service
 */
export class KnowledgeAnalyticsService {
  private usageEvents: KnowledgeUsageEvent[] = [];
  private analytics: KnowledgeAnalytics[] = [];
  private maxEvents: number = 10000;
  private maxAnalytics: number = 1000;

  /**
   * Track knowledge usage
   */
  trackKnowledgeUsage(
    query: string,
    sourceCount: number,
    confidence: number,
    responseTime: number,
    successful: boolean
  ): KnowledgeUsageEvent {
    const event: KnowledgeUsageEvent = {
      timestamp: Date.now(),
      query,
      sourceCount,
      confidence,
      responseTime,
      successful,
    };

    this.usageEvents.push(event);

    // Maintain size limit
    if (this.usageEvents.length > this.maxEvents) {
      this.usageEvents.shift();
    }

    return event;
  }

  /**
   * Track reasoning performance
   */
  trackReasoningPerformance(
    totalChains: number,
    avgSteps: number,
    avgConfidence: number,
    avgTime: number,
    successRate: number
  ): ReasoningPerformanceMetrics {
    return {
      totalReasoningChains: totalChains,
      avgStepsPerChain: avgSteps,
      avgConfidence,
      avgProcessingTime: avgTime,
      successRate,
    };
  }

  /**
   * Generate analytics report
   */
  generateAnalyticsReport(): {
    totalQueries: number;
    avgConfidence: number;
    avgResponseTime: number;
    successRate: number;
    sourceUtilization: Record<string, number>;
  } {
    if (this.usageEvents.length === 0) {
      return {
        totalQueries: 0,
        avgConfidence: 0,
        avgResponseTime: 0,
        successRate: 0,
        sourceUtilization: {},
      };
    }

    const totalQueries = this.usageEvents.length;
    const avgConfidence =
      this.usageEvents.reduce((sum, e) => sum + e.confidence, 0) / totalQueries;
    const avgResponseTime =
      this.usageEvents.reduce((sum, e) => sum + e.responseTime, 0) / totalQueries;
    const successCount = this.usageEvents.filter((e) => e.successful).length;
    const successRate = (successCount / totalQueries) * 100;

    // Calculate source utilization
    const sourceUtilization: Record<string, number> = {};
    for (const event of this.usageEvents) {
      sourceUtilization[`sources_${event.sourceCount}`] =
        (sourceUtilization[`sources_${event.sourceCount}`] || 0) + 1;
    }

    return {
      totalQueries,
      avgConfidence,
      avgResponseTime,
      successRate,
      sourceUtilization,
    };
  }

  /**
   * Record analytics snapshot
   */
  recordAnalyticsSnapshot(
    totalQueries: number,
    avgConfidence: number,
    avgResponseTime: number,
    sourceUtilization: Record<string, number>,
    recommendationEffectiveness: number,
    successRate: number
  ): KnowledgeAnalytics {
    const analytics: KnowledgeAnalytics = {
      timestamp: Date.now(),
      totalQueries,
      avgConfidence,
      avgResponseTime,
      sourceUtilization,
      recommendationEffectiveness,
      successRate,
    };

    this.analytics.push(analytics);

    // Maintain size limit
    if (this.analytics.length > this.maxAnalytics) {
      this.analytics.shift();
    }

    return analytics;
  }

  /**
   * Get analytics history
   */
  getAnalyticsHistory(limit: number = 100): KnowledgeAnalytics[] {
    return this.analytics.slice(-limit);
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary(): {
    totalEvents: number;
    avgConfidence: number;
    avgResponseTime: number;
    successRate: number;
    topQueries: Array<{ query: string; count: number }>;
  } {
    const report = this.generateAnalyticsReport();

    // Get top queries
    const queryMap: Record<string, number> = {};
    for (const event of this.usageEvents) {
      queryMap[event.query] = (queryMap[event.query] || 0) + 1;
    }

    const topQueries = Object.entries(queryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([query, count]) => ({ query, count }));

    return {
      totalEvents: this.usageEvents.length,
      avgConfidence: report.avgConfidence,
      avgResponseTime: report.avgResponseTime,
      successRate: report.successRate,
      topQueries,
    };
  }

  /**
   * Get source utilization metrics
   */
  getSourceUtilizationMetrics(): {
    mostUsedSources: Array<{ source: string; count: number }>;
    avgSourcesPerQuery: number;
    sourceDistribution: Record<string, number>;
  } {
    if (this.usageEvents.length === 0) {
      return {
        mostUsedSources: [],
        avgSourcesPerQuery: 0,
        sourceDistribution: {},
      };
    }

    const sourceDistribution: Record<string, number> = {};
    let totalSources = 0;

    for (const event of this.usageEvents) {
      const key = `sources_${event.sourceCount}`;
      sourceDistribution[key] = (sourceDistribution[key] || 0) + 1;
      totalSources += event.sourceCount;
    }

    const avgSourcesPerQuery = totalSources / this.usageEvents.length;

    const mostUsedSources = Object.entries(sourceDistribution)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([source, count]) => ({ source, count }));

    return {
      mostUsedSources,
      avgSourcesPerQuery,
      sourceDistribution,
    };
  }

  /**
   * Get confidence distribution
   */
  getConfidenceDistribution(): {
    high: number;
    medium: number;
    low: number;
    avgConfidence: number;
  } {
    if (this.usageEvents.length === 0) {
      return {
        high: 0,
        medium: 0,
        low: 0,
        avgConfidence: 0,
      };
    }

    const high = this.usageEvents.filter((e) => e.confidence >= 0.7).length;
    const medium = this.usageEvents.filter((e) => e.confidence >= 0.4 && e.confidence < 0.7).length;
    const low = this.usageEvents.filter((e) => e.confidence < 0.4).length;

    const avgConfidence =
      this.usageEvents.reduce((sum, e) => sum + e.confidence, 0) / this.usageEvents.length;

    return {
      high,
      medium,
      low,
      avgConfidence,
    };
  }

  /**
   * Export analytics
   */
  exportAnalytics(): {
    totalEvents: number;
    analytics: KnowledgeAnalytics[];
    summary: {
      totalEvents: number;
      avgConfidence: number;
      avgResponseTime: number;
      successRate: number;
      topQueries: Array<{ query: string; count: number }>;
    };
  } {
    return {
      totalEvents: this.usageEvents.length,
      analytics: this.analytics,
      summary: this.getAnalyticsSummary(),
    };
  }

  /**
   * Clear old events
   */
  clearOldEvents(olderThan: number): number {
    const now = Date.now();
    const initialLength = this.usageEvents.length;

    this.usageEvents = this.usageEvents.filter((e) => now - e.timestamp <= olderThan);

    return initialLength - this.usageEvents.length;
  }
}

// Export factory function
export function createKnowledgeAnalyticsService(): KnowledgeAnalyticsService {
  return new KnowledgeAnalyticsService();
}
