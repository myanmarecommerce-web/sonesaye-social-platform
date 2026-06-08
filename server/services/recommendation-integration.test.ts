import { describe, it, expect, beforeEach } from "vitest";
import {
  RecommendationProfileService,
  createRecommendationProfileService,
} from "./recommendation-profile.service";
import {
  FeedRecommendationEngine,
  createFeedRecommendationEngine,
  FeedItem,
} from "./feed-recommendation-engine.service";

describe("Recommendation Profile Service", () => {
  let service: RecommendationProfileService;

  beforeEach(() => {
    service = createRecommendationProfileService();
  });

  it("should generate recommendation profile", () => {
    const profile = service.generateProfile(
      "user-1",
      { technology: 0.9, photography: 0.7 },
      { tech_posts: 0.8, photo_posts: 0.6 },
      { creator_1: 0.85, creator_2: 0.75 },
      { product_1: 0.8, product_2: 0.7 },
      { group_1: 0.75, group_2: 0.65 },
      { page_1: 0.7, page_2: 0.6 },
      { art_1: 0.8, art_2: 0.7 }
    );

    expect(profile.userId).toBe("user-1");
    expect(profile.interests.length).toBeGreaterThan(0);
    expect(profile.creators.length).toBeGreaterThan(0);
  });

  it("should identify cold start users", () => {
    const profile = service.generateProfile(
      "user-1",
      { technology: 0.5 },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    expect(profile.coldStart).toBe(true);
  });

  it("should identify warm start users", () => {
    const profile = service.generateProfile(
      "user-1",
      {
        technology: 0.9,
        photography: 0.8,
        music: 0.7,
        business: 0.6,
        arts: 0.5,
      },
      { tech: 0.8, photo: 0.7, music: 0.6, business: 0.5, arts: 0.4 },
      { creator1: 0.9, creator2: 0.8 },
      { product1: 0.85 },
      { group1: 0.8 },
      { page1: 0.75 },
      { art1: 0.8 }
    );

    expect(profile.coldStart).toBe(false);
  });

  it("should get top recommendations", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9, photography: 0.7, music: 0.5 },
      {},
      { creator_1: 0.85, creator_2: 0.75, creator_3: 0.65 },
      {},
      {},
      {},
      {}
    );

    const topCreators = service.getTopRecommendations("user-1", "creators", 2);
    expect(topCreators.length).toBe(2);
    expect(topCreators[0].score).toBeGreaterThanOrEqual(topCreators[1].score);
  });

  it("should get all top recommendations", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9 },
      {},
      { creator_1: 0.85 },
      { product_1: 0.8 },
      { group_1: 0.75 },
      { page_1: 0.7 },
      { art_1: 0.8 }
    );

    const allRecommendations = service.getAllTopRecommendations("user-1", 5);
    expect(allRecommendations.interests).toBeDefined();
    expect(allRecommendations.creators).toBeDefined();
    expect(allRecommendations.products).toBeDefined();
  });

  it("should get cold start recommendations", () => {
    const recommendations = service.getColdStartRecommendations("interests", 5);
    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0].score).toBeGreaterThan(0);
  });

  it("should update profile", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9 },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    const updated = service.updateProfile("user-1", {
      interests: [
        { category: "photography", score: 95, confidence: 90, recency: 0 },
      ],
    });

    expect(updated?.interests[0].category).toBe("photography");
  });

  it("should get profile statistics", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9, photography: 0.7, music: 0.6, business: 0.5, arts: 0.4 },
      {},
      { creator_1: 0.85 },
      { product_1: 0.8 },
      { group_1: 0.75 },
      { page_1: 0.7 },
      { art_1: 0.8 }
    );

    const stats = service.getProfileStats("user-1");
    expect(stats?.totalRecommendations).toBeGreaterThan(0);
    expect(stats?.avgScore).toBeGreaterThan(0);
    expect(stats?.coldStart).toBe(false);
  });

  it("should export profile", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9 },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    const exported = service.exportProfile("user-1");
    expect(exported?.userId).toBe("user-1");
    expect(exported?.interests.length).toBeGreaterThan(0);
  });

  it("should delete profile", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9 },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    const deleted = service.deleteProfile("user-1");
    expect(deleted).toBe(true);

    const profile = service.getProfile("user-1");
    expect(profile).toBeNull();
  });

  it("should get statistics", () => {
    service.generateProfile(
      "user-1",
      { technology: 0.9 },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    service.generateProfile(
      "user-2",
      {
        technology: 0.9,
        photography: 0.8,
        music: 0.7,
        business: 0.6,
        arts: 0.5,
      },
      {},
      {},
      {},
      {},
      {},
      {}
    );

    const stats = service.getStatistics();
    expect(stats.totalProfiles).toBe(2);
    expect(stats.coldStartProfiles).toBe(1);
    expect(stats.warmStartProfiles).toBe(1);
  });
});

describe("Feed Recommendation Engine", () => {
  let engine: FeedRecommendationEngine;

  beforeEach(() => {
    engine = createFeedRecommendationEngine();
  });

  it("should personalize feed", () => {
    const items: FeedItem[] = [
      {
        id: "post-1",
        authorId: "author-1",
        content: "Tech post",
        category: "technology",
        engagement: 5,
        createdAt: Date.now(),
        baseRank: 80,
      },
      {
        id: "post-2",
        authorId: "author-2",
        content: "Photo post",
        category: "photography",
        engagement: 3,
        createdAt: Date.now() - 24 * 60 * 60 * 1000,
        baseRank: 60,
      },
    ];

    const personalized = engine.personalizeFeed(items, { technology: 0.9, photography: 0.5 }, {});

    expect(personalized.length).toBe(2);
    expect(personalized[0].personalizedScore).toBeGreaterThanOrEqual(personalized[1].personalizedScore);
  });

  it("should apply diversity filter", () => {
    const items = [
      {
        id: "post-1",
        authorId: "author-1",
        content: "Tech post 1",
        category: "technology",
        engagement: 5,
        createdAt: Date.now(),
        baseRank: 80,
        personalizedRank: 85,
        personalizedScore: 85,
        factors: { relevance: 90, engagement: 80, recency: 100, personalization: 80 },
      },
      {
        id: "post-2",
        authorId: "author-1",
        content: "Tech post 2",
        category: "technology",
        engagement: 4,
        createdAt: Date.now(),
        baseRank: 75,
        personalizedRank: 80,
        personalizedScore: 80,
        factors: { relevance: 85, engagement: 75, recency: 100, personalization: 75 },
      },
      {
        id: "post-3",
        authorId: "author-1",
        content: "Tech post 3",
        category: "technology",
        engagement: 3,
        createdAt: Date.now(),
        baseRank: 70,
        personalizedRank: 75,
        personalizedScore: 75,
        factors: { relevance: 80, engagement: 70, recency: 100, personalization: 70 },
      },
      {
        id: "post-4",
        authorId: "author-1",
        content: "Tech post 4",
        category: "technology",
        engagement: 2,
        createdAt: Date.now(),
        baseRank: 65,
        personalizedRank: 70,
        personalizedScore: 70,
        factors: { relevance: 75, engagement: 65, recency: 100, personalization: 65 },
      },
    ];

    const filtered = engine.applyDiversityFilter(items, 3);
    expect(filtered.length).toBe(3);
  });

  it("should apply author diversity filter", () => {
    const items = [
      {
        id: "post-1",
        authorId: "author-1",
        content: "Post 1",
        category: "technology",
        engagement: 5,
        createdAt: Date.now(),
        baseRank: 80,
        personalizedRank: 85,
        personalizedScore: 85,
        factors: { relevance: 90, engagement: 80, recency: 100, personalization: 80 },
      },
      {
        id: "post-2",
        authorId: "author-1",
        content: "Post 2",
        category: "technology",
        engagement: 4,
        createdAt: Date.now(),
        baseRank: 75,
        personalizedRank: 80,
        personalizedScore: 80,
        factors: { relevance: 85, engagement: 75, recency: 100, personalization: 75 },
      },
      {
        id: "post-3",
        authorId: "author-1",
        content: "Post 3",
        category: "technology",
        engagement: 3,
        createdAt: Date.now(),
        baseRank: 70,
        personalizedRank: 75,
        personalizedScore: 75,
        factors: { relevance: 80, engagement: 70, recency: 100, personalization: 70 },
      },
    ];

    const filtered = engine.applyAuthorDiversityFilter(items, 2);
    expect(filtered.length).toBe(2);
  });

  it("should get feed statistics", () => {
    const items = [
      {
        id: "post-1",
        authorId: "author-1",
        content: "Tech post",
        category: "technology",
        engagement: 5,
        createdAt: Date.now(),
        baseRank: 80,
        personalizedRank: 85,
        personalizedScore: 85,
        factors: { relevance: 90, engagement: 80, recency: 100, personalization: 80 },
      },
      {
        id: "post-2",
        authorId: "author-2",
        content: "Photo post",
        category: "photography",
        engagement: 3,
        createdAt: Date.now(),
        baseRank: 60,
        personalizedRank: 65,
        personalizedScore: 65,
        factors: { relevance: 70, engagement: 60, recency: 100, personalization: 60 },
      },
    ];

    const stats = engine.getFeedStats(items);
    expect(stats.avgScore).toBeGreaterThan(0);
    expect(stats.topCategory).toBe("technology");
    expect(stats.scoreDistribution["80-100"]).toBeGreaterThan(0);
  });
});

describe("Integration Tests", () => {
  it("should work together: profile + feed engine", () => {
    const profileService = createRecommendationProfileService();
    const feedEngine = createFeedRecommendationEngine();

    // Generate profile
    const profile = profileService.generateProfile(
      "user-1",
      { technology: 0.9, photography: 0.5, music: 0.6, business: 0.4, arts: 0.3 },
      { tech_posts: 0.8 },
      { creator1: 0.8 },
      { product1: 0.7 },
      { group1: 0.6 },
      { page1: 0.5 },
      { art1: 0.4 }
    );

    expect(profile.coldStart).toBe(false);

    // Personalize feed
    const feedItems: FeedItem[] = [
      {
        id: "post-1",
        authorId: "author-1",
        content: "Tech post",
        category: "technology",
        engagement: 5,
        createdAt: Date.now(),
        baseRank: 80,
      },
    ];

    const personalized = feedEngine.personalizeFeed(
      feedItems,
      { technology: 0.9, photography: 0.5 },
      { tech_posts: 0.8 }
    );

    expect(personalized.length).toBe(1);
    expect(personalized[0].personalizedScore).toBeGreaterThan(0);
  });
});
