import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../db';
import {
  conversations,
  conversationMembers,
  messages,
  users,
} from '../../drizzle/schema';

export interface CreateConversationInput {
  type: 'direct' | 'group';
  name?: string;
  description?: string;
  avatarUrl?: string;
  createdBy: string;
  memberIds?: string[];
}

export interface UpdateConversationInput {
  name?: string;
  description?: string;
  avatarUrl?: string;
  isArchived?: boolean;
  isPinned?: boolean;
  isMuted?: boolean;
}

export class ConversationRepository {
  /**
   * Create a new conversation
   */
  async createConversation(input: CreateConversationInput) {
    const conversationId = crypto.randomUUID();

    const result = await db
      .insert(conversations)
      .values({
        id: conversationId,
        type: input.type,
        name: input.name,
        description: input.description,
        avatarUrl: input.avatarUrl,
        createdBy: input.createdBy,
        memberCount: (input.memberIds?.length || 0) + 1,
      })
      .returning();

    if (result.length === 0) {
      throw new Error('Failed to create conversation');
    }

    // Add creator as member
    await this.addMember(conversationId, input.createdBy, 'admin');

    // Add other members
    if (input.memberIds && input.memberIds.length > 0) {
      for (const memberId of input.memberIds) {
        await this.addMember(conversationId, memberId, 'member');
      }
    }

    return result[0];
  }

  /**
   * Get conversation by ID
   */
  async getConversationById(conversationId: string) {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    return result[0] || null;
  }

  /**
   * Get conversation with members
   */
  async getConversationWithMembers(conversationId: string) {
    const conversation = await this.getConversationById(conversationId);
    if (!conversation) return null;

    const members = await db
      .select({
        id: conversationMembers.id,
        userId: conversationMembers.userId,
        role: conversationMembers.role,
        joinedAt: conversationMembers.joinedAt,
        lastReadMessageId: conversationMembers.lastReadMessageId,
        lastReadAt: conversationMembers.lastReadAt,
        unreadCount: conversationMembers.unreadCount,
        isMuted: conversationMembers.isMuted,
        user: {
          id: users.id,
          displayName: users.displayName,
          avatar: users.avatar,
        },
      })
      .from(conversationMembers)
      .leftJoin(users, eq(conversationMembers.userId, users.id))
      .where(eq(conversationMembers.conversationId, conversationId));

    return {
      ...conversation,
      members,
    };
  }

  /**
   * List conversations for a user
   */
  async listUserConversations(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      archived?: boolean;
      search?: string;
    }
  ) {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    let query = db
      .select({
        id: conversations.id,
        type: conversations.type,
        name: conversations.name,
        description: conversations.description,
        avatarUrl: conversations.avatarUrl,
        memberCount: conversations.memberCount,
        messageCount: conversations.messageCount,
        lastMessageAt: conversations.lastMessageAt,
        lastMessageContent: conversations.lastMessageContent,
        isArchived: conversations.isArchived,
        isPinned: conversations.isPinned,
        isMuted: conversationMembers.isMuted,
        unreadCount: conversationMembers.unreadCount,
        createdAt: conversations.createdAt,
      })
      .from(conversations)
      .innerJoin(
        conversationMembers,
        eq(conversations.id, conversationMembers.conversationId)
      )
      .where(eq(conversationMembers.userId, userId));

    // Filter by archived status
    if (options?.archived !== undefined) {
      query = query.where(eq(conversations.isArchived, options.archived));
    }

    // Search by name
    if (options?.search) {
      query = query.where(ilike(conversations.name, `%${options.search}%`));
    }

    // Order by last message or creation date
    query = query
      .orderBy(desc(conversations.lastMessageAt))
      .orderBy(desc(conversations.createdAt))
      .limit(limit)
      .offset(offset);

    return query;
  }

  /**
   * Update conversation
   */
  async updateConversation(
    conversationId: string,
    input: UpdateConversationInput
  ) {
    const result = await db
      .update(conversations)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(eq(conversations.id, conversationId))
      .returning();

    return result[0] || null;
  }

  /**
   * Add member to conversation
   */
  async addMember(
    conversationId: string,
    userId: string,
    role: 'admin' | 'member' = 'member'
  ) {
    const memberId = crypto.randomUUID();

    const result = await db
      .insert(conversationMembers)
      .values({
        id: memberId,
        conversationId,
        userId,
        role,
      })
      .returning();

    // Update member count
    await db
      .update(conversations)
      .set({
        memberCount: conversations.memberCount,
      })
      .where(eq(conversations.id, conversationId));

    return result[0] || null;
  }

  /**
   * Remove member from conversation
   */
  async removeMember(conversationId: string, userId: string) {
    await db
      .delete(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      );

    // Update member count
    const memberCount = await db
      .select({ count: conversationMembers.id })
      .from(conversationMembers)
      .where(eq(conversationMembers.conversationId, conversationId));

    await db
      .update(conversations)
      .set({
        memberCount: memberCount.length,
      })
      .where(eq(conversations.id, conversationId));
  }

  /**
   * Get member info
   */
  async getMember(conversationId: string, userId: string) {
    const result = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      )
      .limit(1);

    return result[0] || null;
  }

  /**
   * Check if user is member of conversation
   */
  async isMember(conversationId: string, userId: string): Promise<boolean> {
    const result = await db
      .select({ id: conversationMembers.id })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      )
      .limit(1);

    return result.length > 0;
  }

  /**
   * Get conversation members
   */
  async getMembers(conversationId: string) {
    return db
      .select({
        id: conversationMembers.id,
        userId: conversationMembers.userId,
        role: conversationMembers.role,
        joinedAt: conversationMembers.joinedAt,
        lastReadAt: conversationMembers.lastReadAt,
        unreadCount: conversationMembers.unreadCount,
        user: {
          id: users.id,
          displayName: users.displayName,
          avatar: users.avatar,
        },
      })
      .from(conversationMembers)
      .leftJoin(users, eq(conversationMembers.userId, users.id))
      .where(eq(conversationMembers.conversationId, conversationId));
  }

  /**
   * Archive conversation
   */
  async archiveConversation(conversationId: string) {
    return this.updateConversation(conversationId, {
      isArchived: true,
    });
  }

  /**
   * Pin conversation
   */
  async pinConversation(conversationId: string) {
    return this.updateConversation(conversationId, {
      isPinned: true,
    });
  }

  /**
   * Unpin conversation
   */
  async unpinConversation(conversationId: string) {
    return this.updateConversation(conversationId, {
      isPinned: false,
    });
  }

  /**
   * Update last message info
   */
  async updateLastMessage(
    conversationId: string,
    messageId: string,
    content: string,
    senderId: string
  ) {
    return db
      .update(conversations)
      .set({
        lastMessageAt: new Date(),
        lastMessageContent: content,
        lastMessageSenderId: senderId,
        messageCount: conversations.messageCount,
        updatedAt: new Date(),
      })
      .where(eq(conversations.id, conversationId))
      .returning();
  }

  /**
   * Search conversations
   */
  async searchConversations(userId: string, query: string) {
    return db
      .select()
      .from(conversations)
      .innerJoin(
        conversationMembers,
        eq(conversations.id, conversationMembers.conversationId)
      )
      .where(
        and(
          eq(conversationMembers.userId, userId),
          or(
            ilike(conversations.name, `%${query}%`),
            ilike(conversations.description, `%${query}%`)
          )
        )
      )
      .limit(20);
  }

  /**
   * Get direct conversation between two users
   */
  async getDirectConversation(userId1: string, userId2: string) {
    // Find conversation that has both users and is direct type
    const result = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.type, 'direct'))
      .innerJoin(
        conversationMembers,
        eq(conversations.id, conversationMembers.conversationId)
      )
      .where(
        or(
          eq(conversationMembers.userId, userId1),
          eq(conversationMembers.userId, userId2)
        )
      );

    if (result.length < 2) return null;

    // Verify both users are in the conversation
    const conversationId = result[0].id;
    const isMember1 = await this.isMember(conversationId, userId1);
    const isMember2 = await this.isMember(conversationId, userId2);

    if (isMember1 && isMember2) {
      return await this.getConversationById(conversationId);
    }

    return null;
  }
}

export const conversationRepository = new ConversationRepository();
