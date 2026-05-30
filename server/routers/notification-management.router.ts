/**
 * Notification Management Router
 * tRPC procedures for notification management
 */

import { z } from 'zod';
import { t, publicProcedure, protectedProcedure } from '../_core/trpc';
import {
  getUserNotifications,
  getNotification,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  getNotificationPreferences,
  updateNotificationPreferences,
  getNotificationStats,
  getFailedNotifications,
  getQueueStats,
  processNotificationQueue,
  type NotificationPreferences,
} from '../services/notification.service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const GetNotificationsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
  unreadOnly: z.boolean().default(false),
});

const MarkAsReadSchema = z.object({
  notificationId: z.string().min(1),
});

const UpdatePreferencesSchema = z.object({
  verificationUpdates: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  adminAlerts: z.boolean().optional(),
  digestFrequency: z.enum(['immediate', 'daily', 'weekly']).optional(),
});

// ============================================================================
// NOTIFICATION MANAGEMENT ROUTER
// ============================================================================

export const notificationManagementRouter = t.router({
  /**
   * Get notifications for current user
   * Protected - requires authentication
   */
  getNotifications: protectedProcedure.input(GetNotificationsSchema).query(async ({ ctx, input }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const result = await getUserNotifications(ctx.user.id, {
        limit: input.limit,
        offset: input.offset,
        unreadOnly: input.unreadOnly,
      });

      return {
        success: true,
        data: {
          notifications: result.notifications,
          total: result.total,
          hasMore: result.notifications.length === input.limit,
        },
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch notifications',
      });
    }
  }),

  /**
   * Get single notification
   * Protected - requires authentication
   */
  getNotification: protectedProcedure
    .input(z.object({ notificationId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user?.id) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User not authenticated',
        });
      }

      try {
        const notification = await getNotification(input.notificationId);

        if (!notification) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Notification not found',
          });
        }

        // Verify ownership
        if (notification.userId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Cannot access this notification',
          });
        }

        return {
          success: true,
          data: notification,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch notification',
        });
      }
    }),

  /**
   * Get unread notification count
   * Protected - requires authentication
   */
  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const count = await getUnreadCount(ctx.user.id);

      return {
        success: true,
        data: { unreadCount: count },
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch unread count',
      });
    }
  }),

  /**
   * Mark notification as read
   * Protected - requires authentication
   */
  markAsRead: protectedProcedure.input(MarkAsReadSchema).mutation(async ({ ctx, input }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const notification = await getNotification(input.notificationId);

      if (!notification) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Notification not found',
        });
      }

      // Verify ownership
      if (notification.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot modify this notification',
        });
      }

      await markAsRead(input.notificationId, ctx.user.id);

      return {
        success: true,
        message: 'Notification marked as read',
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark notification as read',
      });
    }
  }),

  /**
   * Mark all notifications as read
   * Protected - requires authentication
   */
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const count = await markAllAsRead(ctx.user.id);

      return {
        success: true,
        message: `Marked ${count} notifications as read`,
        data: { markedCount: count },
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark notifications as read',
      });
    }
  }),

  /**
   * Delete notification
   * Protected - requires authentication
   */
  deleteNotification: protectedProcedure.input(MarkAsReadSchema).mutation(async ({ ctx, input }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const notification = await getNotification(input.notificationId);

      if (!notification) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Notification not found',
        });
      }

      // Verify ownership
      if (notification.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot delete this notification',
        });
      }

      await deleteNotification(input.notificationId, ctx.user.id);

      return {
        success: true,
        message: 'Notification deleted',
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete notification',
      });
    }
  }),

  /**
   * Delete all notifications
   * Protected - requires authentication
   */
  deleteAllNotifications: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const count = await deleteAllNotifications(ctx.user.id);

      return {
        success: true,
        message: `Deleted ${count} notifications`,
        data: { deletedCount: count },
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete notifications',
      });
    }
  }),

  /**
   * Get notification preferences
   * Protected - requires authentication
   */
  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const preferences = await getNotificationPreferences(ctx.user.id);

      return {
        success: true,
        data: preferences,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch preferences',
      });
    }
  }),

  /**
   * Update notification preferences
   * Protected - requires authentication
   */
  updatePreferences: protectedProcedure.input(UpdatePreferencesSchema).mutation(async ({ ctx, input }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const preferences = await updateNotificationPreferences(ctx.user.id, input);

      return {
        success: true,
        message: 'Preferences updated',
        data: preferences,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update preferences',
      });
    }
  }),

  /**
   * Get notification statistics
   * Protected - admin only
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin' && ctx.user?.role !== 'super_admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only admins can view statistics',
      });
    }

    try {
      const stats = await getNotificationStats();

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch statistics',
      });
    }
  }),

  /**
   * Get failed notifications
   * Protected - admin only
   */
  getFailedNotifications: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(50) }))
    .query(async ({ ctx, input }) => {
      if (ctx.user?.role !== 'admin' && ctx.user?.role !== 'super_admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can view failed notifications',
        });
      }

      try {
        const failed = await getFailedNotifications(input.limit);

        return {
          success: true,
          data: failed,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch failed notifications',
        });
      }
    }),

  /**
   * Get queue statistics
   * Protected - admin only
   */
  getQueueStats: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin' && ctx.user?.role !== 'super_admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only admins can view queue statistics',
      });
    }

    try {
      const stats = getQueueStats();

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch queue statistics',
      });
    }
  }),

  /**
   * Process notification queue
   * Protected - admin only
   */
  processQueue: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== 'admin' && ctx.user?.role !== 'super_admin') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Only admins can process queue',
      });
    }

    try {
      const result = await processNotificationQueue();

      return {
        success: true,
        message: `Processed ${result.processed} notifications, ${result.failed} failed`,
        data: result,
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to process queue',
      });
    }
  }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type NotificationManagementRouter = typeof notificationManagementRouter;

export const NotificationManagementInputs = {
  GetNotifications: GetNotificationsSchema,
  MarkAsRead: MarkAsReadSchema,
  UpdatePreferences: UpdatePreferencesSchema,
};
