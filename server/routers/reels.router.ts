import { z } from 'zod';
import { publicProcedure, protectedProcedure, router } from '../_core/trpc';
import { getDb } from '../db';
import {
  reels,
  reelComments,
  reelLikes,
  reelSaves,
  reelShares,
  reelViews,
  reelHashtags,
  reelHashtagMappings,
  videoProcessingJobs,
} from '../../drizzle/schema-reels';
import { eq, desc, and, or, like, inArray } from 'drizzle-orm';
import { addTranscodeJob, addThumbnailJob, addCompressJob } from '../services/video-queue.service';
import { storagePut } from '../storage';
import * as fs from 'fs/promises';

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const uploadReelSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  tags: z.array(z.string()).optional(),
  hashtags: z.array(z.string()).optional(),
  visibility: z.enum(['public', 'private', 'friends']).default('public'),
});

const createCommentSchema = z.object({
  reelId: z.string().uuid(),
  content: z.string().min(1).max(500),
  parentCommentId: z.string().uuid().optional(),
});

const likeReelSchema = z.object({
  reelId: z.string().uuid(),
});

const saveReelSchema = z.object({
  reelId: z.string().uuid(),
  collectionId: z.string().uuid().optional(),
});

const shareReelSchema = z.object({
  reelId: z.string().uuid(),
  shareType: z.enum(['direct_message', 'story', 'external']),
  targetUserId: z.string().uuid().optional(),
  externalUrl: z.string().url().optional(),
  message: z.string().optional(),
});

const trackViewSchema = z.object({
  reelId: z.string().uuid(),
  watchDuration: z.number().min(0),
  completionRate: z.number().min(0).max(100).optional(),
  quality: z.string().optional(),
  deviceType: z.enum(['mobile', 'tablet', 'desktop']).optional(),
});

// ============================================================================
// PROCEDURES
// ============================================================================

export const reelsRouter = router({
  // ========================================================================
  // UPLOAD & MANAGEMENT
  // ========================================================================

  /**
   * Upload a new reel
   */
  uploadReel: protectedProcedure
    .input(uploadReelSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Create reel record
        const reelId = crypto.randomUUID();
        
        await db.insert(reels).values({
          id: reelId,
          userId: ctx.user.id,
          title: input.title,
          description: input.description || '',
          videoUrl: '',
          duration: 0,
          tags: input.tags || [],
          hashtags: input.hashtags || [],
          visibility: input.visibility,
          status: 'processing',
        } as any);

        // Add hashtags
        if (input.hashtags && input.hashtags.length > 0) {
          for (const hashtag of input.hashtags) {
            const hashtagRecord = await db
              .select()
              .from(reelHashtags)
              .where(eq(reelHashtags.hashtag, hashtag))
              .limit(1);

            let hashtagId: string;
            if (hashtagRecord.length > 0) {
              hashtagId = hashtagRecord[0].id;
              // Update usage count
              await db
                .update(reelHashtags)
                .set({ usageCount: (hashtagRecord[0].usageCount || 0) + 1 })
                .where(eq(reelHashtags.id, hashtagId));
            } else {
              hashtagId = crypto.randomUUID();
              await db.insert(reelHashtags).values({
                id: hashtagId,
                hashtag,
                usageCount: 1,
              });
            }

            // Create mapping
            await db.insert(reelHashtagMappings).values({
              reelId,
              hashtagId,
            });
          }
        }

        return {
          reelId,
          status: 'processing',
          message: 'Reel created. Processing will start when video is uploaded.',
        };
      } catch (error) {
        console.error('Error uploading reel:', error);
        throw new Error('Failed to upload reel');
      }
    }),

  /**
   * Get reel by ID
   */
  getReel: publicProcedure
    .input(z.object({ reelId: z.string().uuid() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        const reel = await db
          .select()
          .from(reels)
          .where(and(eq(reels.id, input.reelId), eq(reels.isDeleted, false)))
          .limit(1);

        if (reel.length === 0) {
          throw new Error('Reel not found');
        }

        return reel[0];
      } catch (error) {
        console.error('Error getting reel:', error);
        throw new Error('Failed to get reel');
      }
    }),

  /**
   * List reels with pagination
   */
  listReels: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        userId: z.string().uuid().optional(),
        hashtag: z.string().optional(),
        search: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

            try {
        const conditions: any[] = [eq(reels.isPublished, true), eq(reels.isDeleted, false)];
        if (input.userId) {
          conditions.push(eq(reels.userId, input.userId));
        }
        if (input.search) {
          conditions.push(
            or(
              like(reels.title, `%${input.search}%`),
              like(reels.description, `%${input.search}%`),
            ),
          );
        }
        const items = await db
          .select()
          .from(reels)
          .where(and(...conditions))
          .orderBy(desc(reels.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        const total = await db
          .select()
          .from(reels)
          .where(and(eq(reels.isPublished, true), eq(reels.isDeleted, false)));

        return {
          items,
          total: total.length,
          hasMore: input.offset + input.limit < total.length,
        };
      } catch (error) {
        console.error('Error listing reels:', error);
        throw new Error('Failed to list reels');
      }
    }),

  /**
   * Delete reel
   */
  deleteReel: protectedProcedure
    .input(z.object({ reelId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Check ownership
        const reel = await db
          .select()
          .from(reels)
          .where(eq(reels.id, input.reelId))
          .limit(1);

        if (reel.length === 0) {
          throw new Error('Reel not found');
        }

        if (reel[0].userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }

        // Soft delete
        await db
          .update(reels)
          .set({ isDeleted: true })
          .where(eq(reels.id, input.reelId));

        return { success: true };
      } catch (error) {
        console.error('Error deleting reel:', error);
        throw new Error('Failed to delete reel');
      }
    }),

  // ========================================================================
  // ENGAGEMENT
  // ========================================================================

  /**
   * Like a reel
   */
  likeReel: protectedProcedure
    .input(likeReelSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Check if already liked
        const existing = await db
          .select()
          .from(reelLikes)
          .where(
            and(eq(reelLikes.reelId, input.reelId), eq(reelLikes.userId, ctx.user.id)),
          )
          .limit(1);

        if (existing.length > 0) {
          // Unlike
          await db
            .delete(reelLikes)
            .where(
              and(eq(reelLikes.reelId, input.reelId), eq(reelLikes.userId, ctx.user.id)),
            );

          // Decrement like count
          await db
            .update(reels)
            .set({ likeCount: Math.max(0, (await db.select().from(reels).where(eq(reels.id, input.reelId)).limit(1))[0]?.likeCount || 0) - 1 })
            .where(eq(reels.id, input.reelId));

          return { liked: false };
        } else {
          // Like
          await db.insert(reelLikes).values({
            reelId: input.reelId,
            userId: ctx.user.id,
          });

          // Increment like count
          const reel = await db
            .select()
            .from(reels)
            .where(eq(reels.id, input.reelId))
            .limit(1);

          await db
            .update(reels)
            .set({ likeCount: (reel[0]?.likeCount || 0) + 1 })
            .where(eq(reels.id, input.reelId));

          return { liked: true };
        }
      } catch (error) {
        console.error('Error liking reel:', error);
        throw new Error('Failed to like reel');
      }
    }),

  /**
   * Save a reel
   */
  saveReel: protectedProcedure
    .input(saveReelSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Check if already saved
        const existing = await db
          .select()
          .from(reelSaves)
          .where(
            and(eq(reelSaves.reelId, input.reelId), eq(reelSaves.userId, ctx.user.id)),
          )
          .limit(1);

        if (existing.length > 0) {
          // Unsave
          await db
            .delete(reelSaves)
            .where(
              and(eq(reelSaves.reelId, input.reelId), eq(reelSaves.userId, ctx.user.id)),
            );

          // Decrement save count
          const reel = await db
            .select()
            .from(reels)
            .where(eq(reels.id, input.reelId))
            .limit(1);

          await db
            .update(reels)
            .set({ saveCount: Math.max(0, (reel[0]?.saveCount || 0) - 1) })
            .where(eq(reels.id, input.reelId));

          return { saved: false };
        } else {
          // Save
          await db.insert(reelSaves).values({
            reelId: input.reelId,
            userId: ctx.user.id,
            collectionId: input.collectionId,
          });

          // Increment save count
          const reel = await db
            .select()
            .from(reels)
            .where(eq(reels.id, input.reelId))
            .limit(1);

          await db
            .update(reels)
            .set({ saveCount: (reel[0]?.saveCount || 0) + 1 })
            .where(eq(reels.id, input.reelId));

          return { saved: true };
        }
      } catch (error) {
        console.error('Error saving reel:', error);
        throw new Error('Failed to save reel');
      }
    }),

  /**
   * Track reel view
   */
  trackView: publicProcedure
    .input(trackViewSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Record view
        await db.insert(reelViews).values({
          reelId: input.reelId,
          userId: ctx.user?.id,
          watchDuration: input.watchDuration,
          completionRate: input.completionRate,
          quality: input.quality,
          deviceType: input.deviceType,
        } as any);

        // Increment view count
        const reel = await db
          .select()
          .from(reels)
          .where(eq(reels.id, input.reelId))
          .limit(1);

        await db
          .update(reels)
          .set({ viewCount: (reel[0]?.viewCount || 0) + 1 })
          .where(eq(reels.id, input.reelId));

        return { success: true };
      } catch (error) {
        console.error('Error tracking view:', error);
        throw new Error('Failed to track view');
      }
    }),

  // ========================================================================
  // COMMENTS
  // ========================================================================

  /**
   * Create comment
   */
  createComment: protectedProcedure
    .input(createCommentSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        const result = await db.insert(reelComments).values({
          reelId: input.reelId,
          userId: ctx.user.id,
          parentCommentId: input.parentCommentId,
          content: input.content,
        }).returning({ id: reelComments.id });

        const commentId = result[0]?.id || crypto.randomUUID();

        // Increment comment count
        const reel = await db
          .select()
          .from(reels)
          .where(eq(reels.id, input.reelId))
          .limit(1);

        await db
          .update(reels)
          .set({ commentCount: (reel[0]?.commentCount || 0) + 1 })
          .where(eq(reels.id, input.reelId));

        return { commentId, success: true };
      } catch (error) {
        console.error('Error creating comment:', error);
        throw new Error('Failed to create comment');
      }
    }),

  /**
   * Get reel comments
   */
  getComments: publicProcedure
    .input(
      z.object({
        reelId: z.string().uuid(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      }),
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        const comments = await db
          .select()
          .from(reelComments)
          .where(
            and(eq(reelComments.reelId, input.reelId), eq(reelComments.isDeleted, false)),
          )
          .orderBy(desc(reelComments.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return { comments };
      } catch (error) {
        console.error('Error getting comments:', error);
        throw new Error('Failed to get comments');
      }
    }),

  /**
   * Delete comment
   */
  deleteComment: protectedProcedure
    .input(z.object({ commentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Check ownership
        const comment = await db
          .select()
          .from(reelComments)
          .where(eq(reelComments.id, input.commentId))
          .limit(1);

        if (comment.length === 0) {
          throw new Error('Comment not found');
        }

        if (comment[0].userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }

        // Soft delete
        await db
          .update(reelComments)
          .set({ isDeleted: true })
          .where(eq(reelComments.id, input.commentId));

        return { success: true };
      } catch (error) {
        console.error('Error deleting comment:', error);
        throw new Error('Failed to delete comment');
      }
    }),

  // ========================================================================
  // SHARING
  // ========================================================================

  /**
   * Share reel
   */
  shareReel: protectedProcedure
    .input(shareReelSchema)
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        const shareId = crypto.randomUUID();

        await db.insert(reelShares).values({
          reelId: input.reelId,
          userId: ctx.user.id,
          shareType: input.shareType,
          targetUserId: input.targetUserId,
          externalUrl: input.externalUrl,
          message: input.message,
        });

        // Increment share count
        const reel = await db
          .select()
          .from(reels)
          .where(eq(reels.id, input.reelId))
          .limit(1);

        await db
          .update(reels)
          .set({ shareCount: (reel[0]?.shareCount || 0) + 1 })
          .where(eq(reels.id, input.reelId));

        return { shareId, success: true };
      } catch (error) {
        console.error('Error sharing reel:', error);
        throw new Error('Failed to share reel');
      }
    }),

  // ========================================================================
  // TRENDING
  // ========================================================================

  /**
   * Get trending reels
   */
  getTrendingReels: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        timeframe: z.enum(['hour', 'day', 'week']).default('day'),
      }),
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      try {
        // Calculate time threshold
        const now = new Date();
        const timeframes: Record<string, number> = {
          hour: 3600000,
          day: 86400000,
          week: 604800000,
        };
        const threshold = new Date(now.getTime() - timeframes[input.timeframe]);

        const items = await db
          .select()
          .from(reels)
          .where(
            and(
              eq(reels.isPublished, true),
              eq(reels.isDeleted, false),
            ),
          )
          .orderBy(desc(reels.likeCount))
          .limit(input.limit)
          .offset(input.offset);

        return { items };
      } catch (error) {
        console.error('Error getting trending reels:', error);
        throw new Error('Failed to get trending reels');
      }
    }),
});
