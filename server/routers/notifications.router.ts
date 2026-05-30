/**
 * Notifications Router
 * tRPC router for notification management with real service integration
 */

import { z } from 'zod';
import { t, protectedProcedure } from '../_core/trpc';
import {
  getNotifications,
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
} from '../services/notification-service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT SCHEMAS
// ============================================================================

const GetNotificationsInput = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
  unreadOnly: z.boolean().default(false),
  eventType: z.string().optional(),
  channel: z.enum(['in_app', 'email', 'admin_alert']).optional(),
});

const MarkAsReadInput = z.object({
  notificationId: z.string().min(1),
});

const UpdatePreferencesInput = z.object({
  verificationUpdates: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  adminAlerts: z.boolean().optional(),
  digestFrequency: z.enum(['immediate', 'daily', 'weekly']).optional(),
});

// ============================================================================
// NOTIFICATIONS ROUTER
// ============================================================================

export const notificationsRouter = t.router({
  /**
   * Get user notifications
   */
  getNotifications: protectedProcedure.input(GetNotificationsInput).query(async ({ ctx, input }) => {
    if (!ctx.user?.id) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User not authenticated',
      });
    }

    try {
      const result = await getNotifications(ctx.user.id, {
        limit: input.limit,
        offset: input.offset,
        unreadOnly: input.unreadOnly,
        eventType: input.eventType,
        channel: input.channel,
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
      console.error('Error fetching notifications:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch notifications',
      });
    }
  }),

  /**
   * Get single notification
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
        console.error('Error fetching notification:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch notification',
        });
      }
    }),

  /**
   * Get unread count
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
      console.error('Error fetching unread count:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch unread count',
      });
    }
  }),

  /**
   * Mark notification as read
   */
  markAsRead: protectedProcedure.input(MarkAsReadInput).mutation(async ({ ctx, input }) => {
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
      console.error('Error marking notification as read:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark notification as read',
      });
    }
  }),

  /**
   * Mark all notifications as read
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
      console.error('Error marking all notifications as read:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark notifications as read',
      });
    }
  }),

  /**
   * Delete notification
   */
  deleteNotification: protectedProcedure.input(MarkAsReadInput).mutation(async ({ ctx, input }) => {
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
      console.error('Error deleting notification:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete notification',
      });
    }
  }),

  /**
   * Delete all notifications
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
      console.error('Error deleting all notifications:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete notifications',
      });
    }
  }),

  /**
   * Get notification preferences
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
      console.error('Error fetching preferences:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch preferences',
      });
    }
  }),

  /**
   * Update notification preferences
   */
  updatePreferences: protectedProcedure.input(UpdatePreferencesInput).mutation(async ({ ctx, input }) => {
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
      console.error('Error updating preferences:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update preferences',
      });
    }
  }),

  /**
   * Get notification statistics (admin only)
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
      console.error('Error fetching statistics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch statistics',
      });
    }
  }),

  /**
   * Get failed notifications (admin only)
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
        console.error('Error fetching failed notifications:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch failed notifications',
        });
      }
    }),

  /**
   * Get queue statistics (admin only)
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
      console.error('Error fetching queue statistics:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch queue statistics',
      });
    }
  }),

  /**
   * Process notification queue (admin only)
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
      console.error('Error processing queue:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to process queue',
      });
    }
  }),
});

export type NotificationsRouter = typeof notificationsRouter;
