/**
 * Message Notification Service
 * Handles all notification events for Messenger (Sonesaye Chat)
 * Integrates with existing notification infrastructure
 */

import { createNotification, type CreateNotificationInput } from './notification-service';
import { db } from '../db';
import { eq, and, inArray } from 'drizzle-orm';
import { users } from '../../drizzle/schema';
import { conversations, messages } from '../../drizzle/schema-chat';

// ============================================================================
// TYPES
// ============================================================================

export interface NotificationResult {
  success: boolean;
  notificationsCreated: number;
  notificationIds: string[];
  errors?: string[];
}

export interface NotificationMetadata {
  conversationId?: string;
  messageId?: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  conversationName?: string;
  conversationAvatar?: string;
  conversationType?: 'direct' | 'group';
  invitedByUserId?: string;
  inviterName?: string;
  inviterAvatar?: string;
  mentionedUserIds?: string[];
  reactorId?: string;
  reactorName?: string;
  reactorAvatar?: string;
  emoji?: string;
  replyToMessageId?: string;
  readByUserId?: string;
  readerName?: string;
  readerAvatar?: string;
  newRole?: string;
  previousRole?: string;
  changedByUserId?: string;
  changerName?: string;
  changerAvatar?: string;
  [key: string]: any;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class MessageNotificationService {
  /**
   * Optional user fetcher for dependency injection (useful for testing)
   */
  private userFetcher: ((userId: string) => Promise<any>) | null = null;

  /**
   * Set a custom user fetcher (for testing or caching)
   */
  setUserFetcher(fetcher: (userId: string) => Promise<any>) {
    this.userFetcher = fetcher;
  }

  /**
   * Get user data (with optional custom fetcher)
   */
  private async getUser(userId: string) {
    if (this.userFetcher) {
      return this.userFetcher(userId);
    }
    const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return result[0] || null;
  }

  /**
   * Notify recipient of a new direct message
   */
  async notifyDirectMessage(
    messageId: string,
    conversationId: string,
    senderId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message and conversation
      const messageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (!messageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Message not found'] };
      }

      const conversationResult = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .limit(1);

      if (!conversationResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Conversation not found'] };
      }

      const message = messageResult[0];
      const conversation = conversationResult[0];

      // Get sender info
      const sender = await this.getUser(senderId);
      if (!sender) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Sender not found'] };
      }

      // Find recipient (the other participant in direct message)
      const participantIds = conversation.participantIds as string[];
      const recipientId = participantIds.find((id) => id !== senderId);

      if (!recipientId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Recipient not found'] };
      }

      // Create notification
      const notificationId = await this.createUserNotification(
        recipientId,
        'message_new',
        `New message from ${sender.displayName || 'Unknown'}`,
        message.content || '[Message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.profilePicture,
          conversationType: 'direct',
        },
        businessId,
      );

      if (!notificationId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Failed to create notification'] };
      }

      return { success: true, notificationsCreated: 1, notificationIds: [notificationId] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify all group members of a new message (except sender)
   */
  async notifyGroupMessage(
    messageId: string,
    conversationId: string,
    senderId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message and conversation
      const messageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (!messageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Message not found'] };
      }

      const conversationResult = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .limit(1);

      if (!conversationResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Conversation not found'] };
      }

      const message = messageResult[0];
      const conversation = conversationResult[0];

      // Get sender info
      const sender = await this.getUser(senderId);
      if (!sender) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Sender not found'] };
      }

      // Get all members except sender
      const participantIds = (conversation.participantIds as string[]) || [];
      const recipientIds = participantIds.filter((id) => id !== senderId);

      if (recipientIds.length === 0) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Create bulk notifications
      const result = await this.createBulkNotifications(
        recipientIds,
        'message_new',
        `New message in ${conversation.name || 'group'}`,
        message.content || '[Message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.profilePicture,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatar,
          conversationType: 'group',
        },
        businessId,
      );

      return {
        success: result.notificationIds.length > 0,
        notificationsCreated: result.notificationIds.length,
        notificationIds: result.notificationIds,
        errors: result.failedUserIds.length > 0 ? [`Failed for ${result.failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify users who are mentioned in a message
   */
  async notifyMention(
    messageId: string,
    conversationId: string,
    senderId: string,
    mentionedUserIds: string[],
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      if (!mentionedUserIds || mentionedUserIds.length === 0) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Get message
      const messageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (!messageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Message not found'] };
      }

      const message = messageResult[0];

      // Get sender info
      const sender = await this.getUser(senderId);
      if (!sender) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Sender not found'] };
      }

      // Filter out sender from mentioned users
      const recipientIds = mentionedUserIds.filter((id) => id !== senderId);

      if (recipientIds.length === 0) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Create bulk notifications
      const result = await this.createBulkNotifications(
        recipientIds,
        'message_mention',
        `${sender.displayName || 'Someone'} mentioned you`,
        message.content || '[Message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.profilePicture,
          mentionedUserIds: recipientIds,
        },
        businessId,
      );

      return {
        success: result.notificationIds.length > 0,
        notificationsCreated: result.notificationIds.length,
        notificationIds: result.notificationIds,
        errors: result.failedUserIds.length > 0 ? [`Failed for ${result.failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify message author when someone reacts to their message
   */
  async notifyReaction(
    messageId: string,
    conversationId: string,
    reactorId: string,
    emoji: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message
      const messageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (!messageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Message not found'] };
      }

      const message = messageResult[0];
      const authorId = message.senderId;

      // Prevent self-reaction notifications
      if (reactorId === authorId) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Get reactor info
      const reactor = await this.getUser(reactorId);
      if (!reactor) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Reactor not found'] };
      }

      // Create notification
      const notificationId = await this.createUserNotification(
        authorId,
        'message_reaction',
        `${reactor.displayName || 'Someone'} reacted with ${emoji}`,
        'Message reaction',
        {
          conversationId,
          messageId,
          reactorId,
          reactorName: reactor.displayName,
          reactorAvatar: reactor.profilePicture,
          emoji,
        },
        businessId,
      );

      if (!notificationId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Failed to create notification'] };
      }

      return { success: true, notificationsCreated: 1, notificationIds: [notificationId] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify message author when someone replies to their message
   */
  async notifyReply(
    messageId: string,
    replyToMessageId: string,
    conversationId: string,
    replierId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get original message
      const originalMessageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, replyToMessageId))
        .limit(1);

      if (!originalMessageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Original message not found'] };
      }

      const originalMessage = originalMessageResult[0];
      const authorId = originalMessage.senderId;

      // Prevent self-reply notifications
      if (replierId === authorId) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Get replier info
      const replier = await this.getUser(replierId);
      if (!replier) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Replier not found'] };
      }

      // Create notification
      const notificationId = await this.createUserNotification(
        authorId,
        'message_reply',
        `${replier.displayName || 'Someone'} replied to your message`,
        originalMessage.content || '[Message]',
        {
          conversationId,
          messageId,
          replyToMessageId,
          replierId,
          replierName: replier.displayName,
          replierAvatar: replier.profilePicture,
        },
        businessId,
      );

      if (!notificationId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Failed to create notification'] };
      }

      return { success: true, notificationsCreated: 1, notificationIds: [notificationId] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify message author when their message is read
   */
  async notifyReadReceipt(
    messageId: string,
    conversationId: string,
    readByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message
      const messageResult = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (!messageResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Message not found'] };
      }

      const message = messageResult[0];
      const authorId = message.senderId;

      // Prevent self-read notifications
      if (readByUserId === authorId) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Get reader info
      const reader = await this.getUser(readByUserId);
      if (!reader) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Reader not found'] };
      }

      // Create notification
      const notificationId = await this.createUserNotification(
        authorId,
        'message_read',
        `${reader.displayName || 'Someone'} read your message`,
        'Read receipt',
        {
          conversationId,
          messageId,
          readByUserId,
          readerName: reader.displayName,
          readerAvatar: reader.profilePicture,
        },
        businessId,
      );

      if (!notificationId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Failed to create notification'] };
      }

      return { success: true, notificationsCreated: 1, notificationIds: [notificationId] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify a user when invited to a group conversation
   */
  async notifyGroupInvitation(
    conversationId: string,
    invitedUserId: string,
    invitedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation
      const conversationResult = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .limit(1);

      if (!conversationResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Conversation not found'] };
      }

      const conversation = conversationResult[0];

      // Get inviter info
      const inviter = await this.getUser(invitedByUserId);
      if (!inviter) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Inviter not found'] };
      }

      // Create notification
      const notificationId = await this.createUserNotification(
        invitedUserId,
        'group_invitation',
        `${inviter.displayName || 'Someone'} invited you to ${conversation.name || 'a group'}`,
        `Join ${conversation.name || 'the group'}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatar,
          invitedByUserId,
          inviterName: inviter.displayName,
          inviterAvatar: inviter.profilePicture,
        },
        businessId,
      );

      if (!notificationId) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Failed to create notification'] };
      }

      return { success: true, notificationsCreated: 1, notificationIds: [notificationId] };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify all group members when a user is added
   */
  async notifyUserAdded(
    conversationId: string,
    addedUserId: string,
    addedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation
      const conversationResult = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .limit(1);

      if (!conversationResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Conversation not found'] };
      }

      const conversation = conversationResult[0];

      // Get added user and adder info
      const addedUser = await this.getUser(addedUserId);
      const adder = await this.getUser(addedByUserId);

      if (!addedUser || !adder) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['User not found'] };
      }

      // Get all members except the newly added user
      const participantIds = (conversation.participantIds as string[]) || [];
      const recipientIds = participantIds.filter((id) => id !== addedUserId);

      if (recipientIds.length === 0) {
        return { success: true, notificationsCreated: 0, notificationIds: [] };
      }

      // Create bulk notifications
      const result = await this.createBulkNotifications(
        recipientIds,
        'group_member_added',
        `${addedUser.displayName || 'A user'} was added to ${conversation.name || 'the group'}`,
        `Added by ${adder.displayName || 'an admin'}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatar,
          addedUserId,
          addedUserName: addedUser.displayName,
          addedUserAvatar: addedUser.profilePicture,
          addedByUserId,
          adderName: adder.displayName,
          adderAvatar: adder.profilePicture,
        },
        businessId,
      );

      return {
        success: result.notificationIds.length > 0,
        notificationsCreated: result.notificationIds.length,
        notificationIds: result.notificationIds,
        errors: result.failedUserIds.length > 0 ? [`Failed for ${result.failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Notify removed user and remaining members when a user is removed
   */
  async notifyUserRemoved(
    conversationId: string,
    removedUserId: string,
    removedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation
      const conversationResult = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId))
        .limit(1);

      if (!conversationResult[0]) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['Conversation not found'] };
      }

      const conversation = conversationResult[0];

      // Get removed user and remover info
      const removedUser = await this.getUser(removedUserId);
      const remover = await this.getUser(removedByUserId);

      if (!removedUser || !remover) {
        return { success: false, notificationsCreated: 0, notificationIds: [], errors: ['User not found'] };
      }

      const notificationIds: string[] = [];
      const failedUserIds: string[] = [];

      // Notify removed user
      const removedUserNotifId = await this.createUserNotification(
        removedUserId,
        'group_member_removed',
        `You were removed from ${conversation.name || 'a group'}`,
        `Removed by ${remover.displayName || 'an admin'}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatar,
          removedUserId,
          removedByUserId,
          removerName: remover.displayName,
          removerAvatar: remover.profilePicture,
        },
        businessId,
      );

      if (removedUserNotifId) {
        notificationIds.push(removedUserNotifId);
      } else {
        failedUserIds.push(removedUserId);
      }

      // Notify remaining members
      const participantIds = (conversation.participantIds as string[]) || [];
      const recipientIds = participantIds.filter((id) => id !== removedUserId);

      if (recipientIds.length > 0) {
        const result = await this.createBulkNotifications(
          recipientIds,
          'group_member_removed',
          `${removedUser.displayName || 'A user'} was removed from ${conversation.name || 'the group'}`,
          `Removed by ${remover.displayName || 'an admin'}`,
          {
            conversationId,
            conversationName: conversation.name,
            conversationAvatar: conversation.avatar,
            removedUserId,
            removedUserName: removedUser.displayName,
            removedUserAvatar: removedUser.profilePicture,
            removedByUserId,
            removerName: remover.displayName,
            removerAvatar: remover.profilePicture,
          },
          businessId,
        );

        notificationIds.push(...result.notificationIds);
        failedUserIds.push(...result.failedUserIds);
      }

      return {
        success: notificationIds.length > 0,
        notificationsCreated: notificationIds.length,
        notificationIds,
        errors: failedUserIds.length > 0 ? [`Failed for ${failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, notificationsCreated: 0, notificationIds: [], errors: [errorMsg] };
    }
  }

  /**
   * Create a notification for a single user
   */
  private async createUserNotification(
    userId: string,
    eventType: string,
    title: string,
    message: string,
    metadata: NotificationMetadata,
    businessId: string,
  ): Promise<string | null> {
    try {
      const notification = await createNotification({
        businessId,
        userId,
        eventType,
        channel: 'in_app',
        title,
        message,
        metadata,
      });

      return notification.id;
    } catch (error) {
      console.error(`Error notifying user ${userId}:`, error);
      return null;
    }
  }

  /**
   * Create notifications for multiple users efficiently
   */
  private async createBulkNotifications(
    userIds: string[],
    eventType: string,
    title: string,
    message: string,
    metadata: NotificationMetadata,
    businessId: string,
  ): Promise<{ notificationIds: string[]; failedUserIds: string[] }> {
    const notificationIds: string[] = [];
    const failedUserIds: string[] = [];

    // Create notifications in parallel
    const promises = userIds.map((userId) =>
      this.createUserNotification(userId, eventType, title, message, metadata, businessId),
    );

    const results = await Promise.allSettled(promises);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) {
        notificationIds.push(result.value);
      } else {
        failedUserIds.push(userIds[index]);
      }
    });

    return { notificationIds, failedUserIds };
  }
}

// Export singleton instance
export const messageNotificationService = new MessageNotificationService();
