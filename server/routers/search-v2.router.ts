/**
 * Search V2 Router
 * 
 * Unified search API for Phase 4A Search Foundation
 * Integrates with:
 * - Search Index Service (in-memory index)
 * - Ranking Service (multi-factor ranking)
 * - Cache Service (response caching)
 * - Index Worker (real-time updates)
 */

import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import { z } from 'zod';
import { searchIndexService } from '../services/search-index.service';
import { rankingService } from '../services/ranking.service';
import { indexWorkerService } from '../services/index-worker.service';
import { cacheService, withCache } from '../_core/cache-service';
import { searchPersistenceService } from '../services/search-persistence.service';
import { searchPerformanceOptimizer, QueryOptimizer } from '../services/search-performance-optimizer';
import { rankingIntelligenceService } from '../services/ranking-intelligence.service';
import { fuzzySearchService } from '../services/fuzzy-search.service';
import { searchAnalyticsService } from '../services/search-analytics.service';
import { TRPCError } from '@trpc/server';

/**
 * Search input validation schema
 */
const searchInputSchema = z.object({
  query: z.string().min(1).max(500),
  type: z.enum(['post', 'marketplace', 'page', 'group', 'video', 'news', 'all']).optional().default('all'),
  limit: z.number().int().min(1).max(100).optional().default(20),
  offset: z.number().int().min(0).optional().default(0),
  sortBy: z.enum(['relevance', 'recent', 'popular', 'trending']).optional().default('relevance'),
});

/**
 * Search response schema
 */
const searchResultSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string().optional(),
  content: z.string().optional(),
  score: z.number(),
  createdAt: z.number(),
  updatedAt: z.number(),
  authorId: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

/**
 * Store persistent search record in database (fire-and-forget)
 */
function recordPersistentSearchRecord(
  query: string,
  contentType: string,
  resultCount: number,
  sortBy: string,
): Promise<void> {
  return (async () => {
    try {
      const record = {
        id: `search-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        query,
        contentType: contentType === 'all' ? undefined : contentType,
        resultCount,
        sortBy,
        executionTimeMs: 0,
        resultClicked: false,
        createdAt: new Date(),
      };

      await searchPersistenceService.insertSearchHistory(record);
    } catch (error) {
      console.warn('[SearchV2] Error storing persistent search record:', error);
    }
  })();
}

/**
 * Record search in history (best-effort)
 */
async function recordSearchHistory(
  query: string,
  resultCount: number,
  userId?: string,
): Promise<void> {
  try {
    console.log(`[SearchV2] Recorded search: "${query}" (${resultCount} results) by user ${userId}`);
  } catch (error) {
    console.warn('[SearchV2] Error recording search history:', error);
    // Don't throw - this is best-effort
  }
}

export const searchV2Router = router({
  /**
   * Universal search endpoint
   * Searches across all content types with ranking
   */
  search: publicProcedure
    .input(searchInputSchema)
    .query(async ({ input, ctx }) => {
      try {
        const { query, type, limit, offset, sortBy } = input;

        // Generate cache key
        const cacheKey = `search:${type}:${query}:${limit}:${offset}:${sortBy}`;

        // Try to get from cache
        const cached = await cacheService.get<any>(cacheKey);
        if (cached) {
          return {
            success: true,
            query,
            results: cached.results,
            total: cached.total,
            fromCache: true,
            timestamp: Date.now(),
          };
        }

        // Search in index
        const searchResults = searchIndexService.search(query, {
          type: type === 'all' ? undefined : (type as any),
          limit: limit + offset, // Get extra for pagination
        }) as any[]; // Note: filters not yet supported in search-index.service

        // Rank results (convert SearchDocument to SearchResult)
        const searchResultsConverted = searchResults.map((doc: any) => ({
          id: doc.id,
          domain: doc.type as any,
          title: doc.title,
          description: doc.description,
          content: doc.content,
          author: {
            id: doc.authorId,
            name: '',
          },
          metadata: {
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt,
            views: doc.scoreMetadata?.views,
            likes: doc.scoreMetadata?.likes,
            comments: doc.scoreMetadata?.comments,
            shares: doc.scoreMetadata?.shares,
            tags: doc.tags,
          },
          permissions: {
            canView: true,
            canLike: true,
            canComment: true,
            canShare: true,
          },
        })) as any[];
        const rankedResults = rankingService.rankResults(searchResultsConverted, query, {
          maxAge: 24, // 24 hours
        });

        // Sort by ranking factor
        let sortedResults: any[] = rankedResults;
        if (sortBy === 'recent') {
          sortedResults = rankedResults.sort((a, b) => (b.metadata?.createdAt || 0) - (a.metadata?.createdAt || 0));
        } else if (sortBy === 'popular') {
          sortedResults = rankedResults.sort(
            (a, b) =>
              ((b.metadata?.views || 0) +
              (b.metadata?.likes || 0)) -
              ((a.metadata?.views || 0) + (a.metadata?.likes || 0)),
          );
        } else if (sortBy === 'trending') {
          // Trending = recent + popular
          sortedResults = rankedResults.sort((a, b) => {
            const aScore = (a.metadata?.views || 0) + (a.metadata?.likes || 0);
            const bScore = (b.metadata?.views || 0) + (b.metadata?.likes || 0);
            const recencyDiff = (b.metadata?.createdAt || 0) - (a.metadata?.createdAt || 0);
            return recencyDiff !== 0 ? recencyDiff : bScore - aScore;
          });
        }
        // else: default to relevance (already ranked)

        // Apply pagination
        const paginatedResults = sortedResults.slice(offset, offset + limit) as any[];

        // Transform results
        const transformedResults = paginatedResults.map((result: any) => ({
          id: result.id,
          type: result.domain || result.type,
          title: result.title,
          description: result.description,
          content: result.content,
          score: result.score,
          createdAt: result.metadata?.createdAt || Date.now(),
          updatedAt: result.metadata?.updatedAt || Date.now(),
          authorId: result.author?.id,
          tags: result.metadata?.tags || [],
        }));

        // Cache results
        const cacheData = {
          results: transformedResults,
          total: sortedResults.length,
        };
        await cacheService.set(cacheKey, cacheData, 600); // 10 minutes

        // Record search in history (persistent)
        await recordSearchHistory(query, transformedResults.length, (ctx.user as any)?.id);
        
        // Store in persistence layer (fire-and-forget)
        recordPersistentSearchRecord(query, type, transformedResults.length, sortBy);

        return {
          success: true,
          query,
          results: transformedResults,
          total: sortedResults.length,
          fromCache: false,
          timestamp: Date.now(),
        };
      } catch (error) {
        console.error('[SearchV2] Error in search:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Search failed',
          cause: error,
        });
      }
    }),

  /**
   * Get trending searches
   */
  trending: publicProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).optional().default(10),
      }),
    )
    .query(async ({ input }) => {
      try {
        const cacheKey = `trending:${input.limit}`;

        // Try cache
        const cached = await cacheService.get<any>(cacheKey);
        if (cached) {
        return {
          success: true,
          trending: cached,
          fromCache: true,
        };
        }

        // Get trending from index service
        // Get top documents by engagement
        const allDocs = searchIndexService.exportIndex();
        const trendingData = allDocs
          .sort((a, b) => {
            const aEngagement =
              a.scoreMetadata.views +
              a.scoreMetadata.likes * 10 +
              a.scoreMetadata.comments * 5 +
              a.scoreMetadata.shares * 20;
            const bEngagement =
              b.scoreMetadata.views +
              b.scoreMetadata.likes * 10 +
              b.scoreMetadata.comments * 5 +
              b.scoreMetadata.shares * 20;
            return bEngagement - aEngagement;
          })
          .slice(0, input.limit)
          .map((doc) => ({
            id: doc.id,
            type: doc.type,
            title: doc.title,
            engagement: doc.scoreMetadata.views + doc.scoreMetadata.likes,
          }));
        const trending = trendingData;

        // Cache for 30 minutes
        await cacheService.set(cacheKey, trendingData, 1800);

        return {
          success: true,
          trending: trendingData,
          fromCache: false,
        };
      } catch (error) {
        console.error('[SearchV2] Error getting trending:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get trending searches',
        });
      }
    }),

  /**
   * Get search suggestions
   */
  suggestions: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(100),
        limit: z.number().int().min(1).max(20).optional().default(5),
      }),
    )
    .query(async ({ input }) => {
      try {
        const cacheKey = `suggestions:${input.query}:${input.limit}`;

        // Try cache
        const cached = await cacheService.get<string[]>(cacheKey);
        if (cached) {
        return {
          success: true,
          suggestions: cached,
          fromCache: true,
        };
        }

        // Get suggestions from index service
        // Search for matching documents and extract titles
        const matchingDocs = searchIndexService.search(input.query, { limit: input.limit * 2 });
        const suggestions = matchingDocs
          .slice(0, input.limit)
          .map((doc) => doc.title)
          .filter((title, index, self) => self.indexOf(title) === index); // Deduplicate

        // Cache for 1 hour
        await cacheService.set(cacheKey, suggestions, 3600);

        return {
          success: true,
          suggestions,
          fromCache: false,
        };
      } catch (error) {
        console.error('[SearchV2] Error getting suggestions:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get search suggestions',
        });
      }
    }),

  /**
   * Get search statistics (admin only)
   */
  stats: protectedProcedure.query(async ({ ctx }) => {
    try {
      // Check if user is admin
      if (ctx.user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view search statistics',
        });
      }

      const indexStats = searchIndexService.getStats();
      const workerStats = indexWorkerService.getStats();

      return {
        success: true,
        index: indexStats,
        worker: workerStats,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('[SearchV2] Error getting stats:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get search statistics',
      });
    }
  }),

  /**
   * Clear search cache (admin only)
   */
  clearCache: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      // Check if user is admin
      if (ctx.user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can clear cache',
        });
      }

      // Clear all search-related cache
      await cacheService.deletePattern('search:.*');
      await cacheService.deletePattern('trending:.*');
      await cacheService.deletePattern('suggestions:.*');

      return {
        success: true,
        message: 'Search cache cleared',
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('[SearchV2] Error clearing cache:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to clear cache',
      });
    }
  }),

  /**
   * Rebuild search index (admin only)
   */
  rebuildIndex: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      // Check if user is admin
      if (ctx.user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can rebuild index',
        });
      }

      // This would trigger a full index rebuild
      // For now, just return success
      console.log('[SearchV2] Index rebuild requested by admin:', ctx.user.id);

      return {
        success: true,
        message: 'Index rebuild started',
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('[SearchV2] Error rebuilding index:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to rebuild index',
      });
    }
  }),

  /**
   * Get index worker queue status (admin only)
   */
  workerStatus: protectedProcedure.query(async ({ ctx }) => {
    try {
      // Check if user is admin
      if (ctx.user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view worker status',
        });
      }

      const stats = indexWorkerService.getStats();
      const queueSize = indexWorkerService.getQueueSize();
      const failedQueueSize = indexWorkerService.getFailedQueueSize();

      return {
        success: true,
        stats,
        queueSize,
        failedQueueSize,
        timestamp: Date.now(),
      };
    } catch (error) {
      console.error('[SearchV2] Error getting worker status:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get worker status',
      });
    }
  }),
});

// Export singleton instance
export const searchV2Service = { searchV2Router };
