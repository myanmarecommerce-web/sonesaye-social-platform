import { Server, Socket } from 'socket.io';
import { ReadReceiptService } from '../services/read-receipt.service';

/**
 * Read Receipt Event Handlers
 *
 * Handles Socket.IO events for read receipts:
 * - Client sends read.receipt event
 * - Server broadcasts read.receipt.updated to conversation members
 */

let readReceiptService: ReadReceiptService;

/**
 * Initialize read receipt handlers
 *
 * @param io - Socket.IO server instance
 */
export function initializeReadReceiptHandlers(io: Server): void {
  readReceiptService = new ReadReceiptService(io);

  // Cleanup old cache entries every 5 minutes
  setInterval(() => {
    readReceiptService.clearOldCacheEntries();
  }, 5 * 60 * 1000);
}

/**
 * Register read receipt event listeners on socket connection
 *
 * @param socket - Socket.IO socket instance
 */
export function registerReadReceiptListeners(socket: Socket): void {
  /**
   * Handle read receipt event from client
   *
   * Client sends:
   * {
   *   conversationId: string,
   *   messageId: string
   * }
   */
  socket.on('read.receipt', async (data: { conversationId: string; messageId: string }) => {
    try {
      const { conversationId, messageId } = data;
      const userId = socket.data?.userId;

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Validate input
      if (!conversationId || !messageId) {
        socket.emit('error', { message: 'Invalid input' });
        return;
      }

      // Mark message as read
      const result = await readReceiptService.markMessageAsRead(
        conversationId,
        messageId,
        userId,
      );

      if (!result.success) {
        socket.emit('error', { message: result.error || 'Failed to mark message as read' });
        return;
      }

      // Acknowledge to client
      socket.emit('read.receipt.ack', {
        conversationId,
        messageId,
        timestamp: new Date().toISOString(),
      });

      // Sync across user's other devices
      readReceiptService.syncReadReceiptAcrossDevices(userId, conversationId, messageId);
    } catch (error) {
      console.error('Error handling read receipt:', error);
      socket.emit('error', { message: 'Internal server error' });
    }
  });

  /**
   * Handle batch read receipt event
   *
   * Client sends:
   * {
   *   conversationId: string,
   *   messageIds: string[]
   * }
   */
  socket.on('read.receipt.batch', async (data: { conversationId: string; messageIds: string[] }) => {
    try {
      const { conversationId, messageIds } = data;
      const userId = socket.data?.userId;

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Validate input
      if (!conversationId || !Array.isArray(messageIds) || messageIds.length === 0) {
        socket.emit('error', { message: 'Invalid input' });
        return;
      }

      // Mark messages as read
      const result = await readReceiptService.markMessagesAsRead(
        conversationId,
        messageIds,
        userId,
      );

      // Acknowledge to client
      socket.emit('read.receipt.batch.ack', {
        conversationId,
        count: result.count,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error handling batch read receipt:', error);
      socket.emit('error', { message: 'Internal server error' });
    }
  });

  /**
   * Handle get message readers request
   *
   * Client sends:
   * {
   *   messageId: string
   * }
   */
  socket.on('read.receipt.get', async (data: { messageId: string }) => {
    try {
      const { messageId } = data;

      if (!messageId) {
        socket.emit('error', { message: 'Invalid input' });
        return;
      }

      const readers = await readReceiptService.getMessageReaders(messageId);

      socket.emit('read.receipt.data', {
        messageId,
        readers,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error getting message readers:', error);
      socket.emit('error', { message: 'Internal server error' });
    }
  });

  /**
   * Handle get unread count request
   *
   * Client sends:
   * {
   *   conversationId: string
   * }
   */
  socket.on('read.receipt.unread-count', async (data: { conversationId: string }) => {
    try {
      const { conversationId } = data;
      const userId = socket.data?.userId;

      if (!userId || !conversationId) {
        socket.emit('error', { message: 'Invalid input' });
        return;
      }

      const unreadCount = await readReceiptService.getUnreadCount(conversationId, userId);

      socket.emit('read.receipt.unread-count.data', {
        conversationId,
        unreadCount,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error getting unread count:', error);
      socket.emit('error', { message: 'Internal server error' });
    }
  });
}

/**
 * Get read receipt service instance
 *
 * @returns ReadReceiptService instance
 */
export function getReadReceiptService(): ReadReceiptService {
  if (!readReceiptService) {
    throw new Error('Read receipt service not initialized');
  }
  return readReceiptService;
}

/**
 * Broadcast read receipt to conversation
 *
 * Used by router to emit read receipt updates
 *
 * @param io - Socket.IO server instance
 * @param conversationId - Conversation ID
 * @param messageId - Message ID
 * @param readerId - User ID who read the message
 */
export function broadcastReadReceipt(
  io: Server,
  conversationId: string,
  messageId: string,
  readerId: string,
): void {
  try {
    const roomName = `conversation:${conversationId}`;
    io.to(roomName).emit('read.receipt.updated', {
      conversationId,
      messageId,
      readerId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error broadcasting read receipt:', error);
  }
}
