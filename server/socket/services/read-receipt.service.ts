import { Server, Socket } from 'socket.io';
import { getDb } from '../../db';
import { messageReads, messages, conversationMembers } from '../../../drizzle/schema-chat';
import { eq, and } from 'drizzle-orm';

/**
 * Read Receipt Service
 *
 * Handles realtime read receipt broadcasting and validation.
 * Ensures database updates are the source of truth while providing
 * realtime updates to connected clients.
 */
export class ReadReceiptService {
  private io: Server;
  private readReceiptCache: Map<string, number> = new Map();
  private readonly DUPLICATE_PREVENTION_WINDOW = 1000; // 1 second

  constructor(io: Server) {
    this.io = io;
  }

  /**
   * Mark message as read and broadcast update
   *
   * @param conversationId - Conversation ID
   * @param messageId - Message ID
   * @param readerId - User ID marking message as read
   * @returns Success status and broadcast result
   */
  async markMessageAsRead(
    conversationId: string,
    messageId: string,
    readerId: string,
  ): Promise<{
    success: boolean;
    broadcast: boolean;
    error?: string;
  }> {
    try {
      const db = await getDb();
      if (!db) {
        return { success: false, broadcast: false, error: 'Database connection failed' };
      }

      // Validate membership
      const isMember = await db
        .select()
        .from(conversationMembers)
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, readerId),
          ),
        );

      if (!isMember.length) {
        return { success: false, broadcast: false, error: 'User is not a member of this conversation' };
      }

      // Check for duplicate receipt (prevent spam)
      const cacheKey = `${messageId}:${readerId}`;
      const lastReceiptTime = this.readReceiptCache.get(cacheKey);
      const now = Date.now();

      if (lastReceiptTime && now - lastReceiptTime < this.DUPLICATE_PREVENTION_WINDOW) {
        return { success: true, broadcast: false }; // Silently ignore duplicate
      }

      // Update cache
      this.readReceiptCache.set(cacheKey, now);

      // Verify message exists in conversation
      const message = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.id, messageId),
            eq(messages.conversationId, conversationId),
          ),
        );

      if (!message.length) {
        return { success: false, broadcast: false, error: 'Message not found' };
      }

      // Check if read receipt already exists
      const existingReceipt = await db
        .select()
        .from(messageReads)
        .where(
          and(
            eq(messageReads.messageId, messageId),
            eq(messageReads.userId, readerId),
          ),
        );

      if (existingReceipt.length) {
        return { success: true, broadcast: false }; // Already read
      }

      // Insert read receipt (database is source of truth)
      await db.insert(messageReads).values({
        messageId,
        userId: readerId,
        readAt: new Date(),
      });

      // Broadcast to conversation room
      this.broadcastReadReceipt(conversationId, messageId, readerId);

      return { success: true, broadcast: true };
    } catch (error) {
      console.error('Error marking message as read:', error);
      return { success: false, broadcast: false, error: 'Failed to mark message as read' };
    }
  }

  /**
   * Broadcast read receipt to conversation members
   *
   * @param conversationId - Conversation ID
   * @param messageId - Message ID
   * @param readerId - User ID who read the message
   */
  private broadcastReadReceipt(conversationId: string, messageId: string, readerId: string): void {
    try {
      const roomName = `conversation:${conversationId}`;
      this.io.to(roomName).emit('read.receipt.updated', {
        conversationId,
        messageId,
        readerId,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error broadcasting read receipt:', error);
      // Broadcast failure should not affect database operation
    }
  }

  /**
   * Get all readers for a message
   *
   * @param messageId - Message ID
   * @returns List of read receipts
   */
  async getMessageReaders(messageId: string): Promise<
    Array<{
      readerId: string;
      readAt: Date;
    }>
  > {
    try {
      const db = await getDb();
      if (!db) return [];

      const readers = await db
        .select({
          readerId: messageReads.userId,
          readAt: messageReads.readAt,
        })
        .from(messageReads)
        .where(eq(messageReads.messageId, messageId));

      return readers;
    } catch (error) {
      console.error('Error getting message readers:', error);
      return [];
    }
  }

  /**
   * Get unread message count for a conversation
   *
   * @param conversationId - Conversation ID
   * @param userId - User ID
   * @returns Unread message count
   */
  async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    try {
      const db = await getDb();
      if (!db) return 0;

      // Get all messages in conversation
      const allMessages = await db
        .select({ id: messages.id })
        .from(messages)
        .where(eq(messages.conversationId, conversationId));

      if (!allMessages.length) return 0;

      // Get read messages for user
      const readMessages = await db
        .select({ messageId: messageReads.messageId })
        .from(messageReads)
        .where(
          and(
            eq(messageReads.userId, userId),
            // Message ID must be in conversation
          ),
        );

      const readMessageIds = new Set(readMessages.map((r) => r.messageId));
      const unreadCount = allMessages.filter((m) => !readMessageIds.has(m.id)).length;

      return unreadCount;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Batch mark messages as read
   *
   * @param conversationId - Conversation ID
   * @param messageIds - Array of message IDs
   * @param readerId - User ID marking messages as read
   * @returns Success status
   */
  async markMessagesAsRead(
    conversationId: string,
    messageIds: string[],
    readerId: string,
  ): Promise<{ success: boolean; count: number }> {
    try {
      const db = await getDb();
      if (!db) return { success: false, count: 0 };

      let successCount = 0;

      for (const messageId of messageIds) {
        const result = await this.markMessageAsRead(conversationId, messageId, readerId);
        if (result.success) {
          successCount++;
        }
      }

      return { success: successCount > 0, count: successCount };
    } catch (error) {
      console.error('Error batch marking messages as read:', error);
      return { success: false, count: 0 };
    }
  }

  /**
   * Clear old cache entries (cleanup)
   *
   * Called periodically to prevent memory leaks
   */
  clearOldCacheEntries(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 minutes

    for (const [key, timestamp] of this.readReceiptCache.entries()) {
      if (now - timestamp > maxAge) {
        this.readReceiptCache.delete(key);
      }
    }
  }

  /**
   * Handle multi-device synchronization
   *
   * When same user connects from multiple devices,
   * sync read receipts across all connections
   *
   * @param userId - User ID
   * @param conversationId - Conversation ID
   * @param messageId - Message ID
   */
  syncReadReceiptAcrossDevices(userId: string, conversationId: string, messageId: string): void {
    try {
      // Get all sockets for this user
      const userSockets = this.io.sockets.sockets;
      const userConnections: Socket[] = [];

      for (const socket of userSockets.values()) {
        if (socket.data?.userId === userId) {
          userConnections.push(socket as Socket);
        }
      }

      // Emit to all user's connections
      userConnections.forEach((socket: Socket) => {
        socket.emit('read.receipt.synced', {
          conversationId,
          messageId,
          timestamp: new Date().toISOString(),
        });
      });
    } catch (error) {
      console.error('Error syncing read receipt across devices:', error);
    }
  }
}
