import { describe, it, expect, beforeEach } from "vitest";
import {
  CulturalRecommendationEngine,
  createCulturalRecommendationEngine,
  ContentItem,
} from "./cultural-recommendation.service";
import {
  ArtsCultureSearchAPIService,
  createArtsCultureSearchAPIService,
  SearchResult,
} from "./arts-culture-search-api.service";

describe("Arts & Culture Complete Services", () => {
  describe("CulturalRecommendationEngine", () => {
    let service: CulturalRecommendationEngine;

    beforeEach(() => {
      service = createCulturalRecommendationEngine();
    });

    it("should index content items", () => {
      const item: ContentItem = {
        id: "art-1",
        type: "artwork",
        title: "Abstract Painting",
        category: "visual",
        style: "abstract",
        tags: ["abstract", "modern", "painting"],
        engagement: 85,
        quality: 90,
        createdAt: Date.now(),
      };

      service.indexContent(item);

      const stats = service.getContentStats();
      expect(stats.totalContent).toBe(1);
    });

    it("should get content recommendations", () => {
      // Index multiple items
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Abstract Painting",
          category: "visual",
          style: "abstract",
          tags: ["abstract", "modern"],
          engagement: 85,
          quality: 90,
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          type: "artwork",
          title: "Modern Abstract",
          category: "visual",
          style: "abstract",
          tags: ["abstract", "contemporary"],
          engagement: 80,
          quality: 88,
          createdAt: Date.now(),
        },
        {
          id: "photo-1",
          type: "photography",
          title: "Landscape Photo",
          category: "visual",
          tags: ["landscape", "nature"],
          engagement: 70,
          quality: 85,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const recommendations = service.getContentRecommendations("art-1", 5);
      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations[0].similarity).toBeGreaterThan(0);
    });

    it("should get similar artists", () => {
      // Index items from same creator
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Painting 1",
          category: "visual",
          tags: ["abstract"],
          creatorId: "artist-1",
          engagement: 80,
          quality: 85,
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          type: "artwork",
          title: "Painting 2",
          category: "visual",
          tags: ["abstract"],
          creatorId: "artist-1",
          engagement: 82,
          quality: 87,
          createdAt: Date.now(),
        },
        {
          id: "art-3",
          type: "artwork",
          title: "Painting 3",
          category: "visual",
          tags: ["abstract"],
          creatorId: "artist-2",
          engagement: 81,
          quality: 86,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const similar = service.getSimilarArtists("artist-1", 5);
      expect(similar.length).toBeGreaterThan(0);
    });

    it("should get trending content", () => {
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Popular Art",
          category: "visual",
          tags: ["trending"],
          engagement: 95,
          quality: 90,
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          type: "artwork",
          title: "Less Popular",
          category: "visual",
          tags: ["art"],
          engagement: 40,
          quality: 80,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const trending = service.getTrendingContent(5);
      expect(trending[0].id).toBe("art-1");
    });

    it("should get recommendations by category", () => {
      const items: ContentItem[] = [
        {
          id: "music-1",
          type: "music",
          title: "Jazz Song",
          category: "audio",
          genre: "jazz",
          tags: ["music", "jazz"],
          engagement: 75,
          quality: 85,
          createdAt: Date.now(),
        },
        {
          id: "music-2",
          type: "music",
          title: "Jazz Album",
          category: "audio",
          genre: "jazz",
          tags: ["music", "jazz"],
          engagement: 80,
          quality: 88,
          createdAt: Date.now(),
        },
        {
          id: "poetry-1",
          type: "writing",
          title: "Poem",
          category: "written",
          tags: ["poetry"],
          engagement: 60,
          quality: 80,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const audioRecs = service.getRecommendationsByCategory("audio", 5);
      expect(audioRecs.length).toBe(2);
      expect(audioRecs.every((r) => r.type === "music")).toBe(true);
    });

    it("should get recommendations by tag", () => {
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Modern Art",
          category: "visual",
          tags: ["modern", "contemporary"],
          engagement: 80,
          quality: 85,
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          type: "artwork",
          title: "Contemporary Piece",
          category: "visual",
          tags: ["contemporary", "abstract"],
          engagement: 75,
          quality: 80,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const recs = service.getRecommendationsByTag("contemporary", 5);
      expect(recs.length).toBe(2);
    });

    it("should get personalized recommendations", () => {
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Abstract Art",
          category: "visual",
          tags: ["abstract", "modern"],
          engagement: 85,
          quality: 90,
          createdAt: Date.now(),
        },
        {
          id: "music-1",
          type: "music",
          title: "Jazz",
          category: "audio",
          tags: ["jazz", "music"],
          engagement: 80,
          quality: 85,
          createdAt: Date.now(),
        },
        {
          id: "poetry-1",
          type: "writing",
          title: "Poem",
          category: "written",
          tags: ["poetry"],
          engagement: 60,
          quality: 75,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const personalized = service.getPersonalizedRecommendations(["abstract", "modern"], ["visual"], 5);
      expect(personalized.length).toBeGreaterThan(0);
      expect(personalized[0].id).toBe("art-1");
    });

    it("should calculate content statistics", () => {
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Art",
          category: "visual",
          tags: [],
          engagement: 80,
          quality: 85,
          createdAt: Date.now(),
        },
        {
          id: "music-1",
          type: "music",
          title: "Music",
          category: "audio",
          tags: [],
          engagement: 75,
          quality: 80,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => service.indexContent(item));

      const stats = service.getContentStats();
      expect(stats.totalContent).toBe(2);
      expect(stats.byType["artwork"]).toBe(1);
      expect(stats.byType["music"]).toBe(1);
      expect(stats.averageEngagement).toBe(78);
      expect(stats.averageQuality).toBe(83);
    });
  });

  describe("ArtsCultureSearchAPIService", () => {
    let service: ArtsCultureSearchAPIService;

    beforeEach(() => {
      service = createArtsCultureSearchAPIService();
    });

    it("should index search results", () => {
      const result: SearchResult = {
        id: "art-1",
        title: "Abstract Painting",
        type: "artwork",
        category: "visual",
        engagement: 85,
        quality: 90,
        relevance: 0,
        tags: ["abstract", "modern"],
        createdAt: Date.now(),
      };

      service.indexResult(result);

      const stats = service.getSearchStats();
      expect(stats.totalResults).toBe(1);
    });

    it("should search content by query", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Abstract Painting",
          type: "artwork",
          category: "visual",
          description: "A beautiful abstract painting",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: ["abstract", "modern"],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Landscape Photo",
          type: "photography",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: ["landscape", "nature"],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const searchResults = service.search({ query: "abstract" });
      expect(searchResults.length).toBeGreaterThan(0);
      expect(searchResults[0].title).toContain("Abstract");
    });

    it("should search by region", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Myanmar Art",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: ["myanmar", "traditional"],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Thai Art",
          type: "artwork",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: ["thailand", "traditional"],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const myanmar = service.searchByRegion("myanmar", 5);
      expect(myanmar.length).toBe(1);
      expect(myanmar[0].id).toBe("art-1");
    });

    it("should search by type", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Painting",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
        {
          id: "photo-1",
          title: "Photo",
          type: "photography",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const artworks = service.searchByType("artwork", 5);
      expect(artworks.length).toBe(1);
      expect(artworks[0].type).toBe("artwork");
    });

    it("should search trending content", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Trending Art",
          type: "artwork",
          category: "visual",
          engagement: 95,
          quality: 90,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Less Popular",
          type: "artwork",
          category: "visual",
          engagement: 40,
          quality: 80,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const trending = service.searchTrending(5);
      expect(trending[0].id).toBe("art-1");
    });

    it("should search recent content", () => {
      const now = Date.now();
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Recent Art",
          type: "artwork",
          category: "visual",
          engagement: 80,
          quality: 85,
          relevance: 0,
          tags: [],
          createdAt: now,
        },
        {
          id: "art-2",
          title: "Old Art",
          type: "artwork",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: [],
          createdAt: now - 30 * 24 * 60 * 60 * 1000, // 30 days ago
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const recent = service.searchRecent(7, 5);
      expect(recent.length).toBe(1);
      expect(recent[0].id).toBe("art-1");
    });

    it("should search by tag", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Abstract Art",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: ["abstract", "modern"],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Landscape",
          type: "artwork",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: ["landscape"],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const abstract = service.searchByTag("abstract", 5);
      expect(abstract.length).toBe(1);
      expect(abstract[0].id).toBe("art-1");
    });

    it("should search by quality", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "High Quality",
          type: "artwork",
          category: "visual",
          engagement: 80,
          quality: 95,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Medium Quality",
          type: "artwork",
          category: "visual",
          engagement: 75,
          quality: 70,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const highQuality = service.searchByQuality(90, 5);
      expect(highQuality.length).toBe(1);
      expect(highQuality[0].id).toBe("art-1");
    });

    it("should perform advanced search", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Myanmar Abstract",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: ["abstract", "myanmar"],
          createdAt: Date.now(),
        },
        {
          id: "photo-1",
          title: "Myanmar Photo",
          type: "photography",
          category: "visual",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: ["photography", "myanmar"],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const advanced = service.advancedSearch(
        {
          types: ["artwork"],
          tags: ["abstract"],
          region: "myanmar",
        },
        5
      );

      expect(advanced.length).toBe(1);
      expect(advanced[0].id).toBe("art-1");
    });

    it("should get search suggestions", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Abstract Art",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: ["abstract", "modern"],
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          title: "Abstract Painting",
          type: "artwork",
          category: "visual",
          engagement: 80,
          quality: 88,
          relevance: 0,
          tags: ["abstract"],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const suggestions = service.getSearchSuggestions("abstract", 5);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some((s) => s.includes("abstract"))).toBe(true);
    });

    it("should calculate search statistics", () => {
      const results: SearchResult[] = [
        {
          id: "art-1",
          title: "Art",
          type: "artwork",
          category: "visual",
          engagement: 85,
          quality: 90,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
        {
          id: "music-1",
          title: "Music",
          type: "music",
          category: "audio",
          engagement: 75,
          quality: 80,
          relevance: 0,
          tags: [],
          createdAt: Date.now(),
        },
      ];

      results.forEach((r) => service.indexResult(r));

      const stats = service.getSearchStats();
      expect(stats.totalResults).toBe(2);
      expect(stats.byType["artwork"]).toBe(1);
      expect(stats.byType["music"]).toBe(1);
      expect(stats.averageEngagement).toBeCloseTo(80, 0);
      expect(stats.averageQuality).toBeCloseTo(85, 0);
    });
  });

  describe("Integration Tests", () => {
    it("should work together: recommendation + search", () => {
      const recEngine = createCulturalRecommendationEngine();
      const searchEngine = createArtsCultureSearchAPIService();

      // Index content in both
      const items: ContentItem[] = [
        {
          id: "art-1",
          type: "artwork",
          title: "Abstract Painting",
          category: "visual",
          style: "abstract",
          tags: ["abstract", "modern"],
          engagement: 85,
          quality: 90,
          createdAt: Date.now(),
        },
        {
          id: "art-2",
          type: "artwork",
          title: "Modern Abstract",
          category: "visual",
          style: "abstract",
          tags: ["abstract", "contemporary"],
          engagement: 80,
          quality: 88,
          createdAt: Date.now(),
        },
      ];

      items.forEach((item) => {
        recEngine.indexContent(item);
        searchEngine.indexResult({
          ...item,
          relevance: 0,
          description: `A ${item.style} ${item.type}`,
        });
      });

      // Search and get recommendations
      const searchResults = searchEngine.search({ query: "abstract" });
      expect(searchResults.length).toBeGreaterThan(0);

      const recommendations = recEngine.getContentRecommendations(searchResults[0].id, 5);
      expect(recommendations.length).toBeGreaterThan(0);
    });
  });
});
