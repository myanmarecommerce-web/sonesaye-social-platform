import { describe, it, expect, beforeEach } from "vitest";
import {
  UserInterestGraphService,
  createUserInterestGraphService,
  InterestSignal,
} from "./user-interest-graph.service";

describe("User Interest Graph Service", () => {
  let service: UserInterestGraphService;

  beforeEach(() => {
    service = createUserInterestGraphService();
  });

  it("should add interest signals", () => {
    const signal: InterestSignal = {
      userId: "user-1",
      category: "technology",
      weight: 0.8,
      timestamp: Date.now(),
      source: "feed",
    };

    service.addSignal(signal);

    const profile = service.getUserProfile("user-1");
    expect(profile).not.toBeNull();
    expect(profile?.interests.get("technology")).toBeCloseTo(0.8, 1);
  });

  it("should accumulate interest weights", () => {
    const now = Date.now();

    const signal1: InterestSignal = {
      userId: "user-1",
      category: "technology",
      weight: 0.5,
      timestamp: now,
      source: "feed",
    };

    const signal2: InterestSignal = {
      userId: "user-1",
      category: "technology",
      weight: 0.3,
      timestamp: now + 1000,
      source: "search",
    };

    service.addSignal(signal1);
    service.addSignal(signal2);

    const profile = service.getUserProfile("user-1");
    expect(profile?.interests.get("technology")).toBeGreaterThan(0.5);
  });

  it("should get user interests sorted by weight", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.9,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "photography",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "music",
        weight: 0.5,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const interests = service.getUserInterests("user-1", 10);
    expect(interests.length).toBe(3);
    expect(interests[0].category).toBe("technology");
    expect(interests[1].category).toBe("photography");
    expect(interests[2].category).toBe("music");
  });

  it("should get top interests across all users", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-2",
        category: "technology",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-3",
        category: "photography",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const topInterests = service.getTopInterests(5);
    expect(topInterests.length).toBeGreaterThan(0);
    expect(topInterests[0].category).toBe("technology");
    expect(topInterests[0].userCount).toBe(2);
  });

  it("should calculate interest trends", () => {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.3,
        timestamp: dayAgo,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "technology",
        weight: 0.5,
        timestamp: dayAgo + 12 * 60 * 60 * 1000,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const trends = service.getInterestTrends("user-1", 2);
    expect(trends.length).toBeGreaterThan(0);
    expect(trends[0].trend).toBeGreaterThan(0); // Upward trend
  });

  it("should find similar users", () => {
    const now = Date.now();

    // User 1 interests
    const user1Signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "photography",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
    ];

    // User 2 interests (similar to user 1)
    const user2Signals: InterestSignal[] = [
      {
        userId: "user-2",
        category: "technology",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-2",
        category: "photography",
        weight: 0.65,
        timestamp: now,
        source: "feed",
      },
    ];

    // User 3 interests (different)
    const user3Signals: InterestSignal[] = [
      {
        userId: "user-3",
        category: "music",
        weight: 0.9,
        timestamp: now,
        source: "feed",
      },
    ];

    [...user1Signals, ...user2Signals, ...user3Signals].forEach((s) => service.addSignal(s));

    const similar = service.getSimilarUsers("user-1", 5);
    expect(similar.length).toBeGreaterThan(0);
    expect(similar[0].userId).toBe("user-2");
  });

  it("should get users by category", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-2",
        category: "technology",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-3",
        category: "photography",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const techUsers = service.getUsersByCategory("technology", 5);
    expect(techUsers.length).toBe(2);
    expect(techUsers[0].userId).toBe("user-1");
  });

  it("should reset user interests", () => {
    const signal: InterestSignal = {
      userId: "user-1",
      category: "technology",
      weight: 0.8,
      timestamp: Date.now(),
      source: "feed",
    };

    service.addSignal(signal);
    let profile = service.getUserProfile("user-1");
    expect(profile).not.toBeNull();

    service.resetUserInterests("user-1");
    profile = service.getUserProfile("user-1");
    expect(profile).toBeNull();
  });

  it("should export user profile", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "photography",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const exported = service.exportUserProfile("user-1");
    expect(exported).not.toBeNull();
    expect(exported?.interests.technology).toBeCloseTo(0.8, 1);
    expect(exported?.interests.photography).toBeCloseTo(0.6, 1);
    expect(exported?.totalSignals).toBe(2);
  });

  it("should calculate statistics", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "photography",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-2",
        category: "music",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const stats = service.getStatistics();
    expect(stats.totalUsers).toBe(2);
    expect(stats.totalSignals).toBe(3);
    expect(stats.totalCategories).toBe(3);
    expect(stats.avgInterestsPerUser).toBeGreaterThan(1);
  });

  it("should track engagement score", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.8,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "photography",
        weight: 0.7,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "music",
        weight: 0.6,
        timestamp: now,
        source: "feed",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const profile = service.getUserProfile("user-1");
    expect(profile?.engagementScore).toBeGreaterThan(0);
    expect(profile?.engagementScore).toBeLessThanOrEqual(100);
  });

  it("should handle multiple sources", () => {
    const now = Date.now();

    const signals: InterestSignal[] = [
      {
        userId: "user-1",
        category: "technology",
        weight: 0.5,
        timestamp: now,
        source: "feed",
      },
      {
        userId: "user-1",
        category: "technology",
        weight: 0.3,
        timestamp: now + 1000,
        source: "search",
      },
      {
        userId: "user-1",
        category: "technology",
        weight: 0.2,
        timestamp: now + 2000,
        source: "marketplace",
      },
    ];

    signals.forEach((s) => service.addSignal(s));

    const profile = service.getUserProfile("user-1");
    expect(profile?.interests.get("technology")).toBeGreaterThan(0.5);
  });
});
