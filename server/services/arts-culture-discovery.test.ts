import { describe, it, expect, beforeEach } from "vitest";
import {
  ArtsCultureTaxonomyService,
  createArtsCultureTaxonomyService,
} from "./arts-culture-taxonomy.service";
import {
  CreativeCreatorRankingService,
  createCreativeCreatorRankingService,
  CreatorMetrics,
} from "./creative-creator-ranking.service";

describe("Arts & Culture Discovery", () => {
  describe("ArtsCultureTaxonomyService", () => {
    let service: ArtsCultureTaxonomyService;

    beforeEach(() => {
      service = createArtsCultureTaxonomyService();
    });

    it("should classify visual art content", () => {
      const result = service.classifyContent(
        "Abstract Oil Painting",
        "A beautiful abstract painting in oil on canvas",
        ["art", "painting", "abstract"]
      );

      expect(result.category).toBe("visual");
      expect(result.type).toBe("painting");
      expect(result.confidence).toBeGreaterThan(0.7);
    });

    it("should classify photography content", () => {
      const result = service.classifyContent(
        "Portrait Photography",
        "Professional portrait photography session",
        ["photography", "portrait"]
      );

      expect(result.category).toBe("visual");
      expect(result.type).toBe("photography");
    });

    it("should classify design content", () => {
      const result = service.classifyContent(
        "UI/UX Design",
        "Modern user interface design for mobile app",
        ["design", "ui", "ux"]
      );

      expect(result.category).toBe("visual");
      expect(result.type).toBe("design");
    });

    it("should classify audio content", () => {
      const result = service.classifyContent(
        "Jazz Album Recording",
        "New jazz album featuring local performers",
        ["music", "jazz", "album", "recording"]
      );

      expect(result.category).toBe("audio");
      expect(result.type).toBe("album");
      expect(result.genre).toBe("jazz");
    });

    it("should classify written content", () => {
      const result = service.classifyContent(
        "Poetry Collection",
        "Collection of contemporary poetry",
        ["poetry", "writing"]
      );

      expect(result.category).toBe("written");
      expect(result.type).toBe("poetry");
    });

    it("should classify creator profile", () => {
      const result = service.classifyContent(
        "Artist Portfolio",
        "Professional artist and painter",
        ["artist", "portfolio"]
      );

      expect(result.category).toBe("creator");
      expect(result.type).toBe("artist");
    });

    it("should detect art style", () => {
      const result = service.classifyContent(
        "Landscape Painting",
        "Beautiful impressionist style landscape painting with impressionism techniques",
        ["impressionism", "landscape", "painting"]
      );

      expect(result.style).toBeDefined();
      expect(["impressionism", "realism", "abstract", "contemporary"]).toContain(result.style);
    });

    it("should detect art medium", () => {
      const result = service.classifyContent(
        "Digital Art",
        "Digital artwork created with Photoshop",
        ["digital", "art"]
      );

      expect(result.medium).toBe("digital");
    });

    it("should generate appropriate tags", () => {
      const result = service.classifyContent(
        "Contemporary Digital Painting",
        "Modern digital painting in contemporary style",
        ["digital", "contemporary", "painting"]
      );

      expect(result.suggestedTags.length).toBeGreaterThan(0);
      expect(result.suggestedTags.some((t) => t.includes("visual"))).toBe(true);
    });

    it("should return all categories", () => {
      const categories = service.getAllCategories();
      expect(categories).toContain("visual");
      expect(categories).toContain("audio");
      expect(categories).toContain("written");
      expect(categories).toContain("creator");
      expect(categories).toContain("collection");
    });

    it("should return all visual art types", () => {
      const types = service.getAllVisualArtTypes();
      expect(types).toContain("painting");
      expect(types).toContain("photography");
      expect(types).toContain("design");
      expect(types).toContain("sculpture");
    });

    it("should return all music genres", () => {
      const genres = service.getAllMusicGenres();
      expect(genres).toContain("classical");
      expect(genres).toContain("jazz");
      expect(genres).toContain("pop");
      expect(genres).toContain("rock");
    });

    it("should return all writing genres", () => {
      const genres = service.getAllWritingGenres();
      expect(genres).toContain("poetry");
      expect(genres).toContain("essay");
      expect(genres).toContain("fiction");
      expect(genres).toContain("non_fiction");
    });
  });

  describe("CreativeCreatorRankingService", () => {
    let service: CreativeCreatorRankingService;

    beforeEach(() => {
      service = createCreativeCreatorRankingService();
    });

    it("should record creator metrics", () => {
      const metrics: CreatorMetrics = {
        creatorId: "artist-1",
        followers: 5000,
        engagement: 85,
        contentQuality: 90,
        consistency: 80,
        growthRate: 15,
        totalWorks: 50,
        averageEngagementPerWork: 100,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const score = service.calculateRankingScore("artist-1");
      expect(score).not.toBeNull();
      expect(score?.creatorId).toBe("artist-1");
    });

    it("should calculate ranking score", () => {
      const metrics: CreatorMetrics = {
        creatorId: "artist-2",
        followers: 10000,
        engagement: 90,
        contentQuality: 95,
        consistency: 85,
        growthRate: 20,
        totalWorks: 100,
        averageEngagementPerWork: 150,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const score = service.calculateRankingScore("artist-2");
      expect(score?.overallScore).toBeGreaterThan(0);
      expect(score?.overallScore).toBeLessThanOrEqual(100);
    });

    it("should assign tier based on score", () => {
      const metrics: CreatorMetrics = {
        creatorId: "artist-3",
        followers: 100000,
        engagement: 95,
        contentQuality: 98,
        consistency: 90,
        growthRate: 25,
        totalWorks: 200,
        averageEngagementPerWork: 200,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const score = service.calculateRankingScore("artist-3");
      expect(score?.tier).toBeDefined();
      expect(["platinum", "gold", "silver", "bronze", "emerging"]).toContain(score?.tier);
    });

    it("should get top creators", () => {
      // Add multiple creators
      for (let i = 1; i <= 5; i++) {
        const metrics: CreatorMetrics = {
          creatorId: `artist-${i}`,
          followers: i * 1000,
          engagement: 50 + i * 10,
          contentQuality: 60 + i * 5,
          consistency: 70 + i * 3,
          growthRate: 10 + i * 2,
          totalWorks: i * 20,
          averageEngagementPerWork: 50 + i * 10,
          lastActiveDate: Date.now(),
        };

        service.recordMetrics(metrics);
      }

      const topCreators = service.getTopCreators(3);
      expect(topCreators.length).toBeLessThanOrEqual(3);
      expect(topCreators[0].rank).toBe(1);
    });

    it("should get creators by tier", () => {
      const metrics: CreatorMetrics = {
        creatorId: "artist-4",
        followers: 50000,
        engagement: 88,
        contentQuality: 92,
        consistency: 85,
        growthRate: 18,
        totalWorks: 150,
        averageEngagementPerWork: 120,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const score = service.calculateRankingScore("artist-4");
      const creatorsByTier = service.getCreatorsByTier(score!.tier);

      expect(creatorsByTier.length).toBeGreaterThan(0);
      expect(creatorsByTier[0].tier).toBe(score?.tier);
    });

    it("should get trending creators", () => {
      // Add creators with high growth
      for (let i = 1; i <= 3; i++) {
        const metrics: CreatorMetrics = {
          creatorId: `trending-${i}`,
          followers: i * 500,
          engagement: 60,
          contentQuality: 75,
          consistency: 70,
          growthRate: 80 + i * 5, // High growth
          totalWorks: i * 10,
          averageEngagementPerWork: 50,
          lastActiveDate: Date.now(),
        };

        service.recordMetrics(metrics);
      }

      const trendingCreators = service.getTrendingCreators(5);
      expect(trendingCreators.length).toBeGreaterThan(0);
      expect(trendingCreators[0].growthScore).toBeGreaterThan(70);
    });

    it("should get similar creators", () => {
      // Add creators with similar metrics
      const baseMetrics: CreatorMetrics = {
        creatorId: "base-artist",
        followers: 5000,
        engagement: 80,
        contentQuality: 85,
        consistency: 80,
        growthRate: 15,
        totalWorks: 50,
        averageEngagementPerWork: 100,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(baseMetrics);

      // Add similar creator
      const similarMetrics: CreatorMetrics = {
        creatorId: "similar-artist",
        followers: 5500,
        engagement: 82,
        contentQuality: 86,
        consistency: 81,
        growthRate: 16,
        totalWorks: 52,
        averageEngagementPerWork: 102,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(similarMetrics);

      const similar = service.getSimilarCreators("base-artist", 5);
      expect(similar.length).toBeGreaterThan(0);
    });

    it("should calculate creator statistics", () => {
      for (let i = 1; i <= 5; i++) {
        const metrics: CreatorMetrics = {
          creatorId: `stat-artist-${i}`,
          followers: i * 2000,
          engagement: 50 + i * 10,
          contentQuality: 60 + i * 8,
          consistency: 70 + i * 5,
          growthRate: 10 + i * 3,
          totalWorks: i * 30,
          averageEngagementPerWork: 60 + i * 10,
          lastActiveDate: Date.now(),
        };

        service.recordMetrics(metrics);
      }

      const stats = service.getCreatorStats();
      expect(stats.totalCreators).toBe(5);
      expect(stats.averageFollowers).toBeGreaterThan(0);
      expect(stats.averageEngagement).toBeGreaterThan(0);
    });

    it("should cache ranking scores", () => {
      const metrics: CreatorMetrics = {
        creatorId: "cache-artist",
        followers: 3000,
        engagement: 75,
        contentQuality: 80,
        consistency: 75,
        growthRate: 12,
        totalWorks: 40,
        averageEngagementPerWork: 80,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const score1 = service.calculateRankingScore("cache-artist");
      const score2 = service.calculateRankingScore("cache-artist");

      expect(score1?.overallScore).toBe(score2?.overallScore);
    });

    it("should clear metrics", () => {
      const metrics: CreatorMetrics = {
        creatorId: "clear-artist",
        followers: 2000,
        engagement: 70,
        contentQuality: 75,
        consistency: 70,
        growthRate: 10,
        totalWorks: 30,
        averageEngagementPerWork: 70,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);
      service.clearMetrics();

      const score = service.calculateRankingScore("clear-artist");
      expect(score).toBeNull();
    });

    it("should export metrics", () => {
      const metrics: CreatorMetrics = {
        creatorId: "export-artist",
        followers: 4000,
        engagement: 80,
        contentQuality: 85,
        consistency: 80,
        growthRate: 15,
        totalWorks: 50,
        averageEngagementPerWork: 100,
        lastActiveDate: Date.now(),
      };

      service.recordMetrics(metrics);

      const exported = service.exportMetrics();
      expect(exported.size).toBeGreaterThan(0);
      expect(exported.has("export-artist")).toBe(true);
    });
  });

  describe("Integration Tests", () => {
    it("should classify and rank arts content together", () => {
      const taxonomyService = createArtsCultureTaxonomyService();
      const rankingService = createCreativeCreatorRankingService();

      // Classify content
      const classification = taxonomyService.classifyContent(
        "Contemporary Digital Art",
        "Modern digital artwork",
        ["digital", "contemporary"]
      );

      expect(classification.category).toBe("visual");

      // Record creator metrics
      const metrics: CreatorMetrics = {
        creatorId: "digital-artist",
        followers: 8000,
        engagement: 87,
        contentQuality: 90,
        consistency: 85,
        growthRate: 18,
        totalWorks: 80,
        averageEngagementPerWork: 110,
        lastActiveDate: Date.now(),
      };

      rankingService.recordMetrics(metrics);

      const score = rankingService.calculateRankingScore("digital-artist");
      expect(score?.overallScore).toBeGreaterThan(0);
    });

    it("should handle multiple content types", () => {
      const taxonomyService = createArtsCultureTaxonomyService();

      const contentTypes = [
        { title: "Oil Painting", desc: "Traditional oil painting", tags: ["painting", "oil"] },
        { title: "Jazz Album", desc: "Jazz music album", tags: ["music", "jazz"] },
        { title: "Poetry Book", desc: "Collection of poems", tags: ["poetry", "writing"] },
        { title: "Artist Profile", desc: "Professional artist and painter", tags: ["artist", "portfolio"] },
      ];

      const results = contentTypes.map((c) =>
        taxonomyService.classifyContent(c.title, c.desc, c.tags)
      );

      expect(results[0].category).toBe("visual");
      expect(results[1].category).toBe("audio");
      expect(results[2].category).toBe("written");
      expect(results[3].category).toBe("creator");
    });
  });

  describe("Performance & Scalability", () => {
    it("should handle large number of creators efficiently", () => {
      const service = createCreativeCreatorRankingService();

      // Add 1000 creators
      for (let i = 0; i < 1000; i++) {
        const metrics: CreatorMetrics = {
          creatorId: `perf-artist-${i}`,
          followers: Math.floor(Math.random() * 100000),
          engagement: Math.floor(Math.random() * 100),
          contentQuality: Math.floor(Math.random() * 100),
          consistency: Math.floor(Math.random() * 100),
          growthRate: Math.floor(Math.random() * 50),
          totalWorks: Math.floor(Math.random() * 500),
          averageEngagementPerWork: Math.floor(Math.random() * 200),
          lastActiveDate: Date.now(),
        };

        service.recordMetrics(metrics);
      }

      const startTime = Date.now();
      const topCreators = service.getTopCreators(20);
      const duration = Date.now() - startTime;

      expect(topCreators.length).toBe(20);
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it("should classify content quickly", () => {
      const service = createArtsCultureTaxonomyService();

      const startTime = Date.now();

      for (let i = 0; i < 100; i++) {
        service.classifyContent(
          `Content ${i}`,
          `Description for content ${i}`,
          ["tag1", "tag2", "tag3"]
        );
      }

      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(500); // Should complete within 500ms
    });
  });
});
