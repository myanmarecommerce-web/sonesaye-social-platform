import { describe, it, expect, beforeEach } from "vitest";
import {
  InterestSignalCollector,
  createInterestSignalCollector,
  UserEvent,
} from "./interest-signal-collector.service";
import {
  PersonalizationEngine,
  createPersonalizationEngine,
  PersonalizationFactors,
} from "./personalization-engine.service";

describe("Interest Signal Collector", () => {
  let collector: InterestSignalCollector;

  beforeEach(() => {
    collector = createInterestSignalCollector(10, 1000);
  });

  it("should collect user events", () => {
    const event: UserEvent = {
      userId: "user-1",
      eventType: "post_view",
      timestamp: Date.now(),
      contentId: "post-1",
    };

    collector.collectEvent(event);

    expect(collector.getPendingEventCount()).toBe(1);
  });

  it("should collect multiple events", () => {
    const events: UserEvent[] = [
      {
        userId: "user-1",
        eventType: "post_view",
        timestamp: Date.now(),
        contentId: "post-1",
      },
      {
        userId: "user-1",
        eventType: "post_like",
        timestamp: Date.now(),
        contentId: "post-1",
      },
    ];

    collector.collectEvents(events);

    expect(collector.getPendingEventCount()).toBe(2);
  });

  it("should track event statistics", () => {
    const events: UserEvent[] = [
      {
        userId: "user-1",
        eventType: "post_view",
        timestamp: Date.now(),
      },
      {
        userId: "user-1",
        eventType: "post_view",
        timestamp: Date.now(),
      },
      {
        userId: "user-1",
        eventType: "post_like",
        timestamp: Date.now(),
      },
    ];

    collector.collectEvents(events);

    const stats = collector.getEventStats();
    expect(stats.post_view).toBe(2);
    expect(stats.post_like).toBe(1);
  });

  it("should track user event counts", () => {
    const events: UserEvent[] = [
      {
        userId: "user-1",
        eventType: "post_view",
        timestamp: Date.now(),
      },
      {
        userId: "user-1",
        eventType: "post_like",
        timestamp: Date.now(),
      },
      {
        userId: "user-2",
        eventType: "post_view",
        timestamp: Date.now(),
      },
    ];

    collector.collectEvents(events);

    expect(collector.getUserEventCount("user-1")).toBe(2);
    expect(collector.getUserEventCount("user-2")).toBe(1);
  });

  it("should get top event types", () => {
    const events: UserEvent[] = [
      { userId: "user-1", eventType: "post_view", timestamp: Date.now() },
      { userId: "user-1", eventType: "post_view", timestamp: Date.now() },
      { userId: "user-1", eventType: "post_like", timestamp: Date.now() },
      { userId: "user-2", eventType: "product_view", timestamp: Date.now() },
    ];

    collector.collectEvents(events);

    const topEvents = collector.getTopEventTypes(3);
    expect(topEvents[0].eventType).toBe("post_view");
    expect(topEvents[0].count).toBe(2);
  });

  it("should get top users", () => {
    const events: UserEvent[] = [
      { userId: "user-1", eventType: "post_view", timestamp: Date.now() },
      { userId: "user-1", eventType: "post_like", timestamp: Date.now() },
      { userId: "user-2", eventType: "post_view", timestamp: Date.now() },
    ];

    collector.collectEvents(events);

    const topUsers = collector.getTopUsers(5);
    expect(topUsers[0].userId).toBe("user-1");
    expect(topUsers[0].eventCount).toBe(2);
  });

  it("should flush events", () => {
    const events: UserEvent[] = Array.from({ length: 5 }, (_, i) => ({
      userId: "user-1",
      eventType: "post_view" as const,
      timestamp: Date.now(),
      contentId: `post-${i}`,
    }));

    collector.collectEvents(events);

    const batch = collector.flush();
    expect(batch).not.toBeNull();
    expect(batch?.batchSize).toBe(5);
    expect(collector.getPendingEventCount()).toBe(0);
  });

  it("should get statistics", () => {
    const events: UserEvent[] = [
      { userId: "user-1", eventType: "post_view", timestamp: Date.now() },
      { userId: "user-1", eventType: "post_like", timestamp: Date.now() },
      { userId: "user-2", eventType: "post_view", timestamp: Date.now() },
    ];

    collector.collectEvents(events);

    const stats = collector.getStatistics();
    expect(stats.totalEvents).toBe(3);
    expect(stats.totalUsers).toBe(2);
    expect(stats.pendingEvents).toBe(3);
  });
});

describe("Personalization Engine", () => {
  let engine: PersonalizationEngine;

  beforeEach(() => {
    engine = createPersonalizationEngine();
  });

  it("should calculate personalization score", () => {
    const factors: PersonalizationFactors = {
      interestScore: 90,
      engagementScore: 80,
      recencyScore: 70,
      popularityScore: 60,
      relationshipScore: 50,
    };

    const score = engine.calculateScore(factors);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("should personalize ranking", () => {
    const factors: PersonalizationFactors = {
      interestScore: 90,
      engagementScore: 80,
      recencyScore: 70,
      popularityScore: 60,
      relationshipScore: 50,
    };

    const result = engine.personalizeRanking("content-1", 50, factors);
    expect(result.contentId).toBe("content-1");
    expect(result.baseRank).toBe(50);
    expect(result.personalizedRank).toBeGreaterThan(0);
    expect(result.confidence).toBeGreaterThan(0);
  });

  it("should rank multiple items", () => {
    const items = [
      {
        id: "content-1",
        baseRank: 50,
        factors: {
          interestScore: 90,
          engagementScore: 80,
          recencyScore: 70,
          popularityScore: 60,
          relationshipScore: 50,
        },
      },
      {
        id: "content-2",
        baseRank: 40,
        factors: {
          interestScore: 70,
          engagementScore: 60,
          recencyScore: 50,
          popularityScore: 40,
          relationshipScore: 30,
        },
      },
    ];

    const ranked = engine.rankItems(items);
    expect(ranked.length).toBe(2);
    expect(ranked[0].personalizedRank).toBeGreaterThanOrEqual(ranked[1].personalizedRank);
  });

  it("should calculate interest score", () => {
    const userInterests = {
      technology: 0.9,
      photography: 0.7,
      music: 0.5,
    };

    const score = engine.calculateInterestScore(userInterests, ["technology", "photography"]);
    expect(score).toBeGreaterThan(70);
  });

  it("should calculate recency score", () => {
    const now = Date.now();

    // 0 days old
    const score1 = engine.calculateRecencyScore(0);
    expect(score1).toBe(100);

    // 7 days old
    const score2 = engine.calculateRecencyScore(7 * 24 * 60 * 60 * 1000);
    expect(score2).toBeLessThan(100);
    expect(score2).toBeGreaterThan(0);
  });

  it("should calculate popularity score", () => {
    const score = engine.calculatePopularityScore(50, 100);
    expect(score).toBe(50);
  });

  it("should calculate relationship score", () => {
    const score1 = engine.calculateRelationshipScore(true, true, true);
    const score2 = engine.calculateRelationshipScore(false, false, false);

    expect(score1).toBeGreaterThan(score2);
  });

  it("should blend rankings", () => {
    const blended = engine.blendRankings(50, 80, 0.7);
    expect(blended).toBeGreaterThan(50);
    expect(blended).toBeLessThan(80);
  });

  it("should apply diversity penalty", () => {
    const original = 80;
    const penalized = engine.applyDiversityPenalty(original, 0.2); // 20% similar
    expect(penalized).toBeLessThan(original);
  });

  it("should get factor importance", () => {
    const importance = engine.getFactorImportance();
    const total = Object.values(importance).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it("should adjust weights", () => {
    const original = engine.getWeights();
    engine.setWeights({
      interest: 0.5,
      engagement: 0.2,
      recency: 0.1,
      popularity: 0.1,
      relationship: 0.1,
    });

    const updated = engine.getWeights();
    expect(updated.interest).toBeGreaterThan(original.interest);
  });

  it("should handle empty content categories", () => {
    const score = engine.calculateInterestScore({}, []);
    expect(score).toBe(50);
  });

  it("should handle zero max engagement", () => {
    const score = engine.calculatePopularityScore(0, 0);
    expect(score).toBe(50);
  });
});

describe("Integration Tests", () => {
  it("should work together: collector + engine", () => {
    const collector = createInterestSignalCollector();
    const engine = createPersonalizationEngine();

    // Collect events
    const events: UserEvent[] = [
      {
        userId: "user-1",
        eventType: "post_view",
        timestamp: Date.now(),
        contentId: "post-1",
        category: "technology",
      },
      {
        userId: "user-1",
        eventType: "post_like",
        timestamp: Date.now(),
        contentId: "post-1",
        category: "technology",
      },
    ];

    collector.collectEvents(events);

    // Get stats
    const stats = collector.getStatistics();
    expect(stats.totalEvents).toBe(2);

    // Personalize ranking
    const factors = {
      interestScore: 85,
      engagementScore: 75,
      recencyScore: 80,
      popularityScore: 70,
      relationshipScore: 60,
    };

    const result = engine.personalizeRanking("post-1", 50, factors);
    expect(result.personalizedRank).toBeGreaterThan(0);
  });
});
