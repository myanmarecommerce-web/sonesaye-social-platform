import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import { SearchRetrievalService } from '../services/search-retrieval.service';
import { SearchRankingService } from '../services/search-ranking.service';
import { AIResponseGeneratorService } from '../services/ai-response-generator.service';
import { db } from '../db';
import { searchSuggestions, searchAnalytics } from '../../drizzle/schema-ai-search';
import { eq, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export const askSoneSayeRouter = router({
  /**
   * Global search across all content types
   */
  search: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        contentTypes: z.array(z.string()).optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const startTime = Date.now();

      const result = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: input.contentTypes,
        limit: input.limit,
        offset: input.offset,
      });

      return {
        results: result.results,
        total: result.total,
        responseTime: result.responseTime,
        timestamp: new Date(),
      };
    }),

  /**
   * Ask Sonesaye - AI-powered search with natural language responses
   */
  ask: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        contentTypes: z.array(z.string()).optional(),
      })
    )
    .query(async ({ input }) => {
      const startTime = Date.now();

      // Search for relevant content
      const searchResult = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: input.contentTypes,
        limit: 20,
      });

      // Generate AI response
      const aiResponse = await AIResponseGeneratorService.generateResponse(input.query, {
        query: input.query,
        results: searchResult.results,
        totalResults: searchResult.total,
        responseTime: searchResult.responseTime,
        contentTypes: input.contentTypes || [],
      });

      const responseTime = Date.now() - startTime;

      // Validate response
      const validation = AIResponseGeneratorService.validateResponse(aiResponse);

      return {
        ...aiResponse,
        searchResults: searchResult.results.slice(0, 5),
        totalResults: searchResult.total,
        responseTime,
        valid: validation.valid,
        timestamp: new Date(),
      };
    }),

  /**
   * Search suggestions and autocomplete
   */
  suggestions: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(100),
        limit: z.number().min(1).max(20).default(10),
      })
    )
    .query(async ({ input }) => {
      // Get prefix matches
      const prefixMatches = await SearchRetrievalService.prefixSearch(input.query, input.limit);

      // Get trending suggestions
      const [trendingSuggestions] = await db
        .select()
        .from(searchSuggestions)
        .where(eq(searchSuggestions.trending, true))
        .orderBy(desc(searchSuggestions.frequency))
        .limit(input.limit);

      return {
        suggestions: prefixMatches,
        trending: trendingSuggestions ? [trendingSuggestions.query] : [],
      };
    }),

  /**
   * Get trending searches
   */
  trending: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(10),
        timeframe: z.enum(['1h', '24h', '7d', '30d']).default('24h'),
      })
    )
    .query(async ({ input }) => {
      const trendingQueries = await db
        .select()
        .from(searchSuggestions)
        .where(eq(searchSuggestions.trending, true))
        .orderBy(desc(searchSuggestions.frequency))
        .limit(input.limit);

      return {
        trending: trendingQueries.map((q: any) => ({
          query: q.query,
          frequency: q.frequency,
        })),
        timeframe: input.timeframe,
      };
    }),

  /**
   * Get search analytics
   */
  analytics: protectedProcedure
    .input(
      z.object({
        days: z.number().min(1).max(90).default(7),
      })
    )
    .query(async ({ input }) => {
      // Get analytics data
      const analyticsData = await db
        .select()
        .from(searchAnalytics)
        .orderBy(desc(searchAnalytics.date))
        .limit(input.days);

      return {
        analytics: analyticsData.map((a: any) => ({
          date: a.date,
          totalQueries: a.totalQueries,
          uniqueUsers: a.uniqueUsers,
          averageResponseTime: a.averageResponseTime,
          clickThroughRate: a.clickThroughRate,
        })),
        period: `${input.days} days`,
      };
    }),

  /**
   * Product search
   */
  searchProducts: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const result = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: ['product'],
        limit: input.limit,
        offset: input.offset,
      });

      return {
        products: result.results,
        total: result.total,
        responseTime: result.responseTime,
      };
    }),

  /**
   * Post search
   */
  searchPosts: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const result = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: ['post'],
        limit: input.limit,
        offset: input.offset,
      });

      return {
        posts: result.results,
        total: result.total,
        responseTime: result.responseTime,
      };
    }),

  /**
   * Group search
   */
  searchGroups: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const result = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: ['group'],
        limit: input.limit,
        offset: input.offset,
      });

      return {
        groups: result.results,
        total: result.total,
        responseTime: result.responseTime,
      };
    }),

  /**
   * Video search
   */
  searchVideos: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const result = await SearchRetrievalService.keywordSearch({
        query: input.query,
        contentTypes: ['video'],
        limit: input.limit,
        offset: input.offset,
      });

      return {
        videos: result.results,
        total: result.total,
        responseTime: result.responseTime,
      };
    }),

  /**
   * Get related content
   */
  getRelated: publicProcedure
    .input(
      z.object({
        contentType: z.string(),
        contentId: z.string().uuid(),
        limit: z.number().min(1).max(20).default(5),
      })
    )
    .query(async ({ input }) => {
      const related = await SearchRetrievalService.getRelatedContent(
        input.contentType,
        input.contentId,
        input.limit
      );

      return {
        related,
        count: related.length,
      };
    }),

  /**
   * Fuzzy search for typo tolerance
   */
  fuzzySearch: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(500),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ input }) => {
      const results = await SearchRetrievalService.fuzzySearch({
        query: input.query,
        limit: input.limit,
      });

      return {
        results,
        count: results.length,
      };
    }),

  /**
   * Get search index health
   */
  indexHealth: protectedProcedure.query(async () => {
    const stats = await db.execute(
      'SELECT COUNT(*) as total FROM search_index'
    );

    return {
      status: 'healthy',
      totalDocuments: stats[0]?.total || 0,
      lastUpdated: new Date(),
    };
  }),
});
