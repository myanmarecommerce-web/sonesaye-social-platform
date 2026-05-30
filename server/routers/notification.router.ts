/**
 * Notification Router
 * tRPC procedures for notification management
 */

import { z } from 'zod';
import { t, protectedProcedure } from '../_core/trpc';
import {
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getUserNotificationPreferences,
  updateNotificationPreference,
  getNotificationStats,
  type NotificationChannel,
  type NotificationEventType,
} from '../services/verification-notification.service';
import { TRPCError } from '@trpc/server';

// ============================================================================
// INPUT VALIDATION SCHEMAS
// ============================================================================

const GetNotificationsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

const MarkAsReadSchema = z.object({
  notificationId: z.string().min(1),
});

const DeleteNotificationSchema = z.object({
  notificationId: z.string().min(1),
});

const UpdatePreferenceSchema = z.object({
  channel: z.enum(['in_app', 'email', 'admin_alert']),
  eventType: z.enum([
    'verification_submitted',
    'verification_under_review',
    'verification_approved',
    'verification_rejected',
    'verification_suspended',
    'additional_documents_requested',
  ]),
  enabled: z.boolean(),
});

// ============================================================================
// NOTIFICATION ROUTER
// ============================================================================

export const notificationRouter = t.router({
  /**
   * Get user notifications
   * Protected - requires authentication
   */
  getNotifications: protectedProcedure
    .input(GetNotificationsSchema)
    .query(async ({ ctx, input }) => {
      try {
        const notifications = await getUserNotifications(ctx.user!.id, input.limit, input.offset);

        return {
          success: true,
          data: notifications,
          count: notifications.length,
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
   * Get unread notification count
   * Protected - requires authentication
   */
  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const count = await getUnreadNotificationCount(ctx.user!.id);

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
  markAsRead: protectedProcedure
    .input(MarkAsReadSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        await markNotificationAsRead(ctx, input.notificationId);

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
    try {
      await markAllNotificationsAsRead(ctx, ctx.user!.id);

      return {
        success: true,
        message: 'All notifications marked as read',
      };
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to mark all notifications as read',
      });
    }
  }),

  /**
   * Delete notification
   * Protected - requires authentication
   */
  deleteNotification: protectedProcedure
    .input(DeleteNotificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        await deleteNotification(ctx, input.notificationId);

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
   * Get notification preferences
   * Protected - requires authentication
   */
  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    try {
      const preferences = await getUserNotificationPreferences(ctx.user!.id);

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
        message: 'Failed to fetch notification preferences',
      });
    }
  }),

  /**
   * Update notification preference
   * Protected - requires authentication
   */
  updatePreference: protectedProcedure
    .input(UpdatePreferenceSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        await updateNotificationPreference(
          ctx,
          ctx.user!.id,
          input.channel as NotificationChannel,
          input.eventType as NotificationEventType,
          input.enabled,
        );

        return {
          success: true,
          message: 'Notification preference updated',
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update notification preference',
        });
      }
    }),

  /**
   * Get notification statistics
   * Protected - requires authentication
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    try {
      const stats = await getNotificationStats(ctx.user!.id);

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
        message: 'Failed to fetch notification statistics',
      });
    }
  }),
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type NotificationRouter = typeof notificationRouter;

export const NotificationInputs = {
  GetNotifications: GetNotificationsSchema,
  MarkAsRead: MarkAsReadSchema,
  DeleteNotification: DeleteNotificationSchema,
  UpdatePreference: UpdatePreferenceSchema,
};
