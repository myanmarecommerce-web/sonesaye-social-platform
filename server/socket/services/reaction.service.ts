import { Server, Socket } from 'socket.io';
import { getDb } from '../../db';
import { messages, conversationMembers } from '../../../drizzle/schema-chat';
import { eq, and } from 'drizzle-orm';

export interface ReactionPayload {
  conversationId: string;
  messageId: string;
  reactionType: string;
  userId: string;
  timestamp: string;
}

export interface ReactionServiceOptions {
  io: Server;
  userFetcher?: (userId: string) => Promise<any>;
}

/**
 * ReactionService handles realtime message reaction broadcasting
 */
export class ReactionService {
  private io: Server;
  private reactionCache: Map<string, number> = new Map();
  private userFetcher: (userId: string) => Promise<any>;

  constructor(io: Server, userFetcher?: (userId: string) => Promise<any>) {
    this.io = io;
    this.userFetcher = userFetcher || this.defaultUserFetcher;
  }

  /**
   * Default user fetcher function
   */
  private async defaultUserFetcher(userId: string): Promise<any> {
    // In production, this would fetch from database
    return { id: userId };
  }

  /**
   * Add reaction to message
   */
  async addReaction(
    conversationId: string,
    messageId: string,
    reactionType: string,
    userId: string,
  ): Promise<{ success: boolean; broadcast: boolean; error?: string }> {
    try {
      const db = await getDb();
      if (!db) {
        return { success: false, broadcast: false, error: 'Database connection failed' };
      }

      // Validate conversation membership
      const isMember = await db
        .select()
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, userId),
          ),
        );

      if (!isMember.length) {
        return { success: false, broadcast: false, error: 'User is not a member of this conversation' };
      }

      // Get message
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId));

      if (!message.length) {
        return { success: false, broadcast: false, error: 'Message not found' };
      }

      // Check for duplicate reaction within 1 second
      const cacheKey = `${messageId}:${reactionType}:${userId}`;
      const lastReactionTime = this.reactionCache.get(cacheKey);

      if (lastReactionTime && Date.now() - lastReactionTime < 1000) {
        return { success: true, broadcast: false };
      }

      // Get current reactions
      const currentMessage = message[0];
      const reactions = (currentMessage.reactions as Record<string, string[]>) || {};

      // Check if user already reacted with this emoji
      if (reactions[reactionType]?.includes(userId)) {
        return { success: true, broadcast: false };
      }

      // Add reaction
      if (!reactions[reactionType]) {
        reactions[reactionType] = [];
      }
      reactions[reactionType].push(userId);

      // Update message
      await db
        .update(messages)
        .set({ reactions, updatedAt: new Date() })
        .where(eq(messages.id, messageId));

      // Update cache
      this.reactionCache.set(cacheKey, Date.now());

      // Broadcast reaction
      this.broadcastReactionCreated(conversationId, messageId, reactionType, userId);

      return { success: true, broadcast: true };
    } catch (error) {
      console.error('Error adding reaction:', error);
      return { success: false, broadcast: false, error: 'Failed to add reaction' };
    }
  }

  /**
   * Remove reaction from message
   */
  async removeReaction(
    conversationId: string,
    messageId: string,
    reactionType: string,
    userId: string,
  ): Promise<{ success: boolean; broadcast: boolean; error?: string }> {
    try {
      const db = await getDb();
      if (!db) {
        return { success: false, broadcast: false, error: 'Database connection failed' };
      }

      // Validate conversation membership
      const isMember = await db
        .select()
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, userId),
          ),
        );

      if (!isMember.length) {
        return { success: false, broadcast: false, error: 'User is not a member of this conversation' };
      }

      // Get message
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId));

      if (!message.length) {
        return { success: false, broadcast: false, error: 'Message not found' };
      }

      // Get current reactions
      const currentMessage = message[0];
      const reactions = (currentMessage.reactions as Record<string, string[]>) || {};

      // Check if user has this reaction
      if (!reactions[reactionType]?.includes(userId)) {
        return { success: true, broadcast: false };
      }

      // Remove reaction
      reactions[reactionType] = reactions[reactionType].filter((id) => id !== userId);

      // Clean up empty reaction types
      if (reactions[reactionType].length === 0) {
        delete reactions[reactionType];
      }

      // Update message
      await db
        .update(messages)
        .set({ reactions, updatedAt: new Date() })
        .where(eq(messages.id, messageId));

      // Broadcast reaction removal
      this.broadcastReactionRemoved(conversationId, messageId, reactionType, userId);

      return { success: true, broadcast: true };
    } catch (error) {
      console.error('Error removing reaction:', error);
      return { success: false, broadcast: false, error: 'Failed to remove reaction' };
    }
  }

  /**
   * Get reactions for message
   */
  async getReactions(messageId: string): Promise<Record<string, string[]>> {
    try {
      const db = await getDb();
      if (!db) {
        return {};
      }

      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId));

      if (!message.length) {
        return {};
      }

      return (message[0].reactions as Record<string, string[]>) || {};
    } catch (error) {
      console.error('Error getting reactions:', error);
      return {};
    }
  }

  /**
   * Broadcast reaction created event
   */
  private broadcastReactionCreated(
    conversationId: string,
    messageId: string,
    reactionType: string,
    userId: string,
  ): void {
    try {
      const payload: ReactionPayload = {
        conversationId,
        messageId,
        reactionType,
        userId,
        timestamp: new Date().toISOString(),
      };

      this.io.to(`conversation:${conversationId}`).emit('reaction.created', payload);
    } catch (error) {
      console.error('Error broadcasting reaction created:', error);
    }
  }

  /**
   * Broadcast reaction removed event
   */
  private broadcastReactionRemoved(
    conversationId: string,
    messageId: string,
    reactionType: string,
    userId: string,
  ): void {
    try {
      const payload: ReactionPayload = {
        conversationId,
        messageId,
        reactionType,
        userId,
        timestamp: new Date().toISOString(),
      };

      this.io.to(`conversation:${conversationId}`).emit('reaction.removed', payload);
    } catch (error) {
      console.error('Error broadcasting reaction removed:', error);
    }
  }

  /**
   * Clear old cache entries (older than 5 minutes)
   */
  clearOldCacheEntries(): void {
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;

    for (const [key, timestamp] of this.reactionCache.entries()) {
      if (now - timestamp > fiveMinutes) {
        this.reactionCache.delete(key);
      }
    }
  }

  /**
   * Sync reactions across user's devices
   */
  syncReactionsAcrossDevices(
    userId: string,
    conversationId: string,
    messageId: string,
    reactionType: string,
  ): void {
    try {
      const sockets = this.io.sockets.sockets;

      for (const socket of sockets.values()) {
        if (socket.data?.userId === userId) {
          socket.emit('reaction.synced', {
            conversationId,
            messageId,
            reactionType,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.error('Error syncing reactions:', error);
    }
  }
}
