import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const ReactionSchema = z.object({
  postId: z.string(),
  reactionType: z.enum(['like', 'love', 'haha', 'wow', 'sad', 'angry']),
});

const CommentReactionSchema = z.object({
  commentId: z.string(),
  reactionType: z.enum(['like', 'love', 'haha', 'wow', 'sad', 'angry']),
});

// ============================================================================
// REACTIONS ROUTER
// ============================================================================

export const reactionsRouter = router({
  // Add reaction to post
  addPostReaction: protectedProcedure
    .input(ReactionSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const reactionId = `reaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: reactionId,
          postId: input.postId,
          userId: ctx.user.id,
          reactionType: input.reactionType,
          createdAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add reaction',
        });
      }
    }),

  // Remove reaction from post
  removePostReaction: protectedProcedure
    .input(z.object({
      postId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production, check if user has a reaction on this post and remove it
        
        return {
          success: true,
          postId: input.postId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove reaction',
        });
      }
    }),

  // Get reactions for a post
  getPostReactions: publicProcedure
    .input(z.object({
      postId: z.string(),
      reactionType: z.enum(['like', 'love', 'haha', 'wow', 'sad', 'angry']).optional(),
      limit: z.number().int().min(1).max(50).default(20),
      offset: z.number().int().min(0).default(0),
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getPostReactions(input.postId, input.reactionType, input.limit, input.offset)
        return {
          reactions: [],
          hasMore: false,
          nextCursor: undefined,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch reactions',
        });
      }
    }),

  // Get reaction summary for a post
  getPostReactionSummary: publicProcedure
    .input(z.object({
      postId: z.string(),
    }))
    .query(async ({ input }) => {
      try {
        // In production, use db.getPostReactionSummary(input.postId)
        return {
          like: 0,
          love: 0,
          haha: 0,
          wow: 0,
          sad: 0,
          angry: 0,
          total: 0,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch reaction summary',
        });
      }
    }),

  // Check user's reaction on a post
  getUserPostReaction: protectedProcedure
    .input(z.object({
      postId: z.string(),
    }))
    .query(async ({ input, ctx }) => {
      try {
        // In production, use db.getUserPostReaction(ctx.user.id, input.postId)
        return null;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch user reaction',
        });
      }
    }),

  // Add reaction to comment
  addCommentReaction: protectedProcedure
    .input(CommentReactionSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const reactionId = `reaction_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          id: reactionId,
          commentId: input.commentId,
          userId: ctx.user.id,
          reactionType: input.reactionType,
          createdAt: new Date(),
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to add comment reaction',
        });
      }
    }),

  // Remove reaction from comment
  removeCommentReaction: protectedProcedure
    .input(z.object({
      commentId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // In production, check if user has a reaction on this comment and remove it
        
        return {
          success: true,
          commentId: input.commentId,
        };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to remove comment reaction',
        });
      }
    }),
});
