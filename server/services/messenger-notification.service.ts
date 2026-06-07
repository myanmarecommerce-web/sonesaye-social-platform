/**
 * Messenger Notification Service
 * Handles all notification events for Messenger (Sonesaye Chat)
 * Integrates with existing notification infrastructure
 */

import { createNotification, getNotificationPreferences } from './notification-service';
import { ConversationRepository } from '../repositories/conversation.repository';
import { MessageRepository } from '../repositories/message.repository';
import { db } from '../db';
import { users } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

// ============================================================================
// TYPES
// ============================================================================

export interface NotificationMetadata {
  conversationId?: string;
  messageId?: string;
  senderId?: string;
  senderName?: string;
  senderAvatar?: string;
  conversationName?: string;
  conversationAvatar?: string;
  invitedByUserId?: string;
  inviterName?: string;
  inviterAvatar?: string;
  mentionedUserIds?: string[];
  newRole?: string;
  previousRole?: string;
  [key: string]: any;
}

export interface NotificationResult {
  success: boolean;
  notificationsCreated: number;
  notificationIds: string[];
  errors?: string[];
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get user information
 */
export async function getUser(userId: string) {
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0] || null;
}

/**
 * Get multiple users
 */
async function getUsers(userIds: string[]) {
  if (userIds.length === 0) return [];
  const result = await db.select().from(users).where(eq(users.id, userIds[0]));
  return result;
}

/**
 * Extract mentions from message content
 */
function extractMentions(content: string): string[] {
  const mentionRegex = /@(\w+)/g;
  const matches = content.match(mentionRegex) || [];
  return matches.map((m) => m.slice(1)); // Remove @ symbol
}

/**
 * Create notification for a single user
 */
async function createUserNotification(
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
    console.error(`Failed to create notification for user ${userId}:`, error);
    return null;
  }
}

/**
 * Create notifications for multiple users
 */
async function createBulkNotifications(
  userIds: string[],
  eventType: string,
  title: string,
  message: string,
  metadata: NotificationMetadata,
  businessId: string,
): Promise<{ notificationIds: string[]; failedUserIds: string[] }> {
  const notificationIds: string[] = [];
  const failedUserIds: string[] = [];

  for (const userId of userIds) {
    const notificationId = await createUserNotification(
      userId,
      eventType,
      title,
      message,
      metadata,
      businessId,
    );

    if (notificationId) {
      notificationIds.push(notificationId);
    } else {
      failedUserIds.push(userId);
    }
  }

  return { notificationIds, failedUserIds };
}

/**
 * Check if user has notification preference enabled
 */
async function isNotificationEnabled(userId: string, preferenceKey: string): Promise<boolean> {
  try {
    const preferences = await getNotificationPreferences(userId);
    // For now, return true as Messenger preferences are not yet in schema
    // This will be updated when preferences table is extended
    return true;
  } catch (error) {
    console.error(`Failed to check notification preferences for user ${userId}:`, error);
    return true; // Default to enabled if check fails
  }
}

// ============================================================================
// MESSENGER NOTIFICATION SERVICE
// ============================================================================

export class MessengerNotificationService {
  private conversationRepo = new ConversationRepository();
  private messageRepo = new MessageRepository();
  private userFetcher: (userId: string) => Promise<any> = getUser;

  /**
   * Set custom user fetcher for testing
   */
  setUserFetcher(fetcher: (userId: string) => Promise<any>) {
    this.userFetcher = fetcher;
  }

  /**
   * Notify recipient of new direct message
   * @param messageId - ID of the message
   * @param conversationId - ID of the conversation
   * @param senderId - ID of the message sender
   * @param businessId - ID of the business
   */
  async notifyNewDirectMessage(
    messageId: string,
    conversationId: string,
    senderId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message details
      const message = await this.messageRepo.getMessageById(messageId);
      if (!message) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Message not found'],
        };
      }

      // Get sender details
      const sender = await this.userFetcher(senderId);
      if (!sender) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Sender not found'],
        };
      }

      // Get conversation
      const conversation = await this.conversationRepo.getConversationById(conversationId);
      if (!conversation) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation not found'],
        };
      }

      // For direct messages, get the other participant
      const members = await this.conversationRepo.getConversationWithMembers(conversationId);
      if (!members || !members.members) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Failed to get conversation members'],
        };
      }

      // Find recipient (not the sender)
      const recipient = members.members.find((m: any) => m.userId !== senderId);
      if (!recipient) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['No recipient found'],
        };
      }

      // Check if recipient has notifications enabled
      const notificationsEnabled = await isNotificationEnabled(recipient.userId, 'directMessages');
      if (!notificationsEnabled) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notification
      const notificationId = await createUserNotification(
        recipient.userId,
        'message_new',
        `New message from ${sender.displayName}`,
        message.content || '[Media message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.avatar,
          messageType: message.type,
        },
        businessId,
      );

      return {
        success: !!notificationId,
        notificationsCreated: notificationId ? 1 : 0,
        notificationIds: notificationId ? [notificationId] : [],
      };
    } catch (error) {
      console.error('Error notifying new direct message:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify group members of new message
   * @param messageId - ID of the message
   * @param conversationId - ID of the conversation
   * @param senderId - ID of the message sender
   * @param businessId - ID of the business
   */
  async notifyNewGroupMessage(
    messageId: string,
    conversationId: string,
    senderId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message details
      const message = await this.messageRepo.getMessageById(messageId);
      if (!message) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Message not found'],
        };
      }

      // Get sender details
      const sender = await this.userFetcher(senderId);
      if (!sender) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Sender not found'],
        };
      }

      // Get conversation with members
      const conversation = await this.conversationRepo.getConversationWithMembers(conversationId);
      if (!conversation || !conversation.members) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation or members not found'],
        };
      }

      // Get all member IDs except sender
      const recipientIds = conversation.members
        .filter((m: any) => m.userId !== senderId)
        .map((m: any) => m.userId);

      if (recipientIds.length === 0) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notifications for all members
      const { notificationIds, failedUserIds } = await createBulkNotifications(
        recipientIds,
        'message_new',
        `New message in ${conversation.name || 'group'}`,
        message.content || '[Media message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.avatar,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          messageType: message.type,
        },
        businessId,
      );

      return {
        success: failedUserIds.length === 0,
        notificationsCreated: notificationIds.length,
        notificationIds,
        errors: failedUserIds.length > 0 ? [`Failed to notify ${failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      console.error('Error notifying new group message:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify mentioned users
   * @param messageId - ID of the message
   * @param conversationId - ID of the conversation
   * @param senderId - ID of the message sender
   * @param mentionedUserIds - IDs of mentioned users
   * @param businessId - ID of the business
   */
  async notifyMentions(
    messageId: string,
    conversationId: string,
    senderId: string,
    mentionedUserIds: string[],
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      if (mentionedUserIds.length === 0) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Get message details
      const message = await this.messageRepo.getMessageById(messageId);
      if (!message) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Message not found'],
        };
      }

      // Get sender details
      const sender = await this.userFetcher(senderId);
      if (!sender) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Sender not found'],
        };
      }

      // Get conversation
      const conversation = await this.conversationRepo.getConversationById(conversationId);
      if (!conversation) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation not found'],
        };
      }

      // Filter out sender from mentioned users to avoid self-mention
      const recipientIds = mentionedUserIds.filter((id) => id !== senderId);

      if (recipientIds.length === 0) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notifications for mentioned users
      const { notificationIds, failedUserIds } = await createBulkNotifications(
        recipientIds,
        'message_mention',
        `${sender.displayName} mentioned you`,
        message.content || '[Media message]',
        {
          conversationId,
          messageId,
          senderId,
          senderName: sender.displayName,
          senderAvatar: sender.avatar,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          messageType: message.type,
          mentionedUserIds: recipientIds,
        },
        businessId,
      );

      return {
        success: failedUserIds.length === 0,
        notificationsCreated: notificationIds.length,
        notificationIds,
        errors: failedUserIds.length > 0 ? [`Failed to notify ${failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      console.error('Error notifying mentions:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify message author of reaction
   * @param messageId - ID of the message
   * @param conversationId - ID of the conversation
   * @param reactorId - ID of the user who reacted
   * @param emoji - Emoji used in reaction
   * @param businessId - ID of the business
   */
  async notifyMessageReaction(
    messageId: string,
    conversationId: string,
    reactorId: string,
    emoji: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message details
      const message = await this.messageRepo.getMessageById(messageId);
      if (!message) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Message not found'],
        };
      }

      // Don't notify if user reacted to their own message
      if (message.senderId === reactorId) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Get reactor details
      const reactor = await this.userFetcher(reactorId);
      if (!reactor) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Reactor not found'],
        };
      }

      // Check if message author has notifications enabled
      const notificationsEnabled = await isNotificationEnabled(message.senderId, 'reactions');
      if (!notificationsEnabled) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notification
      const notificationId = await createUserNotification(
        message.senderId,
        'message_reaction',
        `${reactor.displayName} reacted with ${emoji}`,
        'Someone reacted to your message',
        {
          conversationId,
          messageId,
          reactorId,
          reactorName: reactor.displayName,
          reactorAvatar: reactor.avatar,
          emoji,
        },
        businessId,
      );

      return {
        success: !!notificationId,
        notificationsCreated: notificationId ? 1 : 0,
        notificationIds: notificationId ? [notificationId] : [],
      };
    } catch (error) {
      console.error('Error notifying message reaction:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify user of group invitation
   * @param conversationId - ID of the conversation
   * @param invitedUserId - ID of the invited user
   * @param invitedByUserId - ID of the user who invited
   * @param businessId - ID of the business
   */
  async notifyGroupInvitation(
    conversationId: string,
    invitedUserId: string,
    invitedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation
      const conversation = await this.conversationRepo.getConversationById(conversationId);
      if (!conversation) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation not found'],
        };
      }

      // Get inviter details
      const inviter = await this.userFetcher(invitedByUserId);
      if (!inviter) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Inviter not found'],
        };
      }

      // Create notification
      const notificationId = await createUserNotification(
        invitedUserId,
        'group_invitation',
        `${inviter.displayName} invited you to ${conversation.name || 'a group'}`,
        'You have been invited to join a conversation',
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          invitedByUserId,
          inviterName: inviter.displayName,
          inviterAvatar: inviter.avatar,
        },
        businessId,
      );

      return {
        success: !!notificationId,
        notificationsCreated: notificationId ? 1 : 0,
        notificationIds: notificationId ? [notificationId] : [],
      };
    } catch (error) {
      console.error('Error notifying group invitation:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify all members that a user was added to group
   * @param conversationId - ID of the conversation
   * @param addedUserId - ID of the added user
   * @param addedByUserId - ID of the user who added them
   * @param businessId - ID of the business
   */
  async notifyGroupMemberAdded(
    conversationId: string,
    addedUserId: string,
    addedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation with members
      const conversation = await this.conversationRepo.getConversationWithMembers(conversationId);
      if (!conversation || !conversation.members) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation or members not found'],
        };
      }

      // Get added user details
      const addedUser = await this.userFetcher(addedUserId);
      if (!addedUser) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Added user not found'],
        };
      }

      // Get adder details
      const adder = await this.userFetcher(addedByUserId);
      if (!adder) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Adder not found'],
        };
      }

      // Get all member IDs except the newly added user
      const recipientIds = conversation.members
        .filter((m: any) => m.userId !== addedUserId)
        .map((m: any) => m.userId);

      if (recipientIds.length === 0) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notifications
      const { notificationIds, failedUserIds } = await createBulkNotifications(
        recipientIds,
        'group_member_added',
        `${addedUser.displayName} joined the group`,
        `${addedUser.displayName} was added by ${adder.displayName}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          addedUserId,
          addedUserName: addedUser.displayName,
          addedUserAvatar: addedUser.avatar,
          addedByUserId,
          adderName: adder.displayName,
          adderAvatar: adder.avatar,
        },
        businessId,
      );

      return {
        success: failedUserIds.length === 0,
        notificationsCreated: notificationIds.length,
        notificationIds,
        errors: failedUserIds.length > 0 ? [`Failed to notify ${failedUserIds.length} users`] : undefined,
      };
    } catch (error) {
      console.error('Error notifying group member added:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify removed user and group members
   * @param conversationId - ID of the conversation
   * @param removedUserId - ID of the removed user
   * @param removedByUserId - ID of the user who removed them
   * @param businessId - ID of the business
   */
  async notifyGroupMemberRemoved(
    conversationId: string,
    removedUserId: string,
    removedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation with members
      const conversation = await this.conversationRepo.getConversationWithMembers(conversationId);
      if (!conversation || !conversation.members) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation or members not found'],
        };
      }

      // Get removed user details
      const removedUser = await this.userFetcher(removedUserId);
      if (!removedUser) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Removed user not found'],
        };
      }

      // Get remover details
      const remover = await this.userFetcher(removedByUserId);
      if (!remover) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Remover not found'],
        };
      }

      const notificationIds: string[] = [];
      const errors: string[] = [];

      // Notify removed user
      const removedUserNotificationId = await createUserNotification(
        removedUserId,
        'group_member_removed',
        `You were removed from ${conversation.name || 'a group'}`,
        `You were removed by ${remover.displayName}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          removedByUserId,
          removerName: remover.displayName,
          removerAvatar: remover.avatar,
        },
        businessId,
      );

      if (removedUserNotificationId) {
        notificationIds.push(removedUserNotificationId);
      } else {
        errors.push('Failed to notify removed user');
      }

      // Notify remaining members
      const recipientIds = conversation.members
        .filter((m: any) => m.userId !== removedUserId)
        .map((m: any) => m.userId);

      if (recipientIds.length > 0) {
        const { notificationIds: memberNotificationIds, failedUserIds } = await createBulkNotifications(
          recipientIds,
          'group_member_removed',
          `${removedUser.displayName} was removed from the group`,
          `${removedUser.displayName} was removed by ${remover.displayName}`,
          {
            conversationId,
            conversationName: conversation.name,
            conversationAvatar: conversation.avatarUrl,
            removedUserId,
            removedUserName: removedUser.displayName,
            removedUserAvatar: removedUser.avatar,
            removedByUserId,
            removerName: remover.displayName,
            removerAvatar: remover.avatar,
          },
          businessId,
        );

        notificationIds.push(...memberNotificationIds);
        if (failedUserIds.length > 0) {
          errors.push(`Failed to notify ${failedUserIds.length} members`);
        }
      }

      return {
        success: errors.length === 0,
        notificationsCreated: notificationIds.length,
        notificationIds,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      console.error('Error notifying group member removed:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify user of role change
   * @param conversationId - ID of the conversation
   * @param userId - ID of the user whose role changed
   * @param newRole - New role
   * @param previousRole - Previous role
   * @param changedByUserId - ID of the user who changed the role
   * @param businessId - ID of the business
   */
  async notifyGroupRoleChanged(
    conversationId: string,
    userId: string,
    newRole: string,
    previousRole: string,
    changedByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get conversation
      const conversation = await this.conversationRepo.getConversationById(conversationId);
      if (!conversation) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Conversation not found'],
        };
      }

      // Get user details
      const user = await this.userFetcher(userId);
      if (!user) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['User not found'],
        };
      }

      // Get changer details
      const changer = await this.userFetcher(changedByUserId);
      if (!changer) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Changer not found'],
        };
      }

      // Create notification
      const notificationId = await createUserNotification(
        userId,
        'group_role_changed',
        `Your role in ${conversation.name || 'a group'} changed to ${newRole}`,
        `Your role was changed from ${previousRole} to ${newRole} by ${changer.displayName}`,
        {
          conversationId,
          conversationName: conversation.name,
          conversationAvatar: conversation.avatarUrl,
          newRole,
          previousRole,
          changedByUserId,
          changerName: changer.displayName,
          changerAvatar: changer.avatar,
        },
        businessId,
      );

      return {
        success: !!notificationId,
        notificationsCreated: notificationId ? 1 : 0,
        notificationIds: notificationId ? [notificationId] : [],
      };
    } catch (error) {
      console.error('Error notifying group role changed:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }

  /**
   * Notify message sender of read receipt
   * @param messageId - ID of the message
   * @param conversationId - ID of the conversation
   * @param readByUserId - ID of the user who read the message
   * @param businessId - ID of the business
   */
  async notifyMessageRead(
    messageId: string,
    conversationId: string,
    readByUserId: string,
    businessId: string,
  ): Promise<NotificationResult> {
    try {
      // Get message details
      const message = await this.messageRepo.getMessageById(messageId);
      if (!message) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Message not found'],
        };
      }

      // Don't notify if message sender is the reader
      if (message.senderId === readByUserId) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Get reader details
      const reader = await this.userFetcher(readByUserId);
      if (!reader) {
        return {
          success: false,
          notificationsCreated: 0,
          notificationIds: [],
          errors: ['Reader not found'],
        };
      }

      // Check if sender has read receipt notifications enabled
      const notificationsEnabled = await isNotificationEnabled(message.senderId, 'readReceipts');
      if (!notificationsEnabled) {
        return {
          success: true,
          notificationsCreated: 0,
          notificationIds: [],
        };
      }

      // Create notification
      const notificationId = await createUserNotification(
        message.senderId,
        'message_read',
        `${reader.displayName} read your message`,
        'Your message was read',
        {
          conversationId,
          messageId,
          readByUserId,
          readerName: reader.displayName,
          readerAvatar: reader.avatar,
        },
        businessId,
      );

      return {
        success: !!notificationId,
        notificationsCreated: notificationId ? 1 : 0,
        notificationIds: notificationId ? [notificationId] : [],
      };
    } catch (error) {
      console.error('Error notifying message read:', error);
      return {
        success: false,
        notificationsCreated: 0,
        notificationIds: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      };
    }
  }
}

// Export singleton instance
export const messengerNotificationService = new MessengerNotificationService();

// ============================================================================
// SONESAYE CHAT ALIASES (Backward Compatibility)
// ============================================================================

/**
 * @deprecated Use SonesayeChatNotificationService instead
 */
export const SonesayeChatNotificationService = MessengerNotificationService;

/**
 * @deprecated Use sonesayeChatNotificationService instead
 */
export const sonesayeChatNotificationService = messengerNotificationService;
