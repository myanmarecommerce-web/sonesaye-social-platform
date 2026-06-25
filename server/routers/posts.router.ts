import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { db } from '../db';
import { posts, engagements } from '../../drizzle/schema-feed';
import { users } from '../../drizzle/schema';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import { sanitizeInput, verifyOwnership } from '../_core/security';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const CreatePostSchema = z.object({
  content: z.string().min(1).max(5000),
  mediaUrls: z.array(z.object({
    url: z.string().url(),
    type: z.enum(['image', 'video']),
    duration: z.number().optional(),
  })).optional(),
  visibility: z.enum(['public', 'friends', 'private']).default('public'),
  allowComments: z.boolean().default(true),
  allowShares: z.boolean().default(true),
});

const UpdatePostSchema = z.object({
  content: z.string().min(1).max(5000).optional(),
  visibility: z.enum(['public', 'friends', 'private']).optional(),
});

const PaginationSchema = z.object({
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
  cursor: z.string().optional(),
});

// ============================================================================
// POSTS ROUTER
// ============================================================================

export const postsRouter = router({
  // Create a new post
  create: protectedProcedure
    .input(CreatePostSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Sanitize input to prevent XSS attacks
        const sanitizedContent = sanitizeInput(input.content);
        
        const postId = `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const newPost = {
          id: postId,
          userId: ctx.user.id,
          content: sanitizedContent,
          postType: input.mediaUrls && input.mediaUrls.length > 0 
            ? (input.mediaUrls[0].type === 'video' ? 'video' : 'image')
            : 'text',
          mediaUrls: input.mediaUrls ? JSON.stringify(input.mediaUrls) : null,
          visibility: input.visibility,
          allowComments: input.allowComments,
          allowShares: input.allowShares,
          isPublished: true,
          likeCount: 0,
          commentCount: 0,
          shareCount: 0,
          saveCount: 0,
          viewCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // In production, use db.createPost(newPost)
        // For now, return mock response
        return {
          ...newPost,
          mediaUrls: input.mediaUrls,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create post',
        });
      }
    }),

  // Get single post
  getById: publicProcedure
    .input(z.object({ postId: z.string() }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getPostById(input.postId)
        return {
          id: input.postId,
          userId: 'user_123',
          content: 'Sample post content',
          postType: 'text',
          visibility: 'public',
          likeCount: 0,
          commentCount: 0,
          shareCount: 0,
          createdAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }
    }),

  // Get user's posts
  getUserPosts: publicProcedure
    .input(z.object({
      userId: z.string(),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getUserPosts(input.userId, input.limit, input.offset)
        return {
          posts: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch user posts',
        });
      }
    }),

  // Update post
  update: protectedProcedure
    .input(z.object({
      postId: z.string(),
      ...UpdatePostSchema.shape,
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify ownership before allowing update
        // const post = await db.getPost(input.postId);
        // if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'Post not found' });
        // verifyOwnership(post.userId, ctx.user.id, 'post');
        
        // SECURITY: Sanitize input to prevent XSS attacks
        const sanitizedContent = input.content ? sanitizeInput(input.content) : undefined;
        
        // In production, use db.updatePost(input.postId, { ...input, content: sanitizedContent })
        return {
          success: true,
          postId: input.postId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update post',
        });
      }
    }),

  // Delete post
  delete: protectedProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // SECURITY: Verify ownership before allowing deletion
        // const post = await db.getPost(input.postId);
        // if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: 'Post not found' });
        // if (post.userId !== ctx.user.id) {
        //   throw new TRPCError({ code: 'FORBIDDEN', message: 'You can only delete your own posts' });
        // }
        
        // In production, use db.deletePost(input.postId)
        return {
          success: true,
          postId: input.postId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete post',
        });
      }
    }),

  // Search posts
  search: publicProcedure
    .input(z.object({
      query: z.string().min(1),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.searchPosts(input.query, input.limit, input.offset)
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

  // Get trending posts
  getTrending: publicProcedure
    .input(PaginationSchema)
    .query(async ({ input }) => {
      try {
        // In production, use db.getTrendingPosts(input.limit, input.offset)
        return {
          posts: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch trending posts',
        });
      }
    }),

  // Get feed
  getFeed: protectedProcedure
    .input(PaginationSchema)
    .query(async ({ input, ctx }) => {
      try {
        // Query posts directly from database using actual column names
        const feedPosts = await db.execute(
          sql`
            SELECT 
              id, 
              "userId",
              content,
              "imageUrl",
              "videoUrl",
              likes,
              comments,
              shares,
              "createdAt",
              "updatedAt"
            FROM posts
            ORDER BY "createdAt" DESC
            LIMIT ${input.limit}
            OFFSET ${input.offset}
          `
        );

        // Check if there are more posts
        const countResult = await db.execute(
          sql`
            SELECT COUNT(*) as count
            FROM posts
            OFFSET ${input.offset + input.limit}
            LIMIT 1
          `
        );
        const hasMore = (countResult[0]?.count || 0) > 0;

        // Transform posts to match Feed.tsx expectations
        const transformedPosts = feedPosts.map((post: any) => ({
          id: post.id,
          authorId: post.userId,
          authorName: 'User', // TODO: Join with users table
          authorAvatar: null,
          content: post.content,
          image: post.imageUrl || null,
          createdAt: post.createdAt,
          likes: post.likes || 0,
          comments: post.comments || 0,
          shares: post.shares || 0,
          isLiked: false,
        }));

        return {
          posts: transformedPosts,
          hasMore,
          nextCursor: undefined,
        };
      } catch (error) {
        console.error('Feed error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch feed',
        });
      }
    }),

  // Like post
  like: protectedProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        return {
          success: true,
          postId: input.postId,
          likeCount: 1,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to like post',
        });
      }
    }),

  // Unlike post
  unlike: protectedProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        return {
          success: true,
          postId: input.postId,
          likeCount: 0,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to unlike post',
        });
      }
    }),
});
