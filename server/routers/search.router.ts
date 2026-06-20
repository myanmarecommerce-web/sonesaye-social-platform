import { router, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { sanitizeInput, RATE_LIMITS } from '../_core/security';

// Simple in-memory rate limit tracking (in production, use Redis)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function trackRateLimit(key: string, limit: { windowMs: number; maxRequests: number }): void {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + limit.windowMs });
  } else {
    entry.count++;
    if (entry.count > limit.maxRequests) {
      throw new TRPCError({
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests. Please try again later.',
      });
    }
  }
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const SearchSchema = z.object({
  query: z.string().min(1).max(255),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// SEARCH ROUTER
// ============================================================================

export const searchRouter = router({
  // Search users
  searchUsers: publicProcedure
    .input(SearchSchema)
    .query(async ({ input, ctx }) => {
      try {
        // SECURITY: Apply rate limiting to prevent search abuse
        trackRateLimit(`search_${ctx?.user?.id || input.query}`, RATE_LIMITS.SEARCH);
        
        // SECURITY: Sanitize search query to prevent injection attacks
        const sanitizedQuery = sanitizeInput(input.query);
        
        // In production, use db.searchUsers(sanitizedQuery, input.limit, input.offset)
        return {
          users: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to search users',
        });
      }
    }),

  // Search posts
  searchPosts: publicProcedure
    .input(SearchSchema)
    .query(async ({ input }) => {
      try {
        // SECURITY: Sanitize search query to prevent injection attacks
        const sanitizedQuery = sanitizeInput(input.query);
        
        // In production, use db.searchPosts(sanitizedQuery, input.limit, input.offset)
        return {
          posts: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to search posts',
        });
      }
    }),

  // Search hashtags
  searchHashtags: publicProcedure
    .input(SearchSchema)
    .query(async ({ input }) => {
      try {
        // SECURITY: Sanitize search query to prevent injection attacks
        const sanitizedQuery = sanitizeInput(input.query);
        
        // In production, use db.searchHashtags(sanitizedQuery, input.limit, input.offset)
        return {
          hashtags: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to search hashtags',
        });
      }
    }),

  // Universal search (users + posts + hashtags)
  universalSearch: publicProcedure
    .input(SearchSchema)
    .query(async ({ input }) => {
      try {
        // SECURITY: Sanitize search query to prevent injection attacks
        const sanitizedQuery = sanitizeInput(input.query);
        
        // In production, run all three searches in parallel with sanitizedQuery
        return {
          users: [],
          posts: [],
          hashtags: [],
          hasMore: false,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to perform universal search',
        });
      }
    }),

  // Get trending searches
  getTrendingSearches: publicProcedure
    .input(z.object({
      limit: z.number().int().min(1).max(50).default(10),
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getTrendingSearches(input.limit)
        return {
          searches: [],
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch trending searches',
        });
      }
    }),

  // Get search suggestions
  getSearchSuggestions: publicProcedure
    .input(z.object({
      query: z.string().min(1).max(255),
      limit: z.number().int().min(1).max(20).default(10),
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getSearchSuggestions(input.query, input.limit)
        return {
          suggestions: [],
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch search suggestions',
        });
      }
    }),
});
