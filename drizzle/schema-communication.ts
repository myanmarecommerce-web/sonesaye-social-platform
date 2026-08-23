/**
 * Universal Communication Layer Schema
 * Core platform layer for all communication
 */

import {
  pgTable,
  text,
  varchar,
  integer,
  timestamp,
  boolean,
  decimal,
  index,
  foreignKey,
  unique,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

/**
 * Communication Type Enum
 */
export const communicationTypeEnum = pgEnum('communication_type', [
  'direct_message',
  'group_message',
  'comment',
  'reply',
  'live_chat',
  'live_comment',
  'live_qa',
  'notification',
  'announcement',
  'business_message',
  'order_message',
  'support_message',
]);

/**
 * Message Status Enum
 */
export const messageStatusEnum = pgEnum('message_status', [
  'pending',
  'sent',
  'delivered',
  'read',
  'failed',
  'archived',
  'deleted',
]);

/**
 * Delivery Status Enum
 */
export const deliveryStatusEnum = pgEnum('delivery_status', [
  'pending',
  'delivered',
  'failed',
  'expired',
]);

/**
 * Communication Permission Enum
 */
export const communicationPermissionEnum = pgEnum('communication_permission', [
  'public',
  'friends',
  'followers',
  'private',
  'business',
  'restricted',
]);

/**
 * Conversations Table
 */
export const conversations = pgTable(
  'conversations',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    type: communicationTypeEnum('type').notNull(),
    title: varchar('title', { length: 255 }),
    description: text('description'),
    createdBy: varchar('created_by', { length: 36 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
    archivedAt: timestamp('archived_at'),
    isArchived: boolean('is_archived').default(false),
    metadata: jsonb('metadata').default('{}'),
  },
  (table) => ({
    typeIdx: index('conversations_type_idx').on(table.type),
    createdByIdx: index('conversations_created_by_idx').on(table.createdBy),
    createdAtIdx: index('conversations_created_at_idx').on(table.createdAt),
  })
);

/**
 * Conversation Participants Table
 */
export const conversationParticipants = pgTable(
  'conversation_participants',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    conversationId: varchar('conversation_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    role: varchar('role', { length: 50 }).default('member'), // admin, moderator, member
    joinedAt: timestamp('joined_at').defaultNow(),
    leftAt: timestamp('left_at'),
    isActive: boolean('is_active').default(true),
    mutedUntil: timestamp('muted_until'),
    isMuted: boolean('is_muted').default(false),
  },
  (table) => ({
    conversationIdIdx: index('conversation_participants_conversation_id_idx').on(
      table.conversationId
    ),
    userIdIdx: index('conversation_participants_user_id_idx').on(table.userId),
    uniqueParticipant: unique('unique_conversation_participant').on(
      table.conversationId,
      table.userId
    ),
  })
);

/**
 * Messages Table
 */
export const messages = pgTable(
  'messages',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    conversationId: varchar('conversation_id', { length: 36 }).notNull(),
    senderId: varchar('sender_id', { length: 36 }).notNull(),
    originalLanguage: varchar('original_language', { length: 10 }).default('en'),
    content: text('content').notNull(),
    translatedContent: jsonb('translated_content').default('{}'), // { [lang]: translation }
    contentType: varchar('content_type', { length: 50 }).default('text'), // text, image, video, file
    attachments: jsonb('attachments').default('[]'),
    status: messageStatusEnum('status').default('pending'),
    mentions: jsonb('mentions').default('[]'), // Array of mentioned user IDs
    replyToId: varchar('reply_to_id', { length: 36 }),
    threadId: varchar('thread_id', { length: 36 }),
    isEdited: boolean('is_edited').default(false),
    editedAt: timestamp('edited_at'),
    isDeleted: boolean('is_deleted').default(false),
    deletedAt: timestamp('deleted_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    conversationIdIdx: index('messages_conversation_id_idx').on(table.conversationId),
    senderIdIdx: index('messages_sender_id_idx').on(table.senderId),
    threadIdIdx: index('messages_thread_id_idx').on(table.threadId),
    createdAtIdx: index('messages_created_at_idx').on(table.createdAt),
    statusIdx: index('messages_status_idx').on(table.status),
  })
);

/**
 * Message Read Status Table
 */
export const messageReadStatus = pgTable(
  'message_read_status',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    messageId: varchar('message_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    readAt: timestamp('read_at'),
    isRead: boolean('is_read').default(false),
  },
  (table) => ({
    messageIdIdx: index('message_read_status_message_id_idx').on(table.messageId),
    userIdIdx: index('message_read_status_user_id_idx').on(table.userId),
    uniqueReadStatus: unique('unique_message_read_status').on(
      table.messageId,
      table.userId
    ),
  })
);

/**
 * Message Reactions Table
 */
export const messageReactions = pgTable(
  'message_reactions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    messageId: varchar('message_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    reaction: varchar('reaction', { length: 50 }).notNull(), // emoji or reaction name
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    messageIdIdx: index('message_reactions_message_id_idx').on(table.messageId),
    userIdIdx: index('message_reactions_user_id_idx').on(table.userId),
    uniqueReaction: unique('unique_message_reaction').on(
      table.messageId,
      table.userId,
      table.reaction
    ),
  })
);

/**
 * Typing Indicators Table
 */
export const typingIndicators = pgTable(
  'typing_indicators',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    conversationId: varchar('conversation_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    isTyping: boolean('is_typing').default(true),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    conversationIdIdx: index('typing_indicators_conversation_id_idx').on(
      table.conversationId
    ),
    userIdIdx: index('typing_indicators_user_id_idx').on(table.userId),
  })
);

/**
 * Communication Preferences Table
 */
export const communicationPreferences = pgTable(
  'communication_preferences',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull().unique(),
    allowDirectMessages: boolean('allow_direct_messages').default(true),
    allowGroupMessages: boolean('allow_group_messages').default(true),
    allowNotifications: boolean('allow_notifications').default(true),
    autoTranslate: boolean('auto_translate').default(true),
    showOriginalContent: boolean('show_original_content').default(true),
    blockedUsers: jsonb('blocked_users').default('[]'),
    mutedConversations: jsonb('muted_conversations').default('[]'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('communication_preferences_user_id_idx').on(table.userId),
  })
);

/**
 * Communication Audit Logs Table
 */
export const communicationAuditLogs = pgTable(
  'communication_audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }),
    action: varchar('action', { length: 100 }).notNull(),
    conversationId: varchar('conversation_id', { length: 36 }),
    messageId: varchar('message_id', { length: 36 }),
    details: text('details'), // JSON
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('communication_audit_logs_user_id_idx').on(table.userId),
    actionIdx: index('communication_audit_logs_action_idx').on(table.action),
    createdAtIdx: index('communication_audit_logs_created_at_idx').on(table.createdAt),
  })
);

/**
 * Communication Spam Reports Table
 */
export const communicationSpamReports = pgTable(
  'communication_spam_reports',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    reportedBy: varchar('reported_by', { length: 36 }).notNull(),
    reportedUser: varchar('reported_user', { length: 36 }).notNull(),
    messageId: varchar('message_id', { length: 36 }),
    reason: varchar('reason', { length: 255 }).notNull(),
    status: varchar('status', { length: 50 }).default('pending'), // pending, investigating, resolved, dismissed
    createdAt: timestamp('created_at').defaultNow(),
    resolvedAt: timestamp('resolved_at'),
  },
  (table) => ({
    reportedByIdx: index('communication_spam_reports_reported_by_idx').on(
      table.reportedBy
    ),
    reportedUserIdx: index('communication_spam_reports_reported_user_idx').on(
      table.reportedUser
    ),
    statusIdx: index('communication_spam_reports_status_idx').on(table.status),
  })
);

/**
 * Communication Rate Limits Table
 */
export const communicationRateLimits = pgTable(
  'communication_rate_limits',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 }).notNull(),
    conversationId: varchar('conversation_id', { length: 36 }),
    messageCount: integer('message_count').default(0),
    resetAt: timestamp('reset_at'),
    isLimited: boolean('is_limited').default(false),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('communication_rate_limits_user_id_idx').on(table.userId),
    conversationIdIdx: index('communication_rate_limits_conversation_id_idx').on(
      table.conversationId
    ),
  })
);
