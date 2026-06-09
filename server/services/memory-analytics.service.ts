/**
 * Memory Analytics Service
 *
 * Tracks memory usage and quality metrics.
 */

export interface MemoryUsageMetrics {
  userId: string;
  conversationCount: number;
  sessionCount: number;
  totalMessages: number;
  totalPreferences: number;
  totalInterests: number;
  memorySize: number; // bytes
  lastUpdated: number;
}

export interface MemoryQualityMetrics {
  avgContextQuality: number;
  avgMessageCount: number;
  avgInterestCount: number;
  avgPreferenceCount: number;
  contextCompleteness: number; // 0-100
}

export interface MemoryAnalytics {
  timestamp: number;
  totalUsers: number;
  totalConversations: number;
  totalSessions: number;
  totalMessages: number;
  avgMemoryPerUser: number;
  avgContextQuality: number;
  memoryUtilization: number; // 0-100
}

/**
 * Memory Analytics Service
 */
export class MemoryAnalyticsService {
  private userMetrics: Map<string, MemoryUsageMetrics> = new Map();
  private analytics: MemoryAnalytics[] = [];
  private maxAnalyticsHistory: number = 1000;

  /**
   * Record memory usage
   */
  recordMemoryUsage(
    userId: string,
    conversationCount: number,
    sessionCount: number,
    totalMessages: number,
    totalPreferences: number,
    totalInterests: number
  ): MemoryUsageMetrics {
    const metrics: MemoryUsageMetrics = {
      userId,
      conversationCount,
      sessionCount,
      totalMessages,
      totalPreferences,
      totalInterests,
      memorySize: this.estimateMemorySize(
        conversationCount,
        sessionCount,
        totalMessages,
        totalPreferences,
        totalInterests
      ),
      lastUpdated: Date.now(),
    };

    this.userMetrics.set(userId, metrics);
    return metrics;
  }

  /**
   * Estimate memory size in bytes
   */
  private estimateMemorySize(
    conversationCount: number,
    sessionCount: number,
    totalMessages: number,
    totalPreferences: number,
    totalInterests: number
  ): number {
    // Rough estimates
    const conversationSize = conversationCount * 1024; // 1KB per conversation
    const sessionSize = sessionCount * 512; // 512B per session
    const messageSize = totalMessages * 256; // 256B per message
    const preferenceSize = totalPreferences * 128; // 128B per preference
    const interestSize = totalInterests * 64; // 64B per interest

    return conversationSize + sessionSize + messageSize + preferenceSize + interestSize;
  }

  /**
   * Get user memory metrics
   */
  getUserMetrics(userId: string): MemoryUsageMetrics | null {
    return this.userMetrics.get(userId) || null;
  }

  /**
   * Get memory quality metrics
   */
  getQualityMetrics(): MemoryQualityMetrics {
    const metrics = Array.from(this.userMetrics.values());

    if (metrics.length === 0) {
      return {
        avgContextQuality: 0,
        avgMessageCount: 0,
        avgInterestCount: 0,
        avgPreferenceCount: 0,
        contextCompleteness: 0,
      };
    }

    const avgMessageCount = metrics.reduce((sum, m) => sum + m.totalMessages, 0) / metrics.length;
    const avgInterestCount = metrics.reduce((sum, m) => sum + m.totalInterests, 0) / metrics.length;
    const avgPreferenceCount = metrics.reduce((sum, m) => sum + m.totalPreferences, 0) / metrics.length;

    // Calculate context quality based on data richness
    const contextCompleteness = Math.min(
      100,
      (avgMessageCount * 10 + avgInterestCount * 5 + avgPreferenceCount * 3) / 100
    );

    return {
      avgContextQuality: Math.round(contextCompleteness * 100) / 100,
      avgMessageCount: Math.round(avgMessageCount * 100) / 100,
      avgInterestCount: Math.round(avgInterestCount * 100) / 100,
      avgPreferenceCount: Math.round(avgPreferenceCount * 100) / 100,
      contextCompleteness: Math.round(contextCompleteness * 100) / 100,
    };
  }

  /**
   * Record analytics snapshot
   */
  recordAnalytics(
    conversationCount: number,
    sessionCount: number,
    messageCount: number,
    contextQuality: number
  ): MemoryAnalytics {
    const metrics = Array.from(this.userMetrics.values());
    const totalMemory = metrics.reduce((sum, m) => sum + m.memorySize, 0);

    const analytics: MemoryAnalytics = {
      timestamp: Date.now(),
      totalUsers: metrics.length,
      totalConversations: conversationCount,
      totalSessions: sessionCount,
      totalMessages: messageCount,
      avgMemoryPerUser: metrics.length > 0 ? totalMemory / metrics.length : 0,
      avgContextQuality: contextQuality,
      memoryUtilization: Math.min(100, (totalMemory / (1024 * 1024 * 100)) * 100), // Assume 100MB limit
    };

    this.analytics.push(analytics);

    // Maintain history limit
    if (this.analytics.length > this.maxAnalyticsHistory) {
      this.analytics.shift();
    }

    return analytics;
  }

  /**
   * Get analytics history
   */
  getAnalyticsHistory(limit: number = 100): MemoryAnalytics[] {
    return this.analytics.slice(-limit);
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary(): {
    totalUsers: number;
    totalConversations: number;
    totalSessions: number;
    totalMessages: number;
    avgMemoryPerUser: number;
    avgContextQuality: number;
    peakMemoryUtilization: number;
  } {
    const metrics = Array.from(this.userMetrics.values());
    const totalMemory = metrics.reduce((sum, m) => sum + m.memorySize, 0);
    const totalConversations = metrics.reduce((sum, m) => sum + m.conversationCount, 0);
    const totalSessions = metrics.reduce((sum, m) => sum + m.sessionCount, 0);
    const totalMessages = metrics.reduce((sum, m) => sum + m.totalMessages, 0);

    const peakMemoryUtilization = this.analytics.length > 0
      ? Math.max(...this.analytics.map((a) => a.memoryUtilization))
      : 0;

    return {
      totalUsers: metrics.length,
      totalConversations,
      totalSessions,
      totalMessages,
      avgMemoryPerUser: metrics.length > 0 ? totalMemory / metrics.length : 0,
      avgContextQuality: this.analytics.length > 0
        ? this.analytics.reduce((sum, a) => sum + a.avgContextQuality, 0) / this.analytics.length
        : 0,
      peakMemoryUtilization,
    };
  }

  /**
   * Get memory trends
   */
  getMemoryTrends(timeWindow: number = 3600000): {
    trend: "increasing" | "stable" | "decreasing";
    changePercent: number;
    avgUtilization: number;
  } {
    const now = Date.now();
    const recentAnalytics = this.analytics.filter((a: MemoryAnalytics) => a.timestamp > now - timeWindow);

    if (recentAnalytics.length < 2) {
      return {
        trend: "stable",
        changePercent: 0,
        avgUtilization: 0,
      };
    }

    const oldestUtilization = recentAnalytics[0].memoryUtilization;
    const newestUtilization = recentAnalytics[recentAnalytics.length - 1].memoryUtilization;
    const changePercent = ((newestUtilization - oldestUtilization) / oldestUtilization) * 100;

    let trend: "increasing" | "stable" | "decreasing" = "stable";
    if (changePercent > 5) trend = "increasing";
    if (changePercent < -5) trend = "decreasing";

    const avgUtilization =
      recentAnalytics.reduce((sum: number, a: MemoryAnalytics) => sum + a.memoryUtilization, 0) / recentAnalytics.length;

    return {
      trend,
      changePercent: Math.round(changePercent * 100) / 100,
      avgUtilization: Math.round(avgUtilization * 100) / 100,
    };
  }

  /**
   * Clear old metrics
   */
  clearOldMetrics(olderThan: number): number {
    const now = Date.now();
    let count = 0;

    for (const [userId, metrics] of this.userMetrics.entries()) {
      if (now - metrics.lastUpdated > olderThan) {
        this.userMetrics.delete(userId);
        count++;
      }
    }

    return count;
  }

  /**
   * Export analytics
   */
  exportAnalytics(): {
    userMetrics: MemoryUsageMetrics[];
    analytics: MemoryAnalytics[];
    summary: {
      totalUsers: number;
      totalConversations: number;
      totalSessions: number;
      totalMessages: number;
      avgMemoryPerUser: number;
      avgContextQuality: number;
      peakMemoryUtilization: number;
    };
  } {
    return {
      userMetrics: Array.from(this.userMetrics.values()),
      analytics: this.analytics,
      summary: this.getAnalyticsSummary(),
    };
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalUsers: number;
    totalMetricsRecorded: number;
    totalAnalyticsSnapshots: number;
    avgMemoryPerUser: number;
  } {
    const metrics = Array.from(this.userMetrics.values());
    const totalMemory = metrics.reduce((sum, m) => sum + m.memorySize, 0);

    return {
      totalUsers: metrics.length,
      totalMetricsRecorded: metrics.length,
      totalAnalyticsSnapshots: this.analytics.length,
      avgMemoryPerUser: metrics.length > 0 ? totalMemory / metrics.length : 0,
    };
  }
}

// Export factory function
export function createMemoryAnalyticsService(): MemoryAnalyticsService {
  return new MemoryAnalyticsService();
}
