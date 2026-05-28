import { router, publicProcedure, protectedProcedure } from '../_core/trpc';
import { z } from 'zod';
import {
  generateFollowingFeed,
  generateForYouFeed,
  generateTrendingFeed,
  trackPostView,
  FEED_CONSTANTS,
  FeedResponse,
} from '../services/feed-scoring.service';
import {
  cacheFeedInRedis,
  getCachedFeedFromRedis,
  invalidateFeedCache,
  getCachedUserFollowing,
  cacheUserFollowing,
  getCachedPostData,
  cachePostData,
  getCachedTrendingPosts,
  cacheTrendingPosts,
  checkRateLimit,
  acquireFeedGenerationLock,
  releaseFeedGenerationLock,
} from '../services/redis-cache.service';
import { TRPCError } from '@trpc/server';
import crypto from 'crypto';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const FeedPaginationSchema = z.object({
  limit: z.number().int().min(1).max(FEED_CONSTANTS.MAX_PAGE_SIZE).default(FEED_CONSTANTS.DEFAULT_PAGE_SIZE),
  offset: z.number().int().min(0).default(0),
  cursor: z.string().optional(),
});

const PostViewSchema = z.object({
  postId: z.string().uuid(),
  timeSpent: z.number().int().min(0).default(0),
});

const PostEngagementSchema = z.object({
  postId: z.string().uuid(),
  engagementType: z.enum(['like', 'comment', 'share', 'save']),
});

const TrendingFeedSchema = z.object({
  limit: z.number().int().min(1).max(FEED_CONSTANTS.MAX_PAGE_SIZE).default(FEED_CONSTANTS.DEFAULT_PAGE_SIZE),
  offset: z.number().int().min(0).default(0),
  timeframe: z.enum(['hour', 'day', 'week']).default('day'),
});

// ============================================================================
// FEED ROUTER
// ============================================================================

export const feedRouter = router({
  // ============================================================================
  // FOLLOWING FEED
  // ============================================================================

  /**
   * Get following feed
   * Shows posts from users that the current user follows
   */
  getFollowingFeed: protectedProcedure
    .input(FeedPaginationSchema)
    .query(async ({ input, ctx }) => {
      const userId = (ctx as any).user?.id;
      if (!userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      try {
        // Check rate limit
        const allowed = await checkRateLimit(userId, 'feed:following', 100, 60);
        if (!allowed) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Rate limit exceeded',
          });
        }

        // Try to get from cache first
        let cachedFeed = await getCachedFeedFromRedis(userId, 'following');
        if (cachedFeed && input.offset === 0) {
          return {
            items: cachedFeed.slice(0, input.limit),
            hasMore: cachedFeed.length > input.limit,
            nextCursor: input.limit > 0 ? `offset_${input.limit}` : undefined,
          };
        }

        // Acquire lock to prevent concurrent feed generation
        const lockId = await acquireFeedGenerationLock(userId, 'following');
        if (!lockId) {
          // Another process is generating, return cached if available
          if (cachedFeed) {
            return {
              items: cachedFeed.slice(input.offset, input.offset + input.limit),
              hasMore: cachedFeed.length > input.offset + input.limit,
              nextCursor: input.offset + input.limit > 0 ? `offset_${input.offset + input.limit}` : undefined,
            };
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Feed generation in progress',
          });
        }

        try {
          // Generate fresh feed
          const feed = await generateFollowingFeed(userId, FEED_CONSTANTS.FEED_CACHE_SIZE, 0);

          // Cache the feed
          if (feed.items.length > 0) {
            await cacheFeedInRedis(userId, 'following', feed.items);
          }

          return {
            items: feed.items.slice(input.offset, input.offset + input.limit),
            hasMore: feed.items.length > input.offset + input.limit,
            nextCursor: input.offset + input.limit > 0 ? `offset_${input.offset + input.limit}` : undefined,
          };
        } finally {
          // Release lock
          await releaseFeedGenerationLock(userId, 'following', lockId);
        }
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Error getting following feed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch following feed',
        });
      }
    }),

  // ============================================================================
  // FOR YOU FEED
  // ============================================================================

  /**
   * Get For You feed
   * Personalized feed using collaborative filtering and engagement history
   */
  getForYouFeed: protectedProcedure
    .input(FeedPaginationSchema)
    .query(async ({ input, ctx }) => {
      const userId = (ctx as any).user?.id;
      if (!userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      try {
        // Check rate limit
        const allowed = await checkRateLimit(userId, 'feed:for_you', 100, 60);
        if (!allowed) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Rate limit exceeded',
          });
        }

        // Try to get from cache first
        let cachedFeed = await getCachedFeedFromRedis(userId, 'for_you');
        if (cachedFeed && input.offset === 0) {
          return {
            items: cachedFeed.slice(0, input.limit),
            hasMore: cachedFeed.length > input.limit,
            nextCursor: input.limit > 0 ? `offset_${input.limit}` : undefined,
          };
        }

        // Acquire lock
        const lockId = await acquireFeedGenerationLock(userId, 'for_you');
        if (!lockId) {
          if (cachedFeed) {
            return {
              items: cachedFeed.slice(input.offset, input.offset + input.limit),
              hasMore: cachedFeed.length > input.offset + input.limit,
              nextCursor: input.offset + input.limit > 0 ? `offset_${input.offset + input.limit}` : undefined,
            };
          }
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Feed generation in progress',
          });
        }

        try {
          // Generate fresh feed
          const feed = await generateForYouFeed(userId, FEED_CONSTANTS.FEED_CACHE_SIZE, 0);

          // Cache the feed
          if (feed.items.length > 0) {
            await cacheFeedInRedis(userId, 'for_you', feed.items);
          }

          return {
            items: feed.items.slice(input.offset, input.offset + input.limit),
            hasMore: feed.items.length > input.offset + input.limit,
            nextCursor: input.offset + input.limit > 0 ? `offset_${input.offset + input.limit}` : undefined,
          };
        } finally {
          // Release lock
          await releaseFeedGenerationLock(userId, 'for_you', lockId);
        }
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Error getting For You feed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch For You feed',
        });
      }
    }),

  // ============================================================================
  // TRENDING FEED
  // ============================================================================

  /**
   * Get trending feed
   * Shows trending posts across the platform
   */
  getTrendingFeed: publicProcedure
    .input(TrendingFeedSchema)
    .query(async ({ input }) => {
      try {
        // Try to get from cache first
        let cachedTrending = await getCachedTrendingPosts();
        if (cachedTrending && input.offset === 0) {
          return {
            items: cachedTrending.slice(0, input.limit),
            hasMore: cachedTrending.length > input.limit,
            nextCursor: input.limit > 0 ? `offset_${input.limit}` : undefined,
          };
        }

        // Generate fresh trending feed
        const feed = await generateTrendingFeed(FEED_CONSTANTS.FEED_CACHE_SIZE, 0, input.timeframe);

        // Cache the feed
        if (feed.items.length > 0) {
          await cacheTrendingPosts(feed.items);
        }

        return {
          items: feed.items.slice(input.offset, input.offset + input.limit),
          hasMore: feed.items.length > input.offset + input.limit,
          nextCursor: input.offset + input.limit > 0 ? `offset_${input.offset + input.limit}` : undefined,
        };
      } catch (error) {
        console.error('Error getting trending feed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch trending feed',
        });
      }
    }),

  // ============================================================================
  // POST INTERACTIONS
  // ============================================================================

  /**
   * Track post view
   */
  trackPostView: protectedProcedure
    .input(PostViewSchema)
    .mutation(async ({ input, ctx }) => {
      const userId = (ctx as any).user?.id;
      if (!userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      try {
        await trackPostView(userId, input.postId, input.timeSpent);
        return { success: true };
      } catch (error) {
        console.error('Error tracking post view:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to track post view',
        });
      }
    }),

  /**
   * Refresh feed cache
   */
  refreshFeed: protectedProcedure
    .input(z.object({ feedType: z.enum(['following', 'for_you', 'trending']) }))
    .mutation(async ({ input, ctx }) => {
      const userId = (ctx as any).user?.id;
      if (!userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      try {
        // Invalidate cache
        await invalidateFeedCache(userId, input.feedType as any);

        return {
          success: true,
          message: `${input.feedType} feed refreshed`,
        };
      } catch (error) {
        console.error('Error refreshing feed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to refresh feed',
        });
      }
    }),

  /**
   * Get feed analytics
   */
  getFeedAnalytics: protectedProcedure.query(async ({ ctx }) => {
    const userId = (ctx as any).user?.id;
    if (!userId) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      // Get following count
      const following = await getCachedUserFollowing(userId);
      const followingCount = following?.size || 0;

      return {
        followingCount,
        feedCacheSize: FEED_CONSTANTS.FEED_CACHE_SIZE,
        defaultPageSize: FEED_CONSTANTS.DEFAULT_PAGE_SIZE,
        maxPageSize: FEED_CONSTANTS.MAX_PAGE_SIZE,
      };
    } catch (error) {
      console.error('Error getting feed analytics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get feed analytics',
      });
    }
  }),
});

export type FeedRouter = typeof feedRouter;
