import {
  pgTable,
  text,
  varchar,
  uuid,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  primaryKey,
  enum as pgEnum,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// ENUMS
// ============================================================================

export const messageTypeEnum = pgEnum('message_type', [
  'text',
  'image',
  'video',
  'voice',
  'file',
  'system',
]);

export const chatTypeEnum = pgEnum('chat_type', ['direct', 'group']);

// ============================================================================
// CONVERSATIONS TABLE
// ============================================================================

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: chatTypeEnum('type').notNull(), // 'direct' or 'group'
    name: varchar('name', { length: 255 }), // For group chats
    description: text('description'), // For group chats
    avatarUrl: text('avatar_url'), // For group chats
    createdBy: uuid('created_by').notNull(),
    
    // Metadata
    memberCount: integer('member_count').default(0),
    messageCount: integer('message_count').default(0),
    lastMessageAt: timestamp('last_message_at'),
    lastMessageContent: text('last_message_content'),
    lastMessageSenderId: uuid('last_message_sender_id'),
    
    // Settings
    isArchived: boolean('is_archived').default(false),
    isPinned: boolean('is_pinned').default(false),
    isMuted: boolean('is_muted').default(false),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    typeIdx: index('idx_conversations_type').on(table.type),
    createdByIdx: index('idx_conversations_created_by').on(table.createdBy),
    lastMessageAtIdx: index('idx_conversations_last_message_at').on(table.lastMessageAt),
    isArchivedIdx: index('idx_conversations_is_archived').on(table.isArchived),
  }),
);

// ============================================================================
// CONVERSATION MEMBERS TABLE
// ============================================================================

export const conversationMembers = pgTable(
  'conversation_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    userId: uuid('user_id').notNull(),
    
    // Member role
    role: varchar('role', { length: 50 }).default('member'), // 'admin', 'member'
    
    // Notification settings
    notificationLevel: varchar('notification_level', { length: 50 }).default('all'), // 'all', 'mentions', 'none'
    isMuted: boolean('is_muted').default(false),
    
    // Status
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
    leftAt: timestamp('left_at'),
    
    // Last read
    lastReadMessageId: uuid('last_read_message_id'),
    lastReadAt: timestamp('last_read_at'),
    
    // Unread count
    unreadCount: integer('unread_count').default(0),
  },
  (table) => ({
    conversationIdIdx: index('idx_conv_members_conversation_id').on(table.conversationId),
    userIdIdx: index('idx_conv_members_user_id').on(table.userId),
    uniqueIdx: index('idx_conv_members_unique').on(table.conversationId, table.userId),
  }),
);

// ============================================================================
// MESSAGES TABLE
// ============================================================================

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    senderId: uuid('sender_id').notNull(),
    
    // Message content
    type: messageTypeEnum('type').notNull().default('text'),
    content: text('content'),
    
    // Media
    mediaUrl: text('media_url'),
    mediaType: varchar('media_type', { length: 50 }), // 'image', 'video', 'audio', 'file'
    mediaThumbnailUrl: text('media_thumbnail_url'),
    mediaSize: integer('media_size'), // bytes
    mediaDuration: integer('media_duration'), // seconds (for audio/video)
    
    // Reply to
    replyToMessageId: uuid('reply_to_message_id'),
    
    // Mentions
    mentions: jsonb('mentions'), // [{ userId, username }]
    
    // Reactions
    reactions: jsonb('reactions'), // { emoji: [userId, ...] }
    
    // Status
    isEdited: boolean('is_edited').default(false),
    editedAt: timestamp('edited_at'),
    isDeleted: boolean('is_deleted').default(false),
    deletedAt: timestamp('deleted_at'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    conversationIdIdx: index('idx_messages_conversation_id').on(table.conversationId),
    senderIdIdx: index('idx_messages_sender_id').on(table.senderId),
    createdAtIdx: index('idx_messages_created_at').on(table.createdAt),
    typeIdx: index('idx_messages_type').on(table.type),
    isDeletedIdx: index('idx_messages_is_deleted').on(table.isDeleted),
  }),
);

// ============================================================================
// MESSAGE READS TABLE
// ============================================================================

export const messageReads = pgTable(
  'message_reads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id').notNull(),
    userId: uuid('user_id').notNull(),
    readAt: timestamp('read_at').defaultNow().notNull(),
  },
  (table) => ({
    messageIdIdx: index('idx_message_reads_message_id').on(table.messageId),
    userIdIdx: index('idx_message_reads_user_id').on(table.userId),
    uniqueIdx: index('idx_message_reads_unique').on(table.messageId, table.userId),
  }),
);

// ============================================================================
// TYPING INDICATORS TABLE
// ============================================================================

export const typingIndicators = pgTable(
  'typing_indicators',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    userId: uuid('user_id').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
  },
  (table) => ({
    conversationIdIdx: index('idx_typing_indicators_conversation_id').on(table.conversationId),
    userIdIdx: index('idx_typing_indicators_user_id').on(table.userId),
  }),
);

// ============================================================================
// ONLINE STATUS TABLE
// ============================================================================

export const onlineStatus = pgTable(
  'online_status',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().unique(),
    isOnline: boolean('is_online').default(false),
    lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
    deviceType: varchar('device_type', { length: 50 }), // 'mobile', 'desktop', 'web'
    socketId: varchar('socket_id', { length: 255 }), // Socket.IO connection ID
  },
  (table) => ({
    userIdIdx: index('idx_online_status_user_id').on(table.userId),
    isOnlineIdx: index('idx_online_status_is_online').on(table.isOnline),
  }),
);

// ============================================================================
// CONVERSATION SETTINGS TABLE
// ============================================================================

export const conversationSettings = pgTable(
  'conversation_settings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull().unique(),
    
    // Permissions
    allowMembersToAdd: boolean('allow_members_to_add').default(true),
    allowMembersToRemove: boolean('allow_members_to_remove').default(false),
    allowMembersToChangeInfo: boolean('allow_members_to_change_info').default(false),
    
    // Features
    enableVoiceNotes: boolean('enable_voice_notes').default(true),
    enableMediaSharing: boolean('enable_media_sharing').default(true),
    enableFileSharing: boolean('enable_file_sharing').default(true),
    enableReactions: boolean('enable_reactions').default(true),
    
    // Moderation
    requireApprovalToJoin: boolean('require_approval_to_join').default(false),
    disableNotifications: boolean('disable_notifications').default(false),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    conversationIdIdx: index('idx_conv_settings_conversation_id').on(table.conversationId),
  }),
);

// ============================================================================
// BLOCKED USERS TABLE
// ============================================================================

export const blockedUsers = pgTable(
  'blocked_users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    blockedUserId: uuid('blocked_user_id').notNull(),
    reason: text('reason'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_blocked_users_user_id').on(table.userId),
    blockedUserIdIdx: index('idx_blocked_users_blocked_user_id').on(table.blockedUserId),
    uniqueIdx: index('idx_blocked_users_unique').on(table.userId, table.blockedUserId),
  }),
);

// ============================================================================
// CALL HISTORY TABLE
// ============================================================================

export const callHistory = pgTable(
  'call_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id').notNull(),
    initiatorId: uuid('initiator_id').notNull(),
    
    // Call details
    callType: varchar('call_type', { length: 50 }).notNull(), // 'voice', 'video'
    status: varchar('status', { length: 50 }).notNull(), // 'initiated', 'ringing', 'accepted', 'rejected', 'missed', 'ended'
    
    // Duration
    startedAt: timestamp('started_at'),
    endedAt: timestamp('ended_at'),
    duration: integer('duration'), // seconds
    
    // Participants
    participants: jsonb('participants'), // [{ userId, joinedAt, leftAt }]
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    conversationIdIdx: index('idx_call_history_conversation_id').on(table.conversationId),
    initiatorIdIdx: index('idx_call_history_initiator_id').on(table.initiatorId),
    statusIdx: index('idx_call_history_status').on(table.status),
    createdAtIdx: index('idx_call_history_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// CHAT NOTIFICATIONS TABLE
// ============================================================================

export const chatNotifications = pgTable(
  'chat_notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    conversationId: uuid('conversation_id').notNull(),
    messageId: uuid('message_id'),
    
    // Notification type
    type: varchar('type', { length: 50 }).notNull(), // 'message', 'mention', 'call', 'system'
    title: varchar('title', { length: 255 }).notNull(),
    body: text('body'),
    
    // Status
    isRead: boolean('is_read').default(false),
    readAt: timestamp('read_at'),
    
    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('idx_chat_notifications_user_id').on(table.userId),
    conversationIdIdx: index('idx_chat_notifications_conversation_id').on(table.conversationId),
    isReadIdx: index('idx_chat_notifications_is_read').on(table.isRead),
    createdAtIdx: index('idx_chat_notifications_created_at').on(table.createdAt),
  }),
);

// ============================================================================
// RELATIONS
// ============================================================================

export const conversationsRelations = relations(conversations, ({ many }) => ({
  members: many(conversationMembers),
  messages: many(messages),
  settings: many(conversationSettings),
  calls: many(callHistory),
}));

export const conversationMembersRelations = relations(conversationMembers, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationMembers.conversationId],
    references: [conversations.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  reads: many(messageReads),
}));

export const messageReadsRelations = relations(messageReads, ({ one }) => ({
  message: one(messages, {
    fields: [messageReads.messageId],
    references: [messages.id],
  }),
}));

export const conversationSettingsRelations = relations(conversationSettings, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationSettings.conversationId],
    references: [conversations.id],
  }),
}));

export const callHistoryRelations = relations(callHistory, ({ one }) => ({
  conversation: one(conversations, {
    fields: [callHistory.conversationId],
    references: [conversations.id],
  }),
}));
