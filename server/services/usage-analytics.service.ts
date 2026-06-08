/**
 * Usage Analytics Service
 *
 * Tracks and analyzes Ask Sonesaye feature usage:
 * - Summary generation count
 * - Recommendation usage
 * - Click-through rates
 * - Source utilization
 * - Confidence distribution
 * - User engagement metrics
 */

export type AnalyticsEventType =
  | "chat"
  | "search"
  | "summarize"
  | "recommend"
  | "help"
  | "recommendation_click"
  | "source_click"
  | "feedback_positive"
  | "feedback_negative";

export interface AnalyticsEvent {
  userId: string;
  eventType: AnalyticsEventType;
  timestamp: number;
  query?: string;
  domain?: string;
  resultCount?: number;
  responseTime?: number; // milliseconds
  confidence?: number; // 0-1
  sourceCount?: number;
  recommendationCount?: number;
  userFeedback?: "positive" | "negative" | "neutral";
  metadata?: Record<string, any>;
}

export interface UsageMetrics {
  totalEvents: number;
  eventsByType: Record<AnalyticsEventType, number>;
  uniqueUsers: number;
  averageResponseTime: number;
  averageConfidence: number;
  averageSourceCount: number;
  averageRecommendationCount: number;
  clickThroughRate: number; // percentage
  feedbackScore: number; // -1 to 1
  topQueries: Array<{ query: string; count: number }>;
  topDomains: Array<{ domain: string; count: number }>;
}

export interface UserMetrics {
  userId: string;
  totalEvents: number;
  eventsByType: Record<AnalyticsEventType, number>;
  averageResponseTime: number;
  averageConfidence: number;
  clickThroughRate: number;
  feedbackScore: number;
  lastActivityTime: number;
}

/**
 * Usage Analytics Service
 */
export class UsageAnalyticsService {
  private events: AnalyticsEvent[] = [];
  private eventBuffer: AnalyticsEvent[] = [];
  private bufferSize = 100;

  /**
   * Track analytics event
   */
  trackEvent(event: AnalyticsEvent): void {
    this.events.push(event);
    this.eventBuffer.push(event);

    // Flush buffer if size exceeded
    if (this.eventBuffer.length >= this.bufferSize) {
      this.flushBuffer();
    }
  }

  /**
   * Flush event buffer (for batch processing)
   */
  flushBuffer(): AnalyticsEvent[] {
    const flushed = [...this.eventBuffer];
    this.eventBuffer = [];
    return flushed;
  }

  /**
   * Get usage metrics for time period
   */
  getMetrics(startTime?: number, endTime?: number): UsageMetrics {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000; // 30 days
    const end = endTime || now;

    const filteredEvents = this.events.filter(
      (e) => e.timestamp >= start && e.timestamp <= end
    );

    const eventsByType: Record<AnalyticsEventType, number> = {
      chat: 0,
      search: 0,
      summarize: 0,
      recommend: 0,
      help: 0,
      recommendation_click: 0,
      source_click: 0,
      feedback_positive: 0,
      feedback_negative: 0,
    };

    let totalResponseTime = 0;
    let totalConfidence = 0;
    let totalSourceCount = 0;
    let totalRecommendationCount = 0;
    let clickCount = 0;
    let totalFeedback = 0;
    let feedbackCount = 0;
    const uniqueUsers = new Set<string>();
    const queryMap = new Map<string, number>();
    const domainMap = new Map<string, number>();

    filteredEvents.forEach((event) => {
      eventsByType[event.eventType]++;
      uniqueUsers.add(event.userId);

      if (event.responseTime) {
        totalResponseTime += event.responseTime;
      }

      if (event.confidence !== undefined) {
        totalConfidence += event.confidence;
      }

      if (event.sourceCount) {
        totalSourceCount += event.sourceCount;
      }

      if (event.recommendationCount) {
        totalRecommendationCount += event.recommendationCount;
      }

      if (event.eventType.includes("click")) {
        clickCount++;
      }

      if (event.userFeedback) {
        if (event.userFeedback === "positive") {
          totalFeedback += 1;
        } else if (event.userFeedback === "negative") {
          totalFeedback -= 1;
        }
        feedbackCount++;
      }

      if (event.query) {
        queryMap.set(event.query, (queryMap.get(event.query) || 0) + 1);
      }

      if (event.domain) {
        domainMap.set(event.domain, (domainMap.get(event.domain) || 0) + 1);
      }
    });

    const mainEvents = filteredEvents.filter((e) =>
      ["chat", "search", "summarize", "recommend", "help"].includes(e.eventType)
    );

    const clickThroughRate =
      mainEvents.length > 0 ? (clickCount / mainEvents.length) * 100 : 0;

    return {
      totalEvents: filteredEvents.length,
      eventsByType,
      uniqueUsers: uniqueUsers.size,
      averageResponseTime:
        mainEvents.length > 0 ? Math.round(totalResponseTime / mainEvents.length) : 0,
      averageConfidence:
        mainEvents.length > 0 ? Math.round((totalConfidence / mainEvents.length) * 100) / 100 : 0,
      averageSourceCount:
        mainEvents.length > 0 ? Math.round(totalSourceCount / mainEvents.length) : 0,
      averageRecommendationCount:
        mainEvents.length > 0
          ? Math.round(totalRecommendationCount / mainEvents.length)
          : 0,
      clickThroughRate: Math.round(clickThroughRate * 100) / 100,
      feedbackScore:
        feedbackCount > 0 ? Math.round((totalFeedback / feedbackCount) * 100) / 100 : 0,
      topQueries: Array.from(queryMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([query, count]) => ({ query, count })),
      topDomains: Array.from(domainMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([domain, count]) => ({ domain, count })),
    };
  }

  /**
   * Get user-specific metrics
   */
  getUserMetrics(userId: string, startTime?: number, endTime?: number): UserMetrics {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000;
    const end = endTime || now;

    const userEvents = this.events.filter(
      (e) => e.userId === userId && e.timestamp >= start && e.timestamp <= end
    );

    const eventsByType: Record<AnalyticsEventType, number> = {
      chat: 0,
      search: 0,
      summarize: 0,
      recommend: 0,
      help: 0,
      recommendation_click: 0,
      source_click: 0,
      feedback_positive: 0,
      feedback_negative: 0,
    };

    let totalResponseTime = 0;
    let totalConfidence = 0;
    let clickCount = 0;
    let totalFeedback = 0;
    let feedbackCount = 0;
    let lastActivityTime = 0;

    userEvents.forEach((event) => {
      eventsByType[event.eventType]++;

      if (event.responseTime) {
        totalResponseTime += event.responseTime;
      }

      if (event.confidence !== undefined) {
        totalConfidence += event.confidence;
      }

      if (event.eventType.includes("click")) {
        clickCount++;
      }

      if (event.userFeedback) {
        if (event.userFeedback === "positive") {
          totalFeedback += 1;
        } else if (event.userFeedback === "negative") {
          totalFeedback -= 1;
        }
        feedbackCount++;
      }

      lastActivityTime = Math.max(lastActivityTime, event.timestamp);
    });

    const mainEvents = userEvents.filter((e) =>
      ["chat", "search", "summarize", "recommend", "help"].includes(e.eventType)
    );

    const clickThroughRate =
      mainEvents.length > 0 ? (clickCount / mainEvents.length) * 100 : 0;

    return {
      userId,
      totalEvents: userEvents.length,
      eventsByType,
      averageResponseTime:
        mainEvents.length > 0 ? Math.round(totalResponseTime / mainEvents.length) : 0,
      averageConfidence:
        mainEvents.length > 0 ? Math.round((totalConfidence / mainEvents.length) * 100) / 100 : 0,
      clickThroughRate: Math.round(clickThroughRate * 100) / 100,
      feedbackScore:
        feedbackCount > 0 ? Math.round((totalFeedback / feedbackCount) * 100) / 100 : 0,
      lastActivityTime,
    };
  }

  /**
   * Get confidence distribution
   */
  getConfidenceDistribution(startTime?: number, endTime?: number): Record<string, number> {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000;
    const end = endTime || now;

    const filteredEvents = this.events.filter(
      (e) =>
        e.timestamp >= start &&
        e.timestamp <= end &&
        e.confidence !== undefined &&
        ["chat", "search", "summarize", "recommend", "help"].includes(e.eventType)
    );

    const distribution: Record<string, number> = {
      "0-0.2": 0,
      "0.2-0.4": 0,
      "0.4-0.6": 0,
      "0.6-0.8": 0,
      "0.8-1.0": 0,
    };

    filteredEvents.forEach((event) => {
      const confidence = event.confidence || 0;
      if (confidence < 0.2) distribution["0-0.2"]++;
      else if (confidence < 0.4) distribution["0.2-0.4"]++;
      else if (confidence < 0.6) distribution["0.4-0.6"]++;
      else if (confidence < 0.8) distribution["0.6-0.8"]++;
      else distribution["0.8-1.0"]++;
    });

    return distribution;
  }

  /**
   * Get response time distribution
   */
  getResponseTimeDistribution(startTime?: number, endTime?: number): Record<string, number> {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000;
    const end = endTime || now;

    const filteredEvents = this.events.filter(
      (e) =>
        e.timestamp >= start &&
        e.timestamp <= end &&
        e.responseTime !== undefined &&
        ["chat", "search", "summarize", "recommend", "help"].includes(e.eventType)
    );

    const distribution: Record<string, number> = {
      "0-100ms": 0,
      "100-200ms": 0,
      "200-500ms": 0,
      "500-1000ms": 0,
      ">1000ms": 0,
    };

    filteredEvents.forEach((event) => {
      const time = event.responseTime || 0;
      if (time < 100) distribution["0-100ms"]++;
      else if (time < 200) distribution["100-200ms"]++;
      else if (time < 500) distribution["200-500ms"]++;
      else if (time < 1000) distribution["500-1000ms"]++;
      else distribution[">1000ms"]++;
    });

    return distribution;
  }

  /**
   * Get event timeline
   */
  getEventTimeline(
    startTime?: number,
    endTime?: number,
    bucketSize?: number
  ): Array<{ timestamp: number; count: number; byType: Record<AnalyticsEventType, number> }> {
    const now = Date.now();
    const start = startTime || now - 7 * 24 * 60 * 60 * 1000; // 7 days
    const end = endTime || now;
    const bucket = bucketSize || 60 * 60 * 1000; // 1 hour

    const filteredEvents = this.events.filter(
      (e) => e.timestamp >= start && e.timestamp <= end
    );

    const timeline = new Map<number, { count: number; byType: Record<AnalyticsEventType, number> }>();

    filteredEvents.forEach((event) => {
      const bucketTime = Math.floor(event.timestamp / bucket) * bucket;

      if (!timeline.has(bucketTime)) {
        timeline.set(bucketTime, {
          count: 0,
          byType: {
            chat: 0,
            search: 0,
            summarize: 0,
            recommend: 0,
            help: 0,
            recommendation_click: 0,
            source_click: 0,
            feedback_positive: 0,
            feedback_negative: 0,
          },
        });
      }

      const entry = timeline.get(bucketTime)!;
      entry.count++;
      entry.byType[event.eventType]++;
    });

    return Array.from(timeline.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([timestamp, data]) => ({
        timestamp,
        ...data,
      }));
  }

  /**
   * Get feature adoption rate
   */
  getFeatureAdoptionRate(startTime?: number, endTime?: number): Record<string, number> {
    const metrics = this.getMetrics(startTime, endTime);

    const totalEvents = metrics.eventsByType.chat +
      metrics.eventsByType.search +
      metrics.eventsByType.summarize +
      metrics.eventsByType.recommend +
      metrics.eventsByType.help;

    return {
      chat: totalEvents > 0 ? (metrics.eventsByType.chat / totalEvents) * 100 : 0,
      search: totalEvents > 0 ? (metrics.eventsByType.search / totalEvents) * 100 : 0,
      summarize: totalEvents > 0 ? (metrics.eventsByType.summarize / totalEvents) * 100 : 0,
      recommend: totalEvents > 0 ? (metrics.eventsByType.recommend / totalEvents) * 100 : 0,
      help: totalEvents > 0 ? (metrics.eventsByType.help / totalEvents) * 100 : 0,
    };
  }

  /**
   * Get user retention metrics
   */
  getUserRetention(
    startTime?: number,
    endTime?: number
  ): {
    dayOneRetention: number;
    daySevenRetention: number;
    monthlyRetention: number;
  } {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000;
    const end = endTime || now;

    const filteredEvents = this.events.filter(
      (e) => e.timestamp >= start && e.timestamp <= end
    );

    const userFirstEvent = new Map<string, number>();
    const userLastEvent = new Map<string, number>();

    filteredEvents.forEach((event) => {
      if (!userFirstEvent.has(event.userId)) {
        userFirstEvent.set(event.userId, event.timestamp);
      }
      userLastEvent.set(event.userId, event.timestamp);
    });

    let dayOneRetention = 0;
    let daySevenRetention = 0;
    let monthlyRetention = 0;

    userFirstEvent.forEach((firstTime, userId) => {
      const lastTime = userLastEvent.get(userId)!;
      const daysDiff = (lastTime - firstTime) / (24 * 60 * 60 * 1000);

      if (daysDiff >= 1) dayOneRetention++;
      if (daysDiff >= 7) daySevenRetention++;
      if (daysDiff >= 30) monthlyRetention++;
    });

    const totalUsers = userFirstEvent.size;

    return {
      dayOneRetention: totalUsers > 0 ? (dayOneRetention / totalUsers) * 100 : 0,
      daySevenRetention: totalUsers > 0 ? (daySevenRetention / totalUsers) * 100 : 0,
      monthlyRetention: totalUsers > 0 ? (monthlyRetention / totalUsers) * 100 : 0,
    };
  }

  /**
   * Export events for external analysis
   */
  exportEvents(startTime?: number, endTime?: number): AnalyticsEvent[] {
    const now = Date.now();
    const start = startTime || now - 30 * 24 * 60 * 60 * 1000;
    const end = endTime || now;

    return this.events.filter((e) => e.timestamp >= start && e.timestamp <= end);
  }

  /**
   * Clear analytics data (for testing)
   */
  clearData(): void {
    this.events = [];
    this.eventBuffer = [];
  }

  /**
   * Get total event count
   */
  getTotalEventCount(): number {
    return this.events.length;
  }

  /**
   * Get buffer status
   */
  getBufferStatus(): { size: number; maxSize: number; percentage: number } {
    return {
      size: this.eventBuffer.length,
      maxSize: this.bufferSize,
      percentage: (this.eventBuffer.length / this.bufferSize) * 100,
    };
  }
}

// Export singleton instance
export const usageAnalyticsService = new UsageAnalyticsService();
