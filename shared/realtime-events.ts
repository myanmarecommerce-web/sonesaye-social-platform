/**
 * Real-time Event Types and Schemas
 * Type-safe event definitions for Socket.IO communication
 */

import { z } from 'zod';

// ============================================================================
// PRESENCE EVENTS
// ============================================================================

export const PresenceEventSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(['online', 'offline', 'away']),
  lastSeen: z.date(),
  device: z.enum(['web', 'mobile', 'tablet']).optional(),
});

export type PresenceEvent = z.infer<typeof PresenceEventSchema>;

export const UserOnlineEventSchema = z.object({
  userId: z.string().uuid(),
  timestamp: z.date(),
  device: z.enum(['web', 'mobile', 'tablet']),
});

export type UserOnlineEvent = z.infer<typeof UserOnlineEventSchema>;

export const UserOfflineEventSchema = z.object({
  userId: z.string().uuid(),
  timestamp: z.date(),
});

export type UserOfflineEvent = z.infer<typeof UserOfflineEventSchema>;

export const UserTypingEventSchema = z.object({
  userId: z.string().uuid(),
  conversationId: z.string().uuid(),
  isTyping: z.boolean(),
  timestamp: z.date(),
});

export type UserTypingEvent = z.infer<typeof UserTypingEventSchema>;

// ============================================================================
// MESSENGER EVENTS
// ============================================================================

export const MessageEventSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
  content: z.string().min(1),
  type: z.enum(['text', 'image', 'video', 'voice', 'file']),
  attachments: z
    .array(
      z.object({
        id: z.string(),
        url: z.string().url(),
        type: z.string(),
        size: z.number(),
      })
    )
    .optional(),
  createdAt: z.date(),
  editedAt: z.date().optional(),
  deletedAt: z.date().optional(),
});

export type MessageEvent = z.infer<typeof MessageEventSchema>;

export const MessageReadEventSchema = z.object({
  messageId: z.string().uuid(),
  conversationId: z.string().uuid(),
  userId: z.string().uuid(),
  readAt: z.date(),
});

export type MessageReadEvent = z.infer<typeof MessageReadEventSchema>;

export const MessageDeliveredEventSchema = z.object({
  messageId: z.string().uuid(),
  conversationId: z.string().uuid(),
  deliveredAt: z.date(),
});

export type MessageDeliveredEvent = z.infer<typeof MessageDeliveredEventSchema>;

export const ConversationEventSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['direct', 'group']),
  participants: z.array(z.string().uuid()),
  name: z.string().optional(),
  avatar: z.string().url().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ConversationEvent = z.infer<typeof ConversationEventSchema>;

export const ConversationMemberEventSchema = z.object({
  conversationId: z.string().uuid(),
  userId: z.string().uuid(),
  action: z.enum(['joined', 'left', 'added', 'removed']),
  timestamp: z.date(),
});

export type ConversationMemberEvent = z.infer<typeof ConversationMemberEventSchema>;

// ============================================================================
// GROUP EVENTS
// ============================================================================

export const GroupPostEventSchema = z.object({
  id: z.string().uuid(),
  groupId: z.string().uuid(),
  authorId: z.string().uuid(),
  content: z.string(),
  createdAt: z.date(),
  action: z.enum(['created', 'updated', 'deleted']),
});

export type GroupPostEvent = z.infer<typeof GroupPostEventSchema>;

export const GroupMemberEventSchema = z.object({
  groupId: z.string().uuid(),
  userId: z.string().uuid(),
  action: z.enum(['joined', 'left', 'added', 'removed', 'banned']),
  timestamp: z.date(),
});

export type GroupMemberEvent = z.infer<typeof GroupMemberEventSchema>;

export const GroupAnnouncementEventSchema = z.object({
  id: z.string().uuid(),
  groupId: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  createdAt: z.date(),
  action: z.enum(['created', 'updated', 'deleted']),
});

export type GroupAnnouncementEvent = z.infer<typeof GroupAnnouncementEventSchema>;

// ============================================================================
// ENGAGEMENT EVENTS
// ============================================================================

export const LikeEventSchema = z.object({
  id: z.string().uuid(),
  targetType: z.enum(['post', 'comment', 'message']),
  targetId: z.string().uuid(),
  userId: z.string().uuid(),
  action: z.enum(['liked', 'unliked']),
  timestamp: z.date(),
});

export type LikeEvent = z.infer<typeof LikeEventSchema>;

export const CommentEventSchema = z.object({
  id: z.string().uuid(),
  postId: z.string().uuid(),
  authorId: z.string().uuid(),
  content: z.string(),
  createdAt: z.date(),
  action: z.enum(['created', 'updated', 'deleted']),
});

export type CommentEvent = z.infer<typeof CommentEventSchema>;

// ============================================================================
// NOTIFICATION EVENTS
// ============================================================================

export const NotificationEventSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.enum([
    'message',
    'like',
    'comment',
    'follow',
    'group_invite',
    'group_post',
    'mention',
    'system',
  ]),
  title: z.string(),
  content: z.string(),
  actionUrl: z.string().optional(),
  read: z.boolean().default(false),
  createdAt: z.date(),
});

export type NotificationEvent = z.infer<typeof NotificationEventSchema>;

// ============================================================================
// CALL EVENTS (Future: Video/Voice)
// ============================================================================

export const CallEventSchema = z.object({
  id: z.string().uuid(),
  callerId: z.string().uuid(),
  recipientId: z.string().uuid(),
  type: z.enum(['audio', 'video']),
  status: z.enum(['ringing', 'accepted', 'rejected', 'ended']),
  startedAt: z.date().optional(),
  endedAt: z.date().optional(),
});

export type CallEvent = z.infer<typeof CallEventSchema>;

// ============================================================================
// UNIFIED EVENT TYPE
// ============================================================================

export const RealtimeEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('presence'), data: PresenceEventSchema }),
  z.object({ type: z.literal('user:online'), data: UserOnlineEventSchema }),
  z.object({ type: z.literal('user:offline'), data: UserOfflineEventSchema }),
  z.object({ type: z.literal('user:typing'), data: UserTypingEventSchema }),
  z.object({ type: z.literal('message:new'), data: MessageEventSchema }),
  z.object({ type: z.literal('message:read'), data: MessageReadEventSchema }),
  z.object({ type: z.literal('message:delivered'), data: MessageDeliveredEventSchema }),
  z.object({ type: z.literal('conversation:created'), data: ConversationEventSchema }),
  z.object({ type: z.literal('conversation:member'), data: ConversationMemberEventSchema }),
  z.object({ type: z.literal('group:post'), data: GroupPostEventSchema }),
  z.object({ type: z.literal('group:member'), data: GroupMemberEventSchema }),
  z.object({ type: z.literal('group:announcement'), data: GroupAnnouncementEventSchema }),
  z.object({ type: z.literal('like'), data: LikeEventSchema }),
  z.object({ type: z.literal('comment'), data: CommentEventSchema }),
  z.object({ type: z.literal('notification'), data: NotificationEventSchema }),
  z.object({ type: z.literal('call'), data: CallEventSchema }),
]);

export type RealtimeEvent = z.infer<typeof RealtimeEventSchema>;

// ============================================================================
// EVENT HANDLERS
// ============================================================================

export type EventHandler<T> = (data: T) => Promise<void> | void;

export interface EventHandlerMap {
  'presence': EventHandler<PresenceEvent>;
  'user:online': EventHandler<UserOnlineEvent>;
  'user:offline': EventHandler<UserOfflineEvent>;
  'user:typing': EventHandler<UserTypingEvent>;
  'message:new': EventHandler<MessageEvent>;
  'message:read': EventHandler<MessageReadEvent>;
  'message:delivered': EventHandler<MessageDeliveredEvent>;
  'conversation:created': EventHandler<ConversationEvent>;
  'conversation:member': EventHandler<ConversationMemberEvent>;
  'group:post': EventHandler<GroupPostEvent>;
  'group:member': EventHandler<GroupMemberEvent>;
  'group:announcement': EventHandler<GroupAnnouncementEvent>;
  'like': EventHandler<LikeEvent>;
  'comment': EventHandler<CommentEvent>;
  'notification': EventHandler<NotificationEvent>;
  'call': EventHandler<CallEvent>;
}

// ============================================================================
// ROOM NAMING CONVENTIONS
// ============================================================================

/**
 * Room naming conventions for Socket.IO
 */
export const RoomNames = {
  // User rooms
  user: (userId: string) => `user:${userId}`,
  userNotifications: (userId: string) => `user:${userId}:notifications`,
  userPresence: (userId: string) => `user:${userId}:presence`,

  // Conversation rooms
  conversation: (conversationId: string) => `conversation:${conversationId}`,
  conversationTyping: (conversationId: string) => `conversation:${conversationId}:typing`,

  // Group rooms
  group: (groupId: string) => `group:${groupId}`,
  groupFeed: (groupId: string) => `group:${groupId}:feed`,
  groupMembers: (groupId: string) => `group:${groupId}:members`,

  // Post rooms
  post: (postId: string) => `post:${postId}`,
  postComments: (postId: string) => `post:${postId}:comments`,

  // System rooms
  system: 'system',
  notifications: 'notifications',
  presence: 'presence',
};
