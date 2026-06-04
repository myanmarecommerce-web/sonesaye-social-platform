import { and, desc, eq, ilike, isNull, like, or, sql } from 'drizzle-orm';
import { db } from '../db';
import {
  messages,
  messageReads,
  conversationMembers,
  users,
} from '../../drizzle/schema';

export interface CreateMessageInput {
  conversationId: string;
  senderId: string;
  type: 'text' | 'image' | 'video' | 'voice' | 'file' | 'system';
  content?: string;
  mediaUrl?: string;
  mediaType?: string;
  mediaThumbnailUrl?: string;
  mediaSize?: number;
  mediaDuration?: number;
  replyToMessageId?: string;
  mentions?: Array<{ userId: string; username: string }>;
}

export interface UpdateMessageInput {
  content?: string;
  isEdited?: boolean;
}

export interface ListMessagesOptions {
  limit?: number;
  offset?: number;
  beforeId?: string;
  afterId?: string;
  includeDeleted?: boolean;
}

export class MessageRepository {
  /**
   * Create a new message
   */
  async createMessage(input: CreateMessageInput) {
    const messageId = crypto.randomUUID();

    const result = await db
      .insert(messages)
      .values({
        id: messageId,
        conversationId: input.conversationId,
        senderId: input.senderId,
        type: input.type,
        content: input.content,
        mediaUrl: input.mediaUrl,
        mediaType: input.mediaType,
        mediaThumbnailUrl: input.mediaThumbnailUrl,
        mediaSize: input.mediaSize,
        mediaDuration: input.mediaDuration,
        replyToMessageId: input.replyToMessageId,
        mentions: input.mentions ? JSON.stringify(input.mentions) : null,
      })
      .returning();

    if (result.length === 0) {
      throw new Error('Failed to create message');
    }

    return result[0];
  }

  /**
   * Get message by ID
   */
  async getMessageById(messageId: string, includeDeleted = false) {
    let query = db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        type: messages.type,
        content: messages.content,
        mediaUrl: messages.mediaUrl,
        mediaType: messages.mediaType,
        mediaThumbnailUrl: messages.mediaThumbnailUrl,
        mediaSize: messages.mediaSize,
        mediaDuration: messages.mediaDuration,
        replyToMessageId: messages.replyToMessageId,
        mentions: messages.mentions,
        reactions: messages.reactions,
        isEdited: messages.isEdited,
        editedAt: messages.editedAt,
        isDeleted: messages.isDeleted,
        deletedAt: messages.deletedAt,
        createdAt: messages.createdAt,
        updatedAt: messages.updatedAt,
        sender: {
          id: users.id,
          displayName: users.displayName,
          avatar: users.avatar,
        },
      })
      .from(messages)
      .leftJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.id, messageId));

    if (!includeDeleted) {
      query = query.where(eq(messages.isDeleted, false));
    }

    const result = await query.limit(1);
    return result[0] || null;
  }

  /**
   * List messages in a conversation
   */
  async listMessages(
    conversationId: string,
    options?: ListMessagesOptions
  ) {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;
    const includeDeleted = options?.includeDeleted || false;

    let query = db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        type: messages.type,
        content: messages.content,
        mediaUrl: messages.mediaUrl,
        mediaType: messages.mediaType,
        mediaThumbnailUrl: messages.mediaThumbnailUrl,
        mediaSize: messages.mediaSize,
        mediaDuration: messages.mediaDuration,
        replyToMessageId: messages.replyToMessageId,
        mentions: messages.mentions,
        reactions: messages.reactions,
        isEdited: messages.isEdited,
        editedAt: messages.editedAt,
        isDeleted: messages.isDeleted,
        deletedAt: messages.deletedAt,
        createdAt: messages.createdAt,
        updatedAt: messages.updatedAt,
        sender: {
          id: users.id,
          displayName: users.displayName,
          avatar: users.avatar,
        },
      })
      .from(messages)
      .leftJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, conversationId));

    if (!includeDeleted) {
      query = query.where(eq(messages.isDeleted, false));
    }

    // Pagination
    if (options?.beforeId) {
      const beforeMessage = await this.getMessageById(options.beforeId);
      if (beforeMessage) {
        query = query.where(
          sql`${messages.createdAt} < ${beforeMessage.createdAt}`
        );
      }
    }

    if (options?.afterId) {
      const afterMessage = await this.getMessageById(options.afterId);
      if (afterMessage) {
        query = query.where(
          sql`${messages.createdAt} > ${afterMessage.createdAt}`
        );
      }
    }

    query = query
      .orderBy(desc(messages.createdAt))
      .limit(limit)
      .offset(offset);

    return query;
  }

  /**
   * Paginate messages with cursor-based pagination
   */
  async paginateMessages(
    conversationId: string,
    cursor?: string,
    limit = 50
  ) {
    let query = db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false)
        )
      );

    if (cursor) {
      const cursorMessage = await this.getMessageById(cursor);
      if (cursorMessage) {
        query = query.where(
          sql`${messages.createdAt} < ${cursorMessage.createdAt}`
        );
      }
    }

    const results = await query
      .orderBy(desc(messages.createdAt))
      .limit(limit + 1);

    const hasMore = results.length > limit;
    const items = results.slice(0, limit);
    const nextCursor = items.length > 0 ? items[items.length - 1].id : null;

    return {
      items,
      hasMore,
      nextCursor,
    };
  }

  /**
   * Update message
   */
  async updateMessage(messageId: string, input: UpdateMessageInput) {
    const result = await db
      .update(messages)
      .set({
        ...input,
        isEdited: true,
        editedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, messageId))
      .returning();

    return result[0] || null;
  }

  /**
   * Soft delete message
   */
  async deleteMessage(messageId: string) {
    const result = await db
      .update(messages)
      .set({
        isDeleted: true,
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, messageId))
      .returning();

    return result[0] || null;
  }

  /**
   * Hard delete message (permanent)
   */
  async permanentlyDeleteMessage(messageId: string) {
    await db.delete(messages).where(eq(messages.id, messageId));
  }

  /**
   * React to message
   */
  async reactToMessage(messageId: string, userId: string, emoji: string) {
    const message = await this.getMessageById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    const reactions = (message.reactions as Record<string, string[]>) || {};

    if (!reactions[emoji]) {
      reactions[emoji] = [];
    }

    if (!reactions[emoji].includes(userId)) {
      reactions[emoji].push(userId);
    }

    const result = await db
      .update(messages)
      .set({
        reactions: JSON.stringify(reactions),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, messageId))
      .returning();

    return result[0] || null;
  }

  /**
   * Remove reaction from message
   */
  async removeReaction(messageId: string, userId: string, emoji: string) {
    const message = await this.getMessageById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    const reactions = (message.reactions as Record<string, string[]>) || {};

    if (reactions[emoji]) {
      reactions[emoji] = reactions[emoji].filter((id) => id !== userId);
      if (reactions[emoji].length === 0) {
        delete reactions[emoji];
      }
    }

    const result = await db
      .update(messages)
      .set({
        reactions: JSON.stringify(reactions),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, messageId))
      .returning();

    return result[0] || null;
  }

  /**
   * Get message reactions
   */
  async getMessageReactions(messageId: string) {
    const message = await this.getMessageById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    const reactions = (message.reactions as Record<string, string[]>) || {};
    const result: Array<{ emoji: string; userIds: string[]; count: number }> =
      [];

    for (const [emoji, userIds] of Object.entries(reactions)) {
      result.push({
        emoji,
        userIds,
        count: userIds.length,
      });
    }

    return result;
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId: string, userId: string) {
    try {
      const result = await db
        .insert(messageReads)
        .values({
          id: crypto.randomUUID(),
          messageId,
          userId,
        })
        .onConflictDoNothing()
        .returning();

      return result[0] || null;
    } catch (error) {
      // Handle unique constraint violation
      return null;
    }
  }

  /**
   * Mark all messages in conversation as read
   */
  async markConversationRead(conversationId: string, userId: string) {
    const unreadMessages: Array<{ id: string }> = await db
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false)
        )
      );

    const readPromises = unreadMessages.map((msg: { id: string }) =>
      this.markAsRead(msg.id, userId)
    );

    await Promise.all(readPromises);

    // Update conversation member's last read
    await db
      .update(conversationMembers)
      .set({
        lastReadAt: new Date(),
        unreadCount: 0,
      })
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      );
  }

  /**
   * Get unread count for user in conversation
   */
  async getUnreadCount(conversationId: string, userId: string) {
    const member = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      )
      .limit(1);

    if (!member || !member[0]) {
      return 0;
    }

    const unreadMessages = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .leftJoin(
        messageReads,
        and(
          eq(messageReads.messageId, messages.id),
          eq(messageReads.userId, userId)
        )
      )
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false),
          isNull(messageReads.id),
          sql`${messages.createdAt} > ${member[0].lastReadAt || new Date(0)}`
        )
      );

    return unreadMessages[0]?.count || 0;
  }

  /**
   * Search messages in conversation
   */
  async searchMessages(conversationId: string, query: string, limit = 20) {
    return db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false),
          ilike(messages.content, `%${query}%`)
        )
      )
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  }

  /**
   * Get media messages in conversation
   */
  async getMediaMessages(conversationId: string, limit = 50, offset = 0) {
    return db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false),
          sql`${messages.type} IN ('image', 'video', 'file')`
        )
      )
      .orderBy(desc(messages.createdAt))
      .limit(limit)
      .offset(offset);
  }

  /**
   * Get pinned messages in conversation
   */
  async getPinnedMessages(conversationId: string) {
    // Note: Pinned status is stored in conversationMembers table
    // This is a placeholder - actual implementation depends on schema
    return db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false)
        )
      )
      .orderBy(desc(messages.createdAt))
      .limit(10);
  }

  /**
   * Create system message
   */
  async createSystemMessage(
    conversationId: string,
    content: string,
    mentions?: Array<{ userId: string; username: string }>
  ) {
    return this.createMessage({
      conversationId,
      senderId: 'system',
      type: 'system',
      content,
      mentions,
    });
  }

  /**
   * Reply to message
   */
  async replyToMessage(input: CreateMessageInput) {
    if (!input.replyToMessageId) {
      throw new Error('replyToMessageId is required');
    }

    const originalMessage = await this.getMessageById(input.replyToMessageId);
    if (!originalMessage) {
      throw new Error('Original message not found');
    }

    return this.createMessage(input);
  }

  /**
   * Forward message
   */
  async forwardMessage(
    messageId: string,
    toConversationId: string,
    forwardedBy: string
  ) {
    const originalMessage = await this.getMessageById(messageId);
    if (!originalMessage) {
      throw new Error('Message not found');
    }

    const forwardedContent = `[Forwarded from another conversation]\n\n${originalMessage.content}`;

    return this.createMessage({
      conversationId: toConversationId,
      senderId: forwardedBy,
      type: originalMessage.type,
      content: forwardedContent,
      mediaUrl: originalMessage.mediaUrl,
      mediaType: originalMessage.mediaType,
      mediaThumbnailUrl: originalMessage.mediaThumbnailUrl,
      mediaSize: originalMessage.mediaSize,
      mediaDuration: originalMessage.mediaDuration,
    });
  }

  /**
   * Get message thread (message and replies)
   */
  async getMessageThread(messageId: string) {
    const originalMessage = await this.getMessageById(messageId);
    if (!originalMessage) {
      throw new Error('Message not found');
    }

    const replies = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.replyToMessageId, messageId),
          eq(messages.isDeleted, false)
        )
      )
      .orderBy(messages.createdAt);

    return {
      original: originalMessage,
      replies,
    };
  }

  /**
   * Get conversation statistics
   */
  async getConversationStats(conversationId: string) {
    const totalMessages = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false)
        )
      );

    const mediaMessages = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.isDeleted, false),
          sql`${messages.type} IN ('image', 'video', 'file')`
        )
      );

    const systemMessages = await db
      .select({ count: sql<number>`count(*)` })
      .from(messages)
      .where(
        and(
          eq(messages.conversationId, conversationId),
          eq(messages.type, 'system')
        )
      );

    return {
      totalMessages: totalMessages[0]?.count || 0,
      mediaMessages: mediaMessages[0]?.count || 0,
      systemMessages: systemMessages[0]?.count || 0,
    };
  }
}

export const messageRepository = new MessageRepository();
