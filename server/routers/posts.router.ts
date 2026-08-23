import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { db, getFeedPosts, likePost, unlikePost, createPost } from '../db';
import { posts, engagements } from '../../drizzle/schema-feed';
import { users } from '../../drizzle/schema';
import { eq, desc, and, or, ilike, sql } from 'drizzle-orm';
import { sanitizeInput, verifyOwnership } from '../_core/security';
import { storagePut } from '../storage';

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
  uploadMedia: protectedProcedure
    .input(z.object({
      fileName: z.string().min(1).max(255),
      mimeType: z.string().min(1).max(100),
      fileSize: z.number().int().positive(),
      fileData: z.string().min(1),
      mediaType: z.enum(['image', 'video']),
    }))
    .mutation(async ({ input, ctx }) => {
      const isImage = input.mimeType.startsWith('image/');
      const isVideo = input.mimeType.startsWith('video/');

      if (
        (input.mediaType === 'image' && !isImage) ||
        (input.mediaType === 'video' && !isVideo)
      ) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid media type',
        });
      }

      const maxSize =
        input.mediaType === 'video'
          ? 100 * 1024 * 1024
          : 15 * 1024 * 1024;

      if (input.fileSize > maxSize) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message:
            input.mediaType === 'video'
              ? 'Video exceeds 100MB limit'
              : 'Image exceeds 15MB limit',
        });
      }

      let fileBuffer: Buffer;
      try {
        fileBuffer = Buffer.from(input.fileData, 'base64');
      } catch {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid file data',
        });
      }

      if (!fileBuffer.length) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Empty media file',
        });
      }

      const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storageKey =
        `posts/${ctx.user.id}/${input.mediaType}/${Date.now()}-${safeName}`;

      const { key, url } = await storagePut(
        storageKey,
        fileBuffer,
        input.mimeType
      );

      return {
        success: true,
        key,
        url,
        type: input.mediaType,
      };
    }),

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
        const images = (input.mediaUrls || [])
        .filter((media) => media.type === 'image')
        .map((media) => media.url);

      const videos = (input.mediaUrls || [])
        .filter((media) => media.type === 'video')
        .map((media) => media.url);

      const createdPost = await createPost(
        ctx.user.id,
        sanitizedContent,
        images,
        videos
      );

      if (!createdPost) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create post',
        });
      }

      return {
        ...createdPost,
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
        const sanitizedContent = input.content ? sanitizeInput(input.content) : '';
        const result = await db.updatePost(input.postId, ctx.user.id, sanitizedContent);
        if (!result.success) {
          throw new TRPCError({
            code: result.error?.includes('Forbidden') ? 'FORBIDDEN' : 'NOT_FOUND',
            message: result.error || 'Failed to update post',
          });
        }
        return result;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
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
        const result = await db.deletePost(input.postId, ctx.user.id);
        if (!result.success) {
          throw new TRPCError({
            code: result.error?.includes('Forbidden') ? 'FORBIDDEN' : 'NOT_FOUND',
            message: result.error || 'Failed to delete post',
          });
        }
        return result;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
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
        const userId = ctx.user.id;
        const posts = await getFeedPosts(userId, input.limit, input.offset);
        const safePosts = Array.isArray(posts) ? posts : [];
        return {
          posts: safePosts,
          hasMore: safePosts.length >= input.limit,
          nextCursor: undefined,
        };
      } catch (error) {
        console.error("Feed error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch feed",
        });
      }
    }),
  like: protectedProcedure
    .input(z.object({ postId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        const userId = ctx.user.id;
        const postId = input.postId;
        return await likePost(postId, userId);
      } catch (error) {
        console.error('Like error:', error);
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
        const userId = ctx.user.id;
        const postId = input.postId;
        return await unlikePost(postId, userId);
      } catch (error) {
        console.error('Unlike error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to unlike post',
        });
      }
    }),
});
