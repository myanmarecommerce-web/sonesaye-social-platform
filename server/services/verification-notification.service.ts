/**
 * Verification Notification Service
 * Event-driven notification system for verification workflow
 * Supports in-app, email, and admin alert channels
 */

import { db } from '../db';
import { Context } from '../_core/context';
import { logAuditEvent } from '../rbac/audit';
import { TRPCError } from '@trpc/server';
import { onTransitionEvent, type TransitionEvent } from './verification-transition.service';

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
}

export interface NotificationPreference {
  userId: string;
  channel: NotificationChannel;
  eventType: NotificationEventType;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// NOTIFICATION EVENT MAPPING
// ============================================================================

const EVENT_TEMPLATES: Record<NotificationEventType, { title: string; message: string }> = {
  verification_submitted: {
    title: 'Verification Submitted',
    message: 'Your business verification request has been submitted for review.',
  },
  verification_under_review: {
    title: 'Under Review',
    message: 'Your business verification is now under review by our team.',
  },
  verification_approved: {
    title: 'Verification Approved',
    message: 'Congratulations! Your business has been verified and approved.',
  },
  verification_rejected: {
    title: 'Verification Rejected',
    message: 'Your business verification was not approved. Please review the feedback and resubmit.',
  },
  verification_suspended: {
    title: 'Verification Suspended',
    message: 'Your business verification has been temporarily suspended. Please contact support.',
  },
  additional_documents_requested: {
    title: 'Additional Documents Required',
    message: 'We need additional documents to complete your verification. Please upload them.',
  },
};

// ============================================================================
// TRANSITION EVENT TO NOTIFICATION MAPPING
// ============================================================================

function mapTransitionToNotificationEvent(event: TransitionEvent): NotificationEvent | null {
  const eventTypeMap: Record<string, NotificationEventType> = {
    'draft->submitted': 'verification_submitted',
    'submitted->pending_review': 'verification_under_review',
    'pending_review->pending_review': 'additional_documents_requested',
    'submitted->approved': 'verification_approved',
    'pending_review->approved': 'verification_approved',
    'submitted->rejected': 'verification_rejected',
    'pending_review->rejected': 'verification_rejected',
    'submitted->suspended': 'verification_suspended',
    'pending_review->suspended': 'verification_suspended',
    'suspended->pending_review': 'verification_under_review',
  };

  const key = `${event.from}->${event.to}`;
  const eventType = eventTypeMap[key];

  if (!eventType) return null;

  return {
    type: eventType,
    verificationRequestId: event.verificationRequestId,
    businessId: event.businessId,
    userId: event.userId,
    metadata: event.metadata,
    timestamp: event.timestamp,
  };
}

// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================

/**
 * Initialize notification system
 * Registers listener for transition events
 */
export function initializeNotificationSystem(): void {
  onTransitionEvent(async (event: TransitionEvent) => {
    const notificationEvent = mapTransitionToNotificationEvent(event);
    if (notificationEvent) {
      await emitNotificationEvent(notificationEvent);
    }
  });
}

/**
 * Emit notification event to all channels
 */
export async function emitNotificationEvent(event: NotificationEvent): Promise<void> {
  // Get user preferences
  const preferences = await getUserNotificationPreferences(event.userId);

  // Send to enabled channels
  for (const pref of preferences) {
    if (pref.enabled && pref.eventType === event.type) {
      await sendNotification(event, pref.channel);
    }
  }
}

/**
 * Send notification through specific channel
 */
export async function sendNotification(event: NotificationEvent, channel: NotificationChannel): Promise<void> {
  const template = EVENT_TEMPLATES[event.type];

  const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  try {
    switch (channel) {
      case 'in_app':
        await sendInAppNotification(notificationId, event, template);
        break;
      case 'email':
        await sendEmailNotification(notificationId, event, template);
        break;
      case 'admin_alert':
        await sendAdminAlert(notificationId, event, template);
        break;
    }
  } catch (error) {
    console.error(`Failed to send ${channel} notification:`, error);
    await recordNotificationFailure(notificationId, channel, event, String(error));
  }
}

/**
 * Send in-app notification
 */
async function sendInAppNotification(
  notificationId: string,
  event: NotificationEvent,
  template: { title: string; message: string },
): Promise<void> {
  const now = new Date();

  // Store in database
  await db.insert(notificationRecords).values({
    id: notificationId,
    businessId: event.businessId,
    userId: event.userId,
    eventType: event.type,
    channel: 'in_app',
    title: template.title,
    message: template.message,
    metadata: event.metadata ? JSON.stringify(event.metadata) : null,
    isRead: false,
    readAt: null,
    deliveredAt: now,
    failureReason: null,
    retryCount: 0,
    createdAt: now,
  });

  // Log audit event
  await logAuditEvent({
    userId: event.userId,
    businessId: event.businessId,
    action: 'NOTIFICATION_SENT',
    entityType: 'notification',
    entityId: notificationId,
    changes: {
      channel: 'in_app',
      eventType: event.type,
      title: template.title,
    },
  });
}

/**
 * Send email notification
 * Placeholder for email service integration
 */
async function sendEmailNotification(
  notificationId: string,
  event: NotificationEvent,
  template: { title: string; message: string },
): Promise<void> {
  const now = new Date();

  // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
  // For now, just log the notification

  await db.insert(notificationRecords).values({
    id: notificationId,
    businessId: event.businessId,
    userId: event.userId,
    eventType: event.type,
    channel: 'email',
    title: template.title,
    message: template.message,
    metadata: event.metadata ? JSON.stringify(event.metadata) : null,
    isRead: false,
    readAt: null,
    deliveredAt: now,
    failureReason: null,
    retryCount: 0,
    createdAt: now,
  });

  // Log audit event
  await logAuditEvent({
    userId: event.userId,
    businessId: event.businessId,
    action: 'EMAIL_NOTIFICATION_SENT',
    entityType: 'notification',
    entityId: notificationId,
    changes: {
      channel: 'email',
      eventType: event.type,
    },
  });
}

/**
 * Send admin alert
 */
async function sendAdminAlert(
  notificationId: string,
  event: NotificationEvent,
  template: { title: string; message: string },
): Promise<void> {
  const now = new Date();

  // TODO: Integrate with admin alert system (Slack, PagerDuty, etc.)
  // For now, just log the notification

  await db.insert(notificationRecords).values({
    id: notificationId,
    businessId: event.businessId,
    userId: 'admin', // Alert goes to admin group
    eventType: event.type,
    channel: 'admin_alert',
    title: `[ADMIN] ${template.title}`,
    message: template.message,
    metadata: event.metadata ? JSON.stringify(event.metadata) : null,
    isRead: false,
    readAt: null,
    deliveredAt: now,
    failureReason: null,
    retryCount: 0,
    createdAt: now,
  });

  // Log audit event
  await logAuditEvent({
    userId: 'system',
    businessId: event.businessId,
    action: 'ADMIN_ALERT_SENT',
    entityType: 'notification',
    entityId: notificationId,
    changes: {
      channel: 'admin_alert',
      eventType: event.type,
    },
  });
}

/**
 * Record notification failure
 */
async function recordNotificationFailure(
  notificationId: string,
  channel: NotificationChannel,
  event: NotificationEvent,
  error: string,
): Promise<void> {
  const template = EVENT_TEMPLATES[event.type];
  const now = new Date();

  await db.insert(notificationRecords).values({
    id: notificationId,
    businessId: event.businessId,
    userId: event.userId,
    eventType: event.type,
    channel,
    title: template.title,
    message: template.message,
    metadata: event.metadata ? JSON.stringify(event.metadata) : null,
    isRead: false,
    readAt: null,
    deliveredAt: null,
    failureReason: error,
    retryCount: 0,
    createdAt: now,
  });
}

// ============================================================================
// NOTIFICATION RETRIEVAL
// ============================================================================

/**
 * Get notifications for user
 */
export async function getUserNotifications(
  userId: string,
  limit: number = 20,
  offset: number = 0,
): Promise<NotificationRecord[]> {
  // Placeholder - would query database
  return [];
}

/**
 * Get unread notification count
 */
export async function getUnreadNotificationCount(userId: string): Promise<number> {
  // Placeholder - would query database
  return 0;
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(ctx: Context, notificationId: string): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const now = new Date();

  // Placeholder - would update database
  // await db.update(notificationRecords)
  //   .set({ isRead: true, readAt: now })
  //   .where(nr => nr.id === notificationId);

  await logAuditEvent({
    userId: ctx.user.id,
    action: 'NOTIFICATION_READ',
    entityType: 'notification',
    entityId: notificationId,
  });
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(ctx: Context, userId: string): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  const now = new Date();

  // Placeholder - would update database
  // await db.update(notificationRecords)
  //   .set({ isRead: true, readAt: now })
  //   .where(nr => nr.userId === userId);

  await logAuditEvent({
    userId: ctx.user.id,
    action: 'ALL_NOTIFICATIONS_READ',
    entityType: 'notification',
  });
}

/**
 * Delete notification
 */
export async function deleteNotification(ctx: Context, notificationId: string): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  // Placeholder - would delete from database

  await logAuditEvent({
    userId: ctx.user.id,
    action: 'NOTIFICATION_DELETED',
    entityType: 'notification',
    entityId: notificationId,
  });
}

// ============================================================================
// NOTIFICATION PREFERENCES
// ============================================================================

/**
 * Get user notification preferences
 */
export async function getUserNotificationPreferences(userId: string): Promise<NotificationPreference[]> {
  // Placeholder - would query database
  // Return default preferences if none exist
  return getDefaultPreferences(userId);
}

/**
 * Get default notification preferences
 */
function getDefaultPreferences(userId: string): NotificationPreference[] {
  const now = new Date();
  const channels: NotificationChannel[] = ['in_app', 'email', 'admin_alert'];
  const eventTypes: NotificationEventType[] = [
    'verification_submitted',
    'verification_under_review',
    'verification_approved',
    'verification_rejected',
    'verification_suspended',
    'additional_documents_requested',
  ];

  const preferences: NotificationPreference[] = [];

  for (const channel of channels) {
    for (const eventType of eventTypes) {
      // Default: in_app and email enabled, admin_alert disabled
      const enabled = channel !== 'admin_alert';

      preferences.push({
        userId,
        channel,
        eventType,
        enabled,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return preferences;
}

/**
 * Update notification preference
 */
export async function updateNotificationPreference(
  ctx: Context,
  userId: string,
  channel: NotificationChannel,
  eventType: NotificationEventType,
  enabled: boolean,
): Promise<void> {
  if (!ctx.user) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Authentication required',
    });
  }

  if (ctx.user.id !== userId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Cannot update preferences for other users',
    });
  }

  const now = new Date();

  // Placeholder - would update database
  // await db.update(notificationPreferences)
  //   .set({ enabled, updatedAt: now })
  //   .where(np => np.userId === userId && np.channel === channel && np.eventType === eventType);

  await logAuditEvent({
    userId: ctx.user.id,
    action: 'NOTIFICATION_PREFERENCE_UPDATED',
    entityType: 'notification_preference',
    changes: {
      channel,
      eventType,
      enabled,
    },
  });
}

/**
 * Get notification statistics
 */
export async function getNotificationStats(userId: string): Promise<{
  totalNotifications: number;
  unreadCount: number;
  byEventType: Record<NotificationEventType, number>;
  byChannel: Record<NotificationChannel, number>;
}> {
  // Placeholder - would query database
  return {
    totalNotifications: 0,
    unreadCount: 0,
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
  };
}

// ============================================================================
// NOTIFICATION RETRY
// ============================================================================

/**
 * Retry failed notifications
 * Called periodically to retry failed deliveries
 */
export async function retryFailedNotifications(): Promise<void> {
  // Placeholder - would query failed notifications and retry
  // This should be called by a scheduled job
}

/**
 * Get failed notifications
 */
export async function getFailedNotifications(limit: number = 100): Promise<NotificationRecord[]> {
  // Placeholder - would query database
  return [];
}

// ============================================================================
// PLACEHOLDER DATABASE TABLES
// ============================================================================

const notificationRecords = {
  insert: async (data: any) => data,
  query: {
    notificationRecords: {
      findMany: async () => [],
      findFirst: async () => null,
    },
  },
};

const notificationPreferences = {
  update: async (data: any) => data,
  query: {
    notificationPreferences: {
      findMany: async () => [],
      findFirst: async () => null,
    },
  },
};
