import { z } from 'zod';
import { protectedProcedure, publicProcedure, router } from '../_core/trpc';
import { presenceService } from '../services/presence.service';
import { TRPCError } from '@trpc/server';

// Validation schemas
const userIdSchema = z.string().uuid('Invalid user ID');
const conversationIdSchema = z.string().uuid('Invalid conversation ID');
const userIdsSchema = z.array(userIdSchema).min(1).max(100);
const statusSchema = z.enum(['online', 'offline', 'away', 'busy']);
const deviceTypeSchema = z.string().optional();

export const presenceRouter = router({
  // Queries
  getPresence: publicProcedure
    .input(z.object({ userId: userIdSchema }))
    .query(async ({ input }) => {
      try {
        const presence = await presenceService.getPresence(input.userId);
        return presence;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get presence',
          cause: error,
        });
      }
    }),

  getPresenceBatch: publicProcedure
    .input(z.object({ userIds: userIdsSchema }))
    .query(async ({ input }) => {
      try {
        const presences = await presenceService.getPresenceBatch(input.userIds);
        return presences;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get presence batch',
          cause: error,
        });
      }
    }),

  getOnlineUsers: publicProcedure.query(async () => {
    try {
      const onlineUsers = await presenceService.getOnlineUsers();
      return onlineUsers;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get online users',
        cause: error,
      });
    }
  }),

  getTypingUsers: publicProcedure
    .input(z.object({ conversationId: conversationIdSchema }))
    .query(async ({ input }) => {
      try {
        const typingUsers = await presenceService.getTypingUsers(
          input.conversationId
        );
        return typingUsers;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get typing users',
          cause: error,
        });
      }
    }),

  getPresenceStatistics: publicProcedure.query(async () => {
    try {
      const stats = await presenceService.getPresenceStatistics();
      return stats;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to get presence statistics',
        cause: error,
      });
    }
  }),

  getTimeSinceLastSeen: publicProcedure
    .input(z.object({ userId: userIdSchema }))
    .query(async ({ input }) => {
      try {
        const timeSinceLastSeen = await presenceService.getTimeSinceLastSeen(
          input.userId
        );
        return timeSinceLastSeen;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get time since last seen',
          cause: error,
        });
      }
    }),

  // Mutations
  setOnline: protectedProcedure
    .input(z.object({ deviceType: deviceTypeSchema }))
    .mutation(async ({ ctx, input }) => {
      try {
        const presence = await presenceService.setOnline(
          ctx.user.id,
          input.deviceType
        );
        return presence;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to set online',
          cause: error,
        });
      }
    }),

  setOffline: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const presence = await presenceService.setOffline(ctx.user.id);
      return presence;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to set offline',
        cause: error,
      });
    }
  }),

  setAway: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const presence = await presenceService.setAway(ctx.user.id);
      return presence;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to set away',
        cause: error,
      });
    }
  }),

  setBusy: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const presence = await presenceService.setBusy(ctx.user.id);
      return presence;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to set busy',
        cause: error,
      });
    }
  }),

  startTyping: protectedProcedure
    .input(z.object({ conversationId: conversationIdSchema }))
    .mutation(async ({ ctx, input }) => {
      try {
        const typing = await presenceService.startTyping(
          input.conversationId,
          ctx.user.id
        );
        return typing;
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to start typing',
          cause: error,
        });
      }
    }),

  stopTyping: protectedProcedure
    .input(z.object({ conversationId: conversationIdSchema }))
    .mutation(async ({ ctx, input }) => {
      try {
        const success = await presenceService.stopTyping(
          input.conversationId,
          ctx.user.id
        );
        return { success };
      } catch (error) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to stop typing',
          cause: error,
        });
      }
    }),

  updateLastSeen: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const presence = await presenceService.updateLastSeen(ctx.user.id);
      return presence;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update last seen',
        cause: error,
      });
    }
  }),

  cleanupExpiredTypingIndicators: protectedProcedure.mutation(async ({ ctx }) => {
    // Only allow admins to trigger cleanup
    if (ctx.user.role !== 'admin' && ctx.user.role !== 'super_admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only admins can trigger cleanup',
      });
    }

    try {
      const cleaned = await presenceService.cleanupExpiredTypingIndicators();
      return { cleaned };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to cleanup expired typing indicators',
        cause: error,
      });
    }
  }),
});
