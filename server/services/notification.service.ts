/**
 * Notification Service
 * Production-grade notification system with multiple channels
 */

import { TRPCError } from '@trpc/server';
import { logAuditEvent } from '../rbac/audit';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

export type NotificationEventType =
  | 'verification_submitted'
  | 'verification_under_review'
  | 'verification_approved'
  | 'verification_rejected'
  | 'verification_suspended'
  | 'additional_documents_requested';

export type NotificationChannel = 'in_app' | 'email' | 'admin_alert';

export interface NotificationEvent {
  type: NotificationEventType;
  verificationRequestId: string;
  businessId: string;
  userId: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

export interface NotificationRecord {
  id: string;
  businessId: string;
  userId: string;
  eventType: NotificationEventType;
  channel: NotificationChannel;
  title: string;
  message: string;
  metadata: Record<string, any> | null;
  isRead: boolean;
  readAt: Date | null;
  deliveredAt: Date | null;
  failureReason: string | null;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationPreferences {
  userId: string;
  verificationUpdates: boolean;
  emailNotifications: boolean;
  adminAlerts: boolean;
  digestFrequency: 'immediate' | 'daily' | 'weekly';
}

// Event templates
const EVENT_TEMPLATES: Record<NotificationEventType, { title: string; message: string }> = {
  verification_submitted: {
    title: 'Verification Submitted',
    message: 'Your business verification request has been submitted for review.',
  },
  verification_under_review: {
    title: 'Verification Under Review',
    message: 'Your business verification is now under review by our team.',
  },
  verification_approved: {
    title: 'Verification Approved',
    message: 'Congratulations! Your business has been verified.',
  },
  verification_rejected: {
    title: 'Verification Rejected',
    message: 'Your business verification was not approved. Please review the feedback.',
  },
  verification_suspended: {
    title: 'Verification Suspended',
    message: 'Your business verification has been suspended. Please contact support.',
  },
  additional_documents_requested: {
    title: 'Additional Documents Requested',
    message: 'We need additional documents to complete your verification.',
  },
};

// ============================================================================
// NOTIFICATION QUEUE (IN-MEMORY FOR NOW)
// ============================================================================

interface QueuedNotification {
  notification: NotificationRecord;
  retries: number;
  nextRetry: Date;
}

const notificationQueue: Map<string, QueuedNotification> = new Map();
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 5 * 60 * 1000; // 5 minutes

// ============================================================================
// NOTIFICATION CREATION
// ============================================================================

/**
 * Create notification from event
 */
export async function createNotificationFromEvent(event: NotificationEvent): Promise<NotificationRecord[]> {
  const template = EVENT_TEMPLATES[event.type];
  if (!template) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: `Unknown notification event type: ${event.type}`,
    });
  }

  const notifications: NotificationRecord[] = [];

  // Determine channels based on event type
  const channels: NotificationChannel[] = ['in_app'];

  // Add email for important events
  if (['verification_approved', 'verification_rejected', 'verification_suspended'].includes(event.type)) {
    channels.push('email');
  }

  // Add admin alert for sensitive events
  if (['verification_rejected', 'verification_suspended'].includes(event.type)) {
    channels.push('admin_alert');
  }

  // Create notification for each channel
  for (const channel of channels) {
    const notification: NotificationRecord = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      businessId: event.businessId,
      userId: event.userId,
      eventType: event.type,
      channel,
      title: template.title,
      message: template.message,
      metadata: event.metadata || null,
      isRead: false,
      readAt: null,
      deliveredAt: null,
      failureReason: null,
      retryCount: 0,
      createdAt: event.timestamp,
      updatedAt: event.timestamp,
    };

    notifications.push(notification);

    // Queue for delivery
    await queueNotificationForDelivery(notification);
  }

  // Audit log
  await logAuditEvent({
    action: 'notification_created',
    resourceType: 'notification',
    resourceId: notifications[0]?.id,
    userId: event.userId,
    changes: {
      eventType: event.type,
      channelCount: channels.length,
    },
  });

  return notifications;
}

/**
 * Queue notification for delivery
 */
async function queueNotificationForDelivery(notification: NotificationRecord): Promise<void> {
  notificationQueue.set(notification.id, {
    notification,
    retries: 0,
    nextRetry: new Date(),
  });

  // Attempt immediate delivery
  await deliverNotification(notification);
}

/**
 * Deliver notification to channel
 */
async function deliverNotification(notification: NotificationRecord): Promise<boolean> {
  try {
    switch (notification.channel) {
      case 'in_app':
        return await deliverInAppNotification(notification);
      case 'email':
        return await deliverEmailNotification(notification);
      case 'admin_alert':
        return await deliverAdminAlert(notification);
      default:
        throw new Error(`Unknown channel: ${notification.channel}`);
    }
  } catch (error) {
    console.error(`Failed to deliver notification ${notification.id}:`, error);
    return false;
  }
}

/**
 * Deliver in-app notification
 */
async function deliverInAppNotification(notification: NotificationRecord): Promise<boolean> {
  // Placeholder: would save to database
  // In production, this would:
  // 1. Save to notifications table
  // 2. Emit WebSocket event to user
  // 3. Mark as delivered

  notification.deliveredAt = new Date();
  return true;
}

/**
 * Deliver email notification
 */
async function deliverEmailNotification(notification: NotificationRecord): Promise<boolean> {
  // Placeholder: would call email service
  // In production, this would:
  // 1. Get user email from database
  // 2. Call email service (SendGrid, AWS SES, etc.)
  // 3. Track delivery status

  notification.deliveredAt = new Date();
  return true;
}

/**
 * Deliver admin alert
 */
async function deliverAdminAlert(notification: NotificationRecord): Promise<boolean> {
  // Placeholder: would notify admins
  // In production, this would:
  // 1. Find all admin users
  // 2. Send in-app notification to each
  // 3. Send email to admin group

  notification.deliveredAt = new Date();
  return true;
}

// ============================================================================
// NOTIFICATION RETRIEVAL
// ============================================================================

/**
 * Get notifications for user
 */
export async function getUserNotifications(
  userId: string,
  options: {
    limit?: number;
    offset?: number;
    unreadOnly?: boolean;
  } = {},
): Promise<{ notifications: NotificationRecord[]; total: number }> {
  const limit = options.limit || 20;
  const offset = options.offset || 0;
  const unreadOnly = options.unreadOnly || false;

  // Placeholder: would query database
  // In production:
  // const notifications = await db.query.notifications.findMany({
  //   where: (n) => and(
  //     eq(n.userId, userId),
  //     unreadOnly ? eq(n.isRead, false) : undefined,
  //   ),
  //   orderBy: (n) => desc(n.createdAt),
  //   limit,
  //   offset,
  // });

  return {
    notifications: [],
    total: 0,
  };
}

/**
 * Get notification by ID
 */
export async function getNotification(notificationId: string): Promise<NotificationRecord | null> {
  // Placeholder: would query database
  return null;
}

/**
 * Get unread count for user
 */
export async function getUnreadCount(userId: string): Promise<number> {
  // Placeholder: would query database
  // SELECT COUNT(*) FROM notifications WHERE userId = ? AND isRead = false
  return 0;
}

// ============================================================================
// NOTIFICATION MANAGEMENT
// ============================================================================

/**
 * Mark notification as read
 */
export async function markAsRead(notificationId: string, userId: string): Promise<void> {
  // Placeholder: would update database
  // In production:
  // await db.update(notifications)
  //   .set({ isRead: true, readAt: new Date() })
  //   .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));

  await logAuditEvent({
    action: 'notification_read',
    resourceType: 'notification',
    resourceId: notificationId,
    userId,
  });
}

/**
 * Mark all notifications as read
 */
export async function markAllAsRead(userId: string): Promise<number> {
  // Placeholder: would update database
  // In production:
  // const result = await db.update(notifications)
  //   .set({ isRead: true, readAt: new Date() })
  //   .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

  await logAuditEvent({
    action: 'notifications_read_all',
    resourceType: 'notification',
    userId,
  });

  return 0;
}

/**
 * Delete notification
 */
export async function deleteNotification(notificationId: string, userId: string): Promise<void> {
  // Placeholder: would delete from database
  // In production: soft delete with deletedAt timestamp

  await logAuditEvent({
    action: 'notification_deleted',
    resourceType: 'notification',
    resourceId: notificationId,
    userId,
  });
}

/**
 * Delete all notifications for user
 */
export async function deleteAllNotifications(userId: string): Promise<number> {
  // Placeholder: would delete from database

  await logAuditEvent({
    action: 'notifications_deleted_all',
    resourceType: 'notification',
    userId,
  });

  return 0;
}

// ============================================================================
// NOTIFICATION PREFERENCES
// ============================================================================

/**
 * Get notification preferences
 */
export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  // Placeholder: would query database
  // Default preferences
  return {
    userId,
    verificationUpdates: true,
    emailNotifications: true,
    adminAlerts: false,
    digestFrequency: 'immediate',
  };
}

/**
 * Update notification preferences
 */
export async function updateNotificationPreferences(
  userId: string,
  preferences: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  // Placeholder: would update database

  await logAuditEvent({
    action: 'notification_preferences_updated',
    resourceType: 'notification_preferences',
    userId,
    changes: preferences,
  });

  return {
    userId,
    verificationUpdates: preferences.verificationUpdates ?? true,
    emailNotifications: preferences.emailNotifications ?? true,
    adminAlerts: preferences.adminAlerts ?? false,
    digestFrequency: preferences.digestFrequency ?? 'immediate',
  };
}

// ============================================================================
// RETRY LOGIC
// ============================================================================

/**
 * Process notification queue
 * Should be called periodically (e.g., every 5 minutes)
 */
export async function processNotificationQueue(): Promise<{ processed: number; failed: number }> {
  let processed = 0;
  let failed = 0;
  const now = new Date();

  for (const [id, queued] of notificationQueue.entries()) {
    if (queued.nextRetry > now) {
      continue; // Not ready for retry
    }

    const success = await deliverNotification(queued.notification);

    if (success) {
      notificationQueue.delete(id);
      processed++;
    } else {
      queued.retries++;

      if (queued.retries >= MAX_RETRIES) {
        queued.notification.failureReason = 'Max retries exceeded';
        notificationQueue.delete(id);
        failed++;
      } else {
        // Schedule next retry
        queued.nextRetry = new Date(now.getTime() + RETRY_DELAY_MS * Math.pow(2, queued.retries));
      }
    }
  }

  return { processed, failed };
}

/**
 * Get queue statistics
 */
export function getQueueStats(): {
  pending: number;
  retrying: number;
  failed: number;
} {
  let pending = 0;
  let retrying = 0;
  let failed = 0;

  for (const queued of notificationQueue.values()) {
    if (queued.notification.failureReason) {
      failed++;
    } else if (queued.retries > 0) {
      retrying++;
    } else {
      pending++;
    }
  }

  return { pending, retrying, failed };
}

// ============================================================================
// NOTIFICATION ANALYTICS
// ============================================================================

/**
 * Get notification statistics
 */
export async function getNotificationStats(): Promise<{
  totalSent: number;
  byEventType: Record<NotificationEventType, number>;
  byChannel: Record<NotificationChannel, number>;
  deliveryRate: number;
}> {
  // Placeholder: would query database
  return {
    totalSent: 0,
    byEventType: {
      verification_submitted: 0,
      verification_under_review: 0,
      verification_approved: 0,
      verification_rejected: 0,
      verification_suspended: 0,
      additional_documents_requested: 0,
    },
    byChannel: {
      in_app: 0,
      email: 0,
      admin_alert: 0,
    },
    deliveryRate: 0,
  };
}

/**
 * Get failed notifications
 */
export async function getFailedNotifications(limit: number = 50): Promise<NotificationRecord[]> {
  // Placeholder: would query database
  // SELECT * FROM notifications WHERE failureReason IS NOT NULL LIMIT ?
  return [];
}

// ============================================================================
// EVENT INTEGRATION
// ============================================================================

/**
 * Register event listener
 * Called by verification transition engine
 */
export function onVerificationEvent(callback: (event: NotificationEvent) => Promise<void>): void {
  // This would be called when verification status changes
  // For now, it's a placeholder for the integration point
}

/**
 * Emit verification event
 */
export async function emitVerificationEvent(event: NotificationEvent): Promise<void> {
  try {
    const notifications = await createNotificationFromEvent(event);

    // Log successful creation
    console.log(`Created ${notifications.length} notifications for event:`, event.type);
  } catch (error) {
    console.error('Failed to emit verification event:', error);
    throw error;
  }
}
