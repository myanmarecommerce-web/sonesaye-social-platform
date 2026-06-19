import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const CreateCommentSchema = z.object({
  postId: z.string(),
  content: z.string().min(1).max(1000),
  parentCommentId: z.string().optional(),
});

const UpdateCommentSchema = z.object({
  content: z.string().min(1).max(1000),
});

const PaginationSchema = z.object({
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// COMMENTS ROUTER
// ============================================================================

export const commentsRouter = router({
  // Create a comment
  create: protectedProcedure
    .input(CreateCommentSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const commentId = `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: commentId,
          postId: input.postId,
          userId: ctx.user.id,
          content: input.content,
          parentCommentId: input.parentCommentId,
          createdAt: new Date(),
          updatedAt: new Date(),
          likeCount: 0,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create comment',
        });
      }
    }),

  // Get comments for a post
  getByPost: publicProcedure
    .input(z.object({
      postId: z.string(),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getCommentsByPost(input.postId, input.limit, input.offset)
        return {
          comments: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch comments',
        });
      }
    }),

  // Get replies to a comment
  getReplies: publicProcedure
    .input(z.object({
      commentId: z.string(),
      ...PaginationSchema.shape,
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getCommentReplies(input.commentId, input.limit, input.offset)
        return {
          comments: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch replies',
        });
      }
    }),

  // Update comment
  update: protectedProcedure
    .input(z.object({
      commentId: z.string(),
      ...UpdateCommentSchema.shape,
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Verify ownership
        // In production, check if ctx.user.id owns this comment
        
        return {
          success: true,
          commentId: input.commentId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update comment',
        });
      }
    }),

  // Delete comment
  delete: protectedProcedure
    .input(z.object({ commentId: z.string() }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Verify ownership
        // In production, check if ctx.user.id owns this comment
        
        return {
          success: true,
          commentId: input.commentId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to delete comment',
        });
      }
    }),
});
