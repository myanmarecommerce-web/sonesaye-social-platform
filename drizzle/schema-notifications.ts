/**
 * Notification Schema
 * Database tables for notification system
 */

import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
  varchar,
  enum as pgEnum,
  pgEnum as pgEnumType,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from './schema';
import { businesses } from './schema-marketplace';
import { businessProfiles } from './schema-business';

// ============================================================================
// ENUMS
// ============================================================================

export const notificationEventTypeEnum = pgEnum('notification_event_type', [
  'verification_submitted',
  'verification_under_review',
  'verification_approved',
  'verification_rejected',
  'verification_suspended',
  'additional_documents_requested',
]);

export const notificationChannelEnum = pgEnum('notification_channel', ['in_app', 'email', 'admin_alert']);

export const notificationStatusEnum = pgEnum('notification_status', [
  'pending',
  'delivered',
  'failed',
  'read',
  'deleted',
]);

// ============================================================================
// NOTIFICATIONS TABLE
// ============================================================================

export const notifications = pgTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    businessId: text('business_id').notNull(),
    userId: text('user_id').notNull(),
    eventType: notificationEventTypeEnum('event_type').notNull(),
    channel: notificationChannelEnum('channel').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    message: text('message').notNull(),
    metadata: jsonb('metadata'),
    isRead: boolean('is_read').default(false).notNull(),
    readAt: timestamp('read_at'),
    status: notificationStatusEnum('status').default('pending').notNull(),
    deliveredAt: timestamp('delivered_at'),
    failureReason: text('failure_reason'),
    retryCount: integer('retry_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('notifications_user_id_idx').on(table.userId),
    businessIdIdx: index('notifications_business_id_idx').on(table.businessId),
    eventTypeIdx: index('notifications_event_type_idx').on(table.eventType),
    channelIdx: index('notifications_channel_idx').on(table.channel),
    statusIdx: index('notifications_status_idx').on(table.status),
    isReadIdx: index('notifications_is_read_idx').on(table.isRead),
    createdAtIdx: index('notifications_created_at_idx').on(table.createdAt),
    userEventIdx: uniqueIndex('notifications_user_event_unique').on(table.userId, table.eventType),
  }),
);

// ============================================================================
// NOTIFICATION PREFERENCES TABLE
// ============================================================================

export const notificationPreferences = pgTable(
  'notification_preferences',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().unique(),
    verificationUpdates: boolean('verification_updates').default(true).notNull(),
    emailNotifications: boolean('email_notifications').default(true).notNull(),
    adminAlerts: boolean('admin_alerts').default(false).notNull(),
    digestFrequency: varchar('digest_frequency', { length: 20 }).default('immediate').notNull(),
    unsubscribedChannels: text('unsubscribed_channels').array().default([]).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('notification_preferences_user_id_idx').on(table.userId),
  }),
);

// ============================================================================
// NOTIFICATION DELIVERY LOG TABLE
// ============================================================================

export const notificationDeliveryLog = pgTable(
  'notification_delivery_log',
  {
    id: text('id').primaryKey(),
    notificationId: text('notification_id').notNull(),
    channel: notificationChannelEnum('channel').notNull(),
    status: notificationStatusEnum('status').default('pending').notNull(),
    deliveredAt: timestamp('delivered_at'),
    failureReason: text('failure_reason'),
    retryCount: integer('retry_count').default(0).notNull(),
    nextRetryAt: timestamp('next_retry_at'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    notificationIdIdx: index('notification_delivery_log_notification_id_idx').on(table.notificationId),
    channelIdx: index('notification_delivery_log_channel_idx').on(table.channel),
    statusIdx: index('notification_delivery_log_status_idx').on(table.status),
    nextRetryIdx: index('notification_delivery_log_next_retry_idx').on(table.nextRetryAt),
  }),
);

// ============================================================================
// NOTIFICATION TEMPLATES TABLE
// ============================================================================

export const notificationTemplates = pgTable(
  'notification_templates',
  {
    id: text('id').primaryKey(),
    eventType: notificationEventTypeEnum('event_type').notNull().unique(),
    channel: notificationChannelEnum('channel').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    messageTemplate: text('message_template').notNull(),
    metadata: jsonb('metadata'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    eventTypeChannelIdx: uniqueIndex('notification_templates_event_channel_unique').on(
      table.eventType,
      table.channel,
    ),
  }),
);

// ============================================================================
// ADMIN ALERTS TABLE
// ============================================================================

export const adminAlerts = pgTable(
  'admin_alerts',
  {
    id: text('id').primaryKey(),
    notificationId: text('notification_id').notNull(),
    severity: varchar('severity', { length: 20 }).default('info').notNull(),
    targetAdminIds: text('target_admin_ids').array().notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    message: text('message').notNull(),
    actionUrl: text('action_url'),
    isAcknowledged: boolean('is_acknowledged').default(false).notNull(),
    acknowledgedAt: timestamp('acknowledged_at'),
    acknowledgedBy: text('acknowledged_by'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    notificationIdIdx: index('admin_alerts_notification_id_idx').on(table.notificationId),
    severityIdx: index('admin_alerts_severity_idx').on(table.severity),
    isAcknowledgedIdx: index('admin_alerts_is_acknowledged_idx').on(table.isAcknowledged),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  business: one(businesses, {
    fields: [notifications.businessId],
    references: [businesses.id],
  }),
}));

export const notificationPreferencesRelations = relations(notificationPreferences, ({ one }) => ({
  user: one(users, {
    fields: [notificationPreferences.userId],
    references: [users.id],
  }),
}));

export const notificationDeliveryLogRelations = relations(notificationDeliveryLog, ({ one }) => ({
  notification: one(notifications, {
    fields: [notificationDeliveryLog.notificationId],
    references: [notifications.id],
  }),
}));

export const adminAlertsRelations = relations(adminAlerts, ({ one }) => ({
  notification: one(notifications, {
    fields: [adminAlerts.notificationId],
    references: [notifications.id],
  }),
}));

// ============================================================================
// TYPES
// ============================================================================

export type Notification = typeof notifications.$inferSelect;
export type NotificationInsert = typeof notifications.$inferInsert;
export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type NotificationPreferenceInsert = typeof notificationPreferences.$inferInsert;
export type NotificationDeliveryLog = typeof notificationDeliveryLog.$inferSelect;
export type NotificationDeliveryLogInsert = typeof notificationDeliveryLog.$inferInsert;
export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type NotificationTemplateInsert = typeof notificationTemplates.$inferInsert;
export type AdminAlert = typeof adminAlerts.$inferSelect;
export type AdminAlertInsert = typeof adminAlerts.$inferInsert;
