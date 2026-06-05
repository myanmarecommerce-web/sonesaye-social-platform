/**
 * Socket.IO Event Definitions
 * Central definition of all Socket.IO events used in the application
 */

/**
 * User Presence Events
 */
export const USER_EVENTS = {
  ONLINE: 'user:online',
  OFFLINE: 'user:offline',
  STATUS_CHANGED: 'user:status-changed',
  PRESENCE_UPDATED: 'user:presence-updated',
} as const;

/**
 * Message Events
 */
export const MESSAGE_EVENTS = {
  CREATED: 'message:created',
  UPDATED: 'message:updated',
  DELETED: 'message:deleted',
} as const;

/**
 * Typing Events
 */
export const TYPING_EVENTS = {
  STARTED: 'typing:started',
  STOPPED: 'typing:stopped',
} as const;

/**
 * Reaction Events
 */
export const REACTION_EVENTS = {
  CREATED: 'reaction:created',
  REMOVED: 'reaction:removed',
} as const;

/**
 * Read Receipt Events
 */
export const READ_RECEIPT_EVENTS = {
  RECEIPT: 'read:receipt',
  CONVERSATION_READ: 'read:conversation',
} as const;

/**
 * Conversation Events
 */
export const CONVERSATION_EVENTS = {
  UPDATED: 'conversation:updated',
  MEMBER_ADDED: 'conversation:member-added',
  MEMBER_REMOVED: 'conversation:member-removed',
} as const;

/**
 * Notification Events
 */
export const NOTIFICATION_EVENTS = {
  RECEIVED: 'notification:received',
  DISMISSED: 'notification:dismissed',
} as const;

/**
 * Connection Events
 */
export const CONNECTION_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',
  ERROR: 'error',
} as const;

/**
 * Event Payload Types
 */

export interface UserOnlinePayload {
  userId: string;
  timestamp: Date;
}

export interface UserOfflinePayload {
  userId: string;
  timestamp: Date;
}

export interface UserStatusChangedPayload {
  userId: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  timestamp: Date;
}

export interface UserPresenceUpdatedPayload {
  userId: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  lastSeen?: Date;
  timestamp: Date;
}

export interface MessageCreatedPayload {
  messageId: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: Date;
}

export interface MessageUpdatedPayload {
  messageId: string;
  conversationId: string;
  content: string;
  editedAt: Date;
}

export interface MessageDeletedPayload {
  messageId: string;
  conversationId: string;
  deletedAt: Date;
}

export interface TypingStartedPayload {
  conversationId: string;
  userId: string;
  timestamp: Date;
}

export interface TypingStoppedPayload {
  conversationId: string;
  userId: string;
  timestamp: Date;
}

export interface ReactionCreatedPayload {
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  timestamp: Date;
}

export interface ReactionRemovedPayload {
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  timestamp: Date;
}

export interface ReadReceiptPayload {
  messageId: string;
  conversationId: string;
  userId: string;
  timestamp: Date;
}

export interface ReadConversationPayload {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  timestamp: Date;
}

export interface ConversationUpdatedPayload {
  conversationId: string;
  name?: string;
  description?: string;
  avatar?: string;
  updatedAt: Date;
}

export interface ConversationMemberAddedPayload {
  conversationId: string;
  userId: string;
  addedBy: string;
  timestamp: Date;
}

export interface ConversationMemberRemovedPayload {
  conversationId: string;
  userId: string;
  removedBy: string;
  timestamp: Date;
}

export interface NotificationReceivedPayload {
  notificationId: string;
  userId: string;
  type: string;
  title: string;
  content: string;
  timestamp: Date;
}

export interface NotificationDismissedPayload {
  notificationId: string;
  userId: string;
  dismissedAt: Date;
}

/**
 * All event types
 */
export const ALL_EVENTS = {
  ...USER_EVENTS,
  ...MESSAGE_EVENTS,
  ...TYPING_EVENTS,
  ...REACTION_EVENTS,
  ...READ_RECEIPT_EVENTS,
  ...CONVERSATION_EVENTS,
  ...NOTIFICATION_EVENTS,
  ...CONNECTION_EVENTS,
} as const;

/**
 * Event type union
 */
export type EventType = typeof ALL_EVENTS[keyof typeof ALL_EVENTS];

/**
 * Get all event names
 */
export function getAllEventNames(): string[] {
  return Object.values(ALL_EVENTS);
}

/**
 * Check if event is a user event
 */
export function isUserEvent(event: string): boolean {
  return Object.values(USER_EVENTS).includes(event as any);
}

/**
 * Check if event is a message event
 */
export function isMessageEvent(event: string): boolean {
  return Object.values(MESSAGE_EVENTS).includes(event as any);
}

/**
 * Check if event is a typing event
 */
export function isTypingEvent(event: string): boolean {
  return Object.values(TYPING_EVENTS).includes(event as any);
}

/**
 * Check if event is a reaction event
 */
export function isReactionEvent(event: string): boolean {
  return Object.values(REACTION_EVENTS).includes(event as any);
}

/**
 * Check if event is a read receipt event
 */
export function isReadReceiptEvent(event: string): boolean {
  return Object.values(READ_RECEIPT_EVENTS).includes(event as any);
}

/**
 * Check if event is a conversation event
 */
export function isConversationEvent(event: string): boolean {
  return Object.values(CONVERSATION_EVENTS).includes(event as any);
}

/**
 * Check if event is a notification event
 */
export function isNotificationEvent(event: string): boolean {
  return Object.values(NOTIFICATION_EVENTS).includes(event as any);
}
