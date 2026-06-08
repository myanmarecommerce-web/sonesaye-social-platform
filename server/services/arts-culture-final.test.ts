import { describe, it, expect, beforeEach } from "vitest";
import {
  ArtsCultureSummaryEngine,
  createArtsCultureSummaryEngine,
  SummaryRequest,
} from "./arts-culture-summary.service";
import {
  ArtsCultureAnalyticsService,
  createArtsCultureAnalyticsService,
  AnalyticsEvent,
} from "./arts-culture-analytics.service";

describe("Arts & Culture Final Services", () => {
  describe("ArtsCultureSummaryEngine", () => {
    let service: ArtsCultureSummaryEngine;

    beforeEach(() => {
      service = createArtsCultureSummaryEngine();
    });

    it("should generate artist summary", () => {
      const request: SummaryRequest = {
        id: "artist-1",
        type: "artist",
        title: "Maya Patel",
        content: "Contemporary digital artist",
        tags: ["digital-art", "abstract", "modern"],
        engagement: 85,
        quality: 90,
        creatorId: "creator-1",
      };

      const summary = service.generateSummary(request);

      expect(summary.id).toBe("artist-1");
      expect(summary.type).toBe("artist");
      expect(summary.summary).toContain("Maya Patel");
      expect(summary.highlights.length).toBeGreaterThan(0);
      expect(summary.confidence).toBeGreaterThan(0.7);
    });

    it("should generate artwork summary", () => {
      const request: SummaryRequest = {
        id: "art-1",
        type: "artwork",
        title: "Abstract Dreams",
        content: "Digital painting",
        tags: ["style-abstract", "medium-digital"],
        engagement: 80,
        quality: 88,
      };

      const summary = service.generateSummary(request);

      expect(summary.type).toBe("artwork");
      expect(summary.summary).toContain("Abstract Dreams");
      expect(summary.highlights).toContain("Masterful execution");
    });

    it("should generate photography summary", () => {
      const request: SummaryRequest = {
        id: "photo-1",
        type: "photography",
        title: "Myanmar Landscapes",
        content: "Landscape photography",
        tags: ["photography-landscape", "nature"],
        engagement: 75,
        quality: 85,
      };

      const summary = service.generateSummary(request);

      expect(summary.type).toBe("photography");
      expect(summary.highlights).toContain("Compelling visual narrative");
    });

    it("should generate design summary", () => {
      const request: SummaryRequest = {
        id: "design-1",
        type: "design",
        title: "Brand Identity",
        content: "Graphic design portfolio",
        tags: ["design-graphic", "branding"],
        engagement: 70,
        quality: 82,
      };

      const summary = service.generateSummary(request);

      expect(summary.type).toBe("design");
      expect(summary.highlights).toContain("Innovative approach");
    });

    it("should generate music summary", () => {
      const request: SummaryRequest = {
        id: "music-1",
        type: "music",
        title: "Jazz Collection",
        content: "Original jazz compositions",
        tags: ["genre-jazz", "original"],
        engagement: 78,
        quality: 86,
      };

      const summary = service.generateSummary(request);

      expect(summary.type).toBe("music");
      expect(summary.highlights).toContain("Original compositions");
    });

    it("should generate writing summary", () => {
      const request: SummaryRequest = {
        id: "writing-1",
        type: "writing",
        title: "Poetry Collection",
        content: "Contemporary poetry",
        tags: ["genre-poetry", "contemporary"],
        engagement: 72,
        quality: 84,
      };

      const summary = service.generateSummary(request);

      expect(summary.type).toBe("writing");
      expect(summary.highlights).toContain("Powerful storytelling");
    });

    it("should cache summaries", () => {
      const request: SummaryRequest = {
        id: "art-1",
        type: "artwork",
        title: "Test Art",
        content: "Test",
        tags: [],
        engagement: 80,
        quality: 85,
      };

      const summary1 = service.generateSummary(request);
      const summary2 = service.generateSummary(request);

      expect(summary1.generatedAt).toBe(summary2.generatedAt);
    });

    it("should calculate confidence based on quality and engagement", () => {
      const highQualityRequest: SummaryRequest = {
        id: "art-1",
        type: "artwork",
        title: "High Quality",
        content: "Test",
        tags: ["tag1", "tag2", "tag3"],
        engagement: 90,
        quality: 95,
      };

      const lowQualityRequest: SummaryRequest = {
        id: "art-2",
        type: "artwork",
        title: "Low Quality",
        content: "Test",
        tags: [],
        engagement: 30,
        quality: 50,
      };

      const highSummary = service.generateSummary(highQualityRequest);
      const lowSummary = service.generateSummary(lowQualityRequest);

      expect(highSummary.confidence).toBeGreaterThan(lowSummary.confidence);
    });

    it("should get summary statistics", () => {
      const requests: SummaryRequest[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Art 1",
          content: "Test",
          tags: [],
          engagement: 80,
          quality: 85,
        },
        {
          id: "music-1",
          type: "music",
          title: "Music 1",
          content: "Test",
          tags: [],
          engagement: 75,
          quality: 80,
        },
      ];

      requests.forEach((r) => service.generateSummary(r));

      const stats = service.getSummaryStats();
      expect(stats.totalSummaries).toBe(2);
      expect(stats.byType["artwork"]).toBe(1);
      expect(stats.byType["music"]).toBe(1);
      expect(stats.averageConfidence).toBeGreaterThan(0);
    });
  });

  describe("ArtsCultureAnalyticsService", () => {
    let service: ArtsCultureAnalyticsService;

    beforeEach(() => {
      service = createArtsCultureAnalyticsService();
    });

    it("should track search events", () => {
      const event: AnalyticsEvent = {
        type: "search",
        category: "visual",
        timestamp: Date.now(),
        metadata: { query: "abstract art" },
      };

      service.trackEvent(event);

      const stats = service.getOverallStats();
      expect(stats.totalSearches).toBe(1);
    });

    it("should track discovery events", () => {
      const event: AnalyticsEvent = {
        type: "discovery",
        category: "visual",
        contentId: "art-1",
        timestamp: Date.now(),
      };

      service.trackEvent(event);

      const stats = service.getOverallStats();
      expect(stats.totalDiscoveries).toBe(1);
    });

    it("should track recommendation clicks", () => {
      const event: AnalyticsEvent = {
        type: "recommendation_click",
        category: "visual",
        contentId: "art-1",
        timestamp: Date.now(),
      };

      service.trackEvent(event);

      const stats = service.getOverallStats();
      expect(stats.totalRecommendationClicks).toBe(1);
    });

    it("should track profile views", () => {
      const event: AnalyticsEvent = {
        type: "profile_view",
        category: "artist",
        creatorId: "creator-1",
        timestamp: Date.now(),
      };

      service.trackEvent(event);

      const stats = service.getOverallStats();
      expect(stats.totalProfileViews).toBe(1);
    });

    it("should track engagement events", () => {
      const event: AnalyticsEvent = {
        type: "engagement",
        category: "visual",
        creatorId: "creator-1",
        timestamp: Date.now(),
      };

      service.trackEvent(event);

      const stats = service.getOverallStats();
      expect(stats.totalEngagements).toBe(1);
    });

    it("should get dashboard metrics", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "art" },
        },
        {
          type: "discovery",
          category: "visual",
          contentId: "art-1",
          timestamp: Date.now(),
        },
        {
          type: "profile_view",
          category: "artist",
          creatorId: "creator-1",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const dashboard = service.getDashboard();
      expect(dashboard.searchVolume).toBe(1);
      expect(dashboard.discoveryVolume).toBe(1);
    });

    it("should get search trends", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "abstract" },
        },
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "abstract" },
        },
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "landscape" },
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const trends = service.getSearchTrends(5);
      expect(trends.length).toBeGreaterThan(0);
      expect(trends[0].query).toBe("abstract");
      expect(trends[0].volume).toBe(2);
    });

    it("should get category trends", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
        },
        {
          type: "engagement",
          category: "visual",
          timestamp: Date.now(),
        },
        {
          type: "search",
          category: "audio",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const trends = service.getCategoryTrends(5);
      expect(trends.length).toBeGreaterThan(0);
    });

    it("should get creator insights", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "profile_view",
          category: "artist",
          creatorId: "creator-1",
          timestamp: Date.now(),
        },
        {
          type: "profile_view",
          category: "artist",
          creatorId: "creator-1",
          timestamp: Date.now(),
        },
        {
          type: "engagement",
          category: "artist",
          creatorId: "creator-1",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const insights = service.getCreatorInsights("creator-1");
      expect(insights).not.toBeNull();
      expect(insights?.views).toBe(2);
      expect(insights?.engagement).toBe(1);
      expect(insights?.engagementRate).toBe(50);
    });

    it("should get time-based analytics", () => {
      const now = Date.now();
      const startTime = now - 60 * 60 * 1000; // 1 hour ago
      const endTime = now;

      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: now,
          metadata: { query: "art" },
        },
        {
          type: "discovery",
          category: "visual",
          contentId: "art-1",
          timestamp: now,
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const analytics = service.getTimeBasedAnalytics(startTime, endTime);
      expect(analytics.searchVolume).toBe(1);
      expect(analytics.discoveryVolume).toBe(1);
    });

    it("should calculate recommendation click rate", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "discovery",
          category: "visual",
          contentId: "art-1",
          timestamp: Date.now(),
        },
        {
          type: "discovery",
          category: "visual",
          contentId: "art-2",
          timestamp: Date.now(),
        },
        {
          type: "recommendation_click",
          category: "visual",
          contentId: "art-1",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const dashboard = service.getDashboard();
      expect(dashboard.recommendationClickRate).toBeGreaterThan(0);
    });

    it("should calculate engagement rate", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "art" },
        },
        {
          type: "engagement",
          category: "visual",
          timestamp: Date.now(),
        },
        {
          type: "engagement",
          category: "visual",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const dashboard = service.getDashboard();
      expect(dashboard.engagementRate).toBeGreaterThan(0);
    });

    it("should get overall statistics", () => {
      const events: AnalyticsEvent[] = [
        {
          type: "search",
          category: "visual",
          timestamp: Date.now(),
          metadata: { query: "art" },
        },
        {
          type: "discovery",
          category: "visual",
          contentId: "art-1",
          timestamp: Date.now(),
        },
        {
          type: "engagement",
          category: "visual",
          timestamp: Date.now(),
        },
      ];

      events.forEach((e) => service.trackEvent(e));

      const stats = service.getOverallStats();
      expect(stats.totalEvents).toBe(3);
      expect(stats.totalSearches).toBe(1);
      expect(stats.totalDiscoveries).toBe(1);
      expect(stats.totalEngagements).toBe(1);
    });
  });

  describe("Integration Tests", () => {
    it("should work together: summary + analytics", () => {
      const summaryEngine = createArtsCultureSummaryEngine();
      const analyticsService = createArtsCultureAnalyticsService();

      // Generate summary
      const summaryRequest: SummaryRequest = {
        id: "art-1",
        type: "artwork",
        title: "Test Art",
        content: "Test",
        tags: ["abstract"],
        engagement: 85,
        quality: 90,
        creatorId: "creator-1",
      };

      const summary = summaryEngine.generateSummary(summaryRequest);

      // Track analytics
      const event: AnalyticsEvent = {
        type: "discovery",
        category: "visual",
        contentId: summary.id,
        timestamp: Date.now(),
      };

      analyticsService.trackEvent(event);

      // Verify
      const stats = analyticsService.getOverallStats();
      expect(stats.totalDiscoveries).toBe(1);

      const summaryStats = summaryEngine.getSummaryStats();
      expect(summaryStats.totalSummaries).toBe(1);
    });
  });
});
