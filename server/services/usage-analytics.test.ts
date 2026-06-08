import { describe, it, expect, beforeEach } from "vitest";
import { UsageAnalyticsService, AnalyticsEvent } from "./usage-analytics.service";

describe("UsageAnalyticsService", () => {
  let analytics: UsageAnalyticsService;

  const mockEvents: AnalyticsEvent[] = [
    {
      userId: "user-1",
      eventType: "chat",
      timestamp: Date.now() - 24 * 60 * 60 * 1000,
      query: "react",
      responseTime: 150,
      confidence: 0.85,
      sourceCount: 3,
      recommendationCount: 5,
    },
    {
      userId: "user-1",
      eventType: "search",
      timestamp: Date.now() - 12 * 60 * 60 * 1000,
      query: "javascript",
      responseTime: 200,
      confidence: 0.9,
      sourceCount: 5,
      recommendationCount: 8,
    },
    {
      userId: "user-2",
      eventType: "summarize",
      timestamp: Date.now() - 6 * 60 * 60 * 1000,
      query: "python",
      responseTime: 100,
      confidence: 0.75,
      sourceCount: 2,
      recommendationCount: 4,
      userFeedback: "positive",
    },
    {
      userId: "user-2",
      eventType: "recommend",
      timestamp: Date.now() - 3 * 60 * 60 * 1000,
      query: "machine learning",
      responseTime: 180,
      confidence: 0.88,
      sourceCount: 4,
      recommendationCount: 6,
      userFeedback: "positive",
    },
    {
      userId: "user-3",
      eventType: "help",
      timestamp: Date.now() - 1 * 60 * 60 * 1000,
      query: "how to use",
      responseTime: 120,
      confidence: 0.7,
      sourceCount: 2,
      recommendationCount: 3,
      userFeedback: "negative",
    },
    {
      userId: "user-1",
      eventType: "recommendation_click",
      timestamp: Date.now() - 30 * 60 * 1000,
    },
    {
      userId: "user-2",
      eventType: "source_click",
      timestamp: Date.now() - 15 * 60 * 1000,
    },
  ];

  beforeEach(() => {
    analytics = new UsageAnalyticsService();
    mockEvents.forEach((event) => analytics.trackEvent(event));
  });

  describe("Event Tracking", () => {
    it("should track events", () => {
      expect(analytics.getTotalEventCount()).toBe(7);
    });

    it("should buffer events", () => {
      const status = analytics.getBufferStatus();
      expect(status.size).toBeGreaterThan(0);
      expect(status.maxSize).toBeGreaterThan(0);
    });

    it("should flush buffer", () => {
      const flushed = analytics.flushBuffer();
      expect(flushed.length).toBeGreaterThan(0);
      expect(analytics.getBufferStatus().size).toBe(0);
    });

    it("should clear data", () => {
      analytics.clearData();
      expect(analytics.getTotalEventCount()).toBe(0);
    });
  });

  describe("Usage Metrics", () => {
    it("should calculate overall metrics", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.totalEvents).toBe(7);
      expect(metrics.uniqueUsers).toBe(3);
      expect(metrics.eventsByType.chat).toBe(1);
      expect(metrics.eventsByType.search).toBe(1);
      expect(metrics.eventsByType.summarize).toBe(1);
      expect(metrics.eventsByType.recommend).toBe(1);
      expect(metrics.eventsByType.help).toBe(1);
    });

    it("should calculate average response time", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.averageResponseTime).toBeGreaterThan(0);
      expect(metrics.averageResponseTime).toBeLessThan(300);
    });

    it("should calculate average confidence", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.averageConfidence).toBeGreaterThan(0.7);
      expect(metrics.averageConfidence).toBeLessThanOrEqual(1);
    });

    it("should calculate click-through rate", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.clickThroughRate).toBeGreaterThanOrEqual(0);
      expect(metrics.clickThroughRate).toBeLessThanOrEqual(100);
    });

    it("should calculate feedback score", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.feedbackScore).toBeGreaterThanOrEqual(-1);
      expect(metrics.feedbackScore).toBeLessThanOrEqual(1);
    });

    it("should identify top queries", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.topQueries).toBeDefined();
      expect(metrics.topQueries.length).toBeGreaterThan(0);
    });

    it("should identify top domains", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.topDomains).toBeDefined();
    });
  });

  describe("User Metrics", () => {
    it("should calculate user-specific metrics", () => {
      const userMetrics = analytics.getUserMetrics("user-1");

      expect(userMetrics.userId).toBe("user-1");
      expect(userMetrics.totalEvents).toBe(3);
      expect(userMetrics.averageResponseTime).toBeGreaterThan(0);
    });

    it("should track user activity", () => {
      const userMetrics = analytics.getUserMetrics("user-1");

      expect(userMetrics.lastActivityTime).toBeGreaterThan(0);
    });

    it("should calculate user feedback score", () => {
      const userMetrics = analytics.getUserMetrics("user-2");

      expect(userMetrics.feedbackScore).toBeGreaterThan(0);
    });

    it("should handle non-existent users", () => {
      const userMetrics = analytics.getUserMetrics("non-existent");

      expect(userMetrics.totalEvents).toBe(0);
      expect(userMetrics.averageResponseTime).toBe(0);
    });
  });

  describe("Confidence Distribution", () => {
    it("should calculate confidence distribution", () => {
      const distribution = analytics.getConfidenceDistribution();

      expect(distribution["0-0.2"]).toBeDefined();
      expect(distribution["0.2-0.4"]).toBeDefined();
      expect(distribution["0.4-0.6"]).toBeDefined();
      expect(distribution["0.6-0.8"]).toBeDefined();
      expect(distribution["0.8-1.0"]).toBeDefined();
    });

    it("should have total equal to main events", () => {
      const distribution = analytics.getConfidenceDistribution();
      const total = Object.values(distribution).reduce((a, b) => a + b, 0);

      expect(total).toBe(5); // 5 main events (chat, search, summarize, recommend, help)
    });
  });

  describe("Response Time Distribution", () => {
    it("should calculate response time distribution", () => {
      const distribution = analytics.getResponseTimeDistribution();

      expect(distribution["0-100ms"]).toBeDefined();
      expect(distribution["100-200ms"]).toBeDefined();
      expect(distribution["200-500ms"]).toBeDefined();
      expect(distribution["500-1000ms"]).toBeDefined();
      expect(distribution[">1000ms"]).toBeDefined();
    });

    it("should have total equal to main events", () => {
      const distribution = analytics.getResponseTimeDistribution();
      const total = Object.values(distribution).reduce((a, b) => a + b, 0);

      expect(total).toBe(5);
    });
  });

  describe("Event Timeline", () => {
    it("should generate event timeline", () => {
      const timeline = analytics.getEventTimeline();

      expect(Array.isArray(timeline)).toBe(true);
      expect(timeline.length).toBeGreaterThan(0);
    });

    it("should have chronological order", () => {
      const timeline = analytics.getEventTimeline();

      for (let i = 1; i < timeline.length; i++) {
        expect(timeline[i].timestamp).toBeGreaterThanOrEqual(timeline[i - 1].timestamp);
      }
    });

    it("should track event types in timeline", () => {
      const timeline = analytics.getEventTimeline();

      timeline.forEach((bucket) => {
        expect(bucket.byType).toBeDefined();
        expect(bucket.count).toBeGreaterThan(0);
      });
    });
  });

  describe("Feature Adoption", () => {
    it("should calculate feature adoption rates", () => {
      const adoption = analytics.getFeatureAdoptionRate();

      expect(adoption.chat).toBeDefined();
      expect(adoption.search).toBeDefined();
      expect(adoption.summarize).toBeDefined();
      expect(adoption.recommend).toBeDefined();
      expect(adoption.help).toBeDefined();
    });

    it("should have adoption rates sum to 100", () => {
      const adoption = analytics.getFeatureAdoptionRate();
      const total =
        adoption.chat + adoption.search + adoption.summarize + adoption.recommend + adoption.help;

      expect(Math.round(total)).toBe(100);
    });

    it("should identify most used feature", () => {
      const adoption = analytics.getFeatureAdoptionRate();
      const maxAdoption = Math.max(
        adoption.chat,
        adoption.search,
        adoption.summarize,
        adoption.recommend,
        adoption.help
      );

      expect(maxAdoption).toBeGreaterThan(0);
    });
  });

  describe("User Retention", () => {
    it("should calculate user retention metrics", () => {
      const retention = analytics.getUserRetention();

      expect(retention.dayOneRetention).toBeDefined();
      expect(retention.daySevenRetention).toBeDefined();
      expect(retention.monthlyRetention).toBeDefined();
    });

    it("should have valid retention percentages", () => {
      const retention = analytics.getUserRetention();

      expect(retention.dayOneRetention).toBeGreaterThanOrEqual(0);
      expect(retention.dayOneRetention).toBeLessThanOrEqual(100);
      expect(retention.daySevenRetention).toBeGreaterThanOrEqual(0);
      expect(retention.daySevenRetention).toBeLessThanOrEqual(100);
      expect(retention.monthlyRetention).toBeGreaterThanOrEqual(0);
      expect(retention.monthlyRetention).toBeLessThanOrEqual(100);
    });

    it("should have decreasing retention over time", () => {
      const retention = analytics.getUserRetention();

      expect(retention.dayOneRetention).toBeGreaterThanOrEqual(retention.daySevenRetention);
      expect(retention.daySevenRetention).toBeGreaterThanOrEqual(retention.monthlyRetention);
    });
  });

  describe("Data Export", () => {
    it("should export events", () => {
      const exported = analytics.exportEvents();

      expect(Array.isArray(exported)).toBe(true);
      expect(exported.length).toBe(7);
    });

    it("should export events within time range", () => {
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;

      const exported = analytics.exportEvents(oneDayAgo, now);

      expect(exported.length).toBeGreaterThan(0);
      exported.forEach((event) => {
        expect(event.timestamp).toBeGreaterThanOrEqual(oneDayAgo);
        expect(event.timestamp).toBeLessThanOrEqual(now);
      });
    });
  });

  describe("Time Range Filtering", () => {
    it("should filter metrics by time range", () => {
      const now = Date.now();
      const oneDayAgo = now - 24 * 60 * 60 * 1000;

      const metrics = analytics.getMetrics(oneDayAgo, now);

      expect(metrics.totalEvents).toBeGreaterThan(0);
    });

    it("should return empty metrics for future time range", () => {
      const now = Date.now();
      const tomorrow = now + 24 * 60 * 60 * 1000;
      const dayAfter = tomorrow + 24 * 60 * 60 * 1000;

      const metrics = analytics.getMetrics(tomorrow, dayAfter);

      expect(metrics.totalEvents).toBe(0);
      expect(metrics.uniqueUsers).toBe(0);
    });
  });

  describe("Event Type Tracking", () => {
    it("should track all event types", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.eventsByType.chat).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.search).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.summarize).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.recommend).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.help).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.recommendation_click).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.source_click).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.feedback_positive).toBeGreaterThanOrEqual(0);
      expect(metrics.eventsByType.feedback_negative).toBeGreaterThanOrEqual(0);
    });

    it("should count click events separately", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.eventsByType.recommendation_click).toBe(1);
      expect(metrics.eventsByType.source_click).toBe(1);
    });

    it("should count feedback events separately", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.eventsByType.feedback_positive).toBe(2);
      expect(metrics.eventsByType.feedback_negative).toBe(1);
    });
  });

  describe("Aggregation Calculations", () => {
    it("should calculate average source count", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.averageSourceCount).toBeGreaterThan(0);
      expect(metrics.averageSourceCount).toBeLessThanOrEqual(5);
    });

    it("should calculate average recommendation count", () => {
      const metrics = analytics.getMetrics();

      expect(metrics.averageRecommendationCount).toBeGreaterThan(0);
      expect(metrics.averageRecommendationCount).toBeLessThanOrEqual(8);
    });
  });

  describe("Edge Cases", () => {
    it("should handle empty analytics", () => {
      const emptyAnalytics = new UsageAnalyticsService();
      const metrics = emptyAnalytics.getMetrics();

      expect(metrics.totalEvents).toBe(0);
      expect(metrics.uniqueUsers).toBe(0);
      expect(metrics.averageResponseTime).toBe(0);
    });

    it("should handle events without optional fields", () => {
      const emptyAnalytics = new UsageAnalyticsService();
      emptyAnalytics.trackEvent({
        userId: "user-1",
        eventType: "chat",
        timestamp: Date.now(),
      });

      const metrics = emptyAnalytics.getMetrics();
      expect(metrics.totalEvents).toBe(1);
    });

    it("should handle single user", () => {
      const singleUserAnalytics = new UsageAnalyticsService();
      singleUserAnalytics.trackEvent({
        userId: "user-1",
        eventType: "chat",
        timestamp: Date.now(),
        responseTime: 100,
        confidence: 0.9,
      });

      const metrics = singleUserAnalytics.getMetrics();
      expect(metrics.uniqueUsers).toBe(1);
    });
  });
});
