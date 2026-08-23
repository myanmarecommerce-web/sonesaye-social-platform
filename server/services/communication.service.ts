/**
 * Universal Communication Service
 * Core platform layer for all communication
 */

import { TRPCError } from '@trpc/server';
import { v4 as uuidv4 } from 'uuid';

/**
 * Message
 */
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  originalLanguage: string;
  content: string;
  translatedContent: Record<string, string>;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  mentions: string[];
  replyToId?: string;
  threadId?: string;
  createdAt: number;
}

/**
 * Conversation
 */
export interface Conversation {
  id: string;
  type: string;
  title?: string;
  createdBy: string;
  participants: string[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: number;
}

/**
 * Communication Service
 */
export class CommunicationService {
  private static conversations = new Map<string, Conversation>();
  private static messages = new Map<string, Message[]>();
  private static readStatus = new Map<string, Set<string>>();
  private static typingUsers = new Map<string, Set<string>>();

  /**
   * Create conversation
   */
  static async createConversation(
    type: string,
    createdBy: string,
    participants: string[],
    title?: string
  ): Promise<Conversation> {
    try {
      const id = uuidv4();
      const conversation: Conversation = {
        id,
        type,
        title,
        createdBy,
        participants: [createdBy, ...participants],
        unreadCount: 0,
        createdAt: Date.now(),
      };

      this.conversations.set(id, conversation);
      this.messages.set(id, []);
      this.readStatus.set(id, new Set());

      return conversation;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to create conversation: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Send message
   */
  static async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    originalLanguage: string = 'en'
  ): Promise<Message> {
    try {
      const conversation = this.conversations.get(conversationId);
      if (!conversation) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Conversation not found',
        });
      }

      if (!conversation.participants.includes(senderId)) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'User is not a participant in this conversation',
        });
      }

      const message: Message = {
        id: uuidv4(),
        conversationId,
        senderId,
        originalLanguage,
        content,
        translatedContent: {},
        status: 'sent',
        mentions: this.extractMentions(content),
        createdAt: Date.now(),
      };

      const conversationMessages = this.messages.get(conversationId) || [];
      conversationMessages.push(message);
      this.messages.set(conversationId, conversationMessages);

      conversation.lastMessage = message;
      this.conversations.set(conversationId, conversation);

      return message;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get conversation messages
   */
  static async getConversationMessages(
    conversationId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Message[]> {
    try {
      const messages = this.messages.get(conversationId) || [];
      return messages.slice(-limit - offset, -offset || undefined).reverse();
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get messages: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Mark message as read
   */
  static async markMessageAsRead(
    messageId: string,
    userId: string
  ): Promise<void> {
    try {
      // Find conversation containing message
      for (const [conversationId, messages] of this.messages.entries()) {
        const message = messages.find((m) => m.id === messageId);
        if (message) {
          const readSet = this.readStatus.get(conversationId) || new Set();
          readSet.add(userId);
          this.readStatus.set(conversationId, readSet);
          return;
        }
      }

      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Message not found',
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to mark message as read: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Add reaction to message
   */
  static async addReaction(
    messageId: string,
    userId: string,
    reaction: string
  ): Promise<void> {
    try {
      for (const messages of this.messages.values()) {
        const message = messages.find((m) => m.id === messageId);
        if (message) {
          // Placeholder for reaction storage
          return;
        }
      }

      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Message not found',
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to add reaction: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Set typing indicator
   */
  static async setTypingIndicator(
    conversationId: string,
    userId: string,
    isTyping: boolean
  ): Promise<void> {
    try {
      const typingSet = this.typingUsers.get(conversationId) || new Set();

      if (isTyping) {
        typingSet.add(userId);
      } else {
        typingSet.delete(userId);
      }

      this.typingUsers.set(conversationId, typingSet);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to set typing indicator: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get typing users
   */
  static async getTypingUsers(conversationId: string): Promise<string[]> {
    try {
      const typingSet = this.typingUsers.get(conversationId) || new Set();
      return Array.from(typingSet);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get typing users: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Extract mentions from content
   */
  private static extractMentions(content: string): string[] {
    const mentionRegex = /@(\w+)/g;
    const mentions: string[] = [];
    let match;

    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    return mentions;
  }

  /**
   * Get conversation
   */
  static async getConversation(conversationId: string): Promise<Conversation | null> {
    try {
      return this.conversations.get(conversationId) || null;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get conversation: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get user conversations
   */
  static async getUserConversations(userId: string): Promise<Conversation[]> {
    try {
      const userConversations: Conversation[] = [];

      for (const conversation of this.conversations.values()) {
        if (conversation.participants.includes(userId)) {
          userConversations.push(conversation);
        }
      }

      return userConversations.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to get user conversations: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Delete message
   */
  static async deleteMessage(messageId: string, userId: string): Promise<void> {
    try {
      for (const messages of this.messages.values()) {
        const messageIndex = messages.findIndex((m) => m.id === messageId);
        if (messageIndex !== -1) {
          const message = messages[messageIndex];
          if (message.senderId !== userId) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only delete your own messages',
            });
          }

          messages.splice(messageIndex, 1);
          return;
        }
      }

      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Message not found',
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to delete message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Edit message
   */
  static async editMessage(
    messageId: string,
    userId: string,
    newContent: string
  ): Promise<Message> {
    try {
      for (const messages of this.messages.values()) {
        const message = messages.find((m) => m.id === messageId);
        if (message) {
          if (message.senderId !== userId) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only edit your own messages',
            });
          }

          message.content = newContent;
          message.translatedContent = {}; // Clear translations
          return message;
        }
      }

      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Message not found',
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to edit message: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get communication statistics
   */
  static getStatistics(): {
    totalConversations: number;
    totalMessages: number;
    activeTypingIndicators: number;
  } {
    let totalMessages = 0;
    for (const messages of this.messages.values()) {
      totalMessages += messages.length;
    }

    let activeTypingIndicators = 0;
    for (const typingSet of this.typingUsers.values()) {
      activeTypingIndicators += typingSet.size;
    }

    return {
      totalConversations: this.conversations.size,
      totalMessages,
      activeTypingIndicators,
    };
  }
}

/**
 * Export singleton instance
 */
export const communicationService = CommunicationService;
