/**
 * Socket.IO Message and Typing Event Handlers
 * Registers and manages message and typing events
 */

import type { Socket, Server as SocketIOServer } from 'socket.io';
import { getTypingService } from '../services/typing.service';
import { leaveAllRooms, leaveConversationRoom, leaveTypingRoom } from '../services/room.service';
import { getUserIdFromSocket } from '../middleware/auth.middleware';

/**
 * Register message and typing event handlers
 */
export function registerMessageHandlers(socket: Socket, io: SocketIOServer): void {
  const userId = getUserIdFromSocket(socket);
  const typingService = getTypingService();

  // Typing started event
  socket.on('typing:started', (data: { conversationId: string }) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        socket.emit('error', { message: 'conversationId is required' });
        return;
      }

      // Start typing indicator
      typingService.startTyping(io, conversationId, userId);
    } catch (error) {
      console.error('[Socket.IO] Error handling typing:started:', error);
      socket.emit('error', { message: 'Failed to start typing' });
    }
  });

  // Typing stopped event
  socket.on('typing:stopped', (data: { conversationId: string }) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        socket.emit('error', { message: 'conversationId is required' });
        return;
      }

      // Stop typing indicator
      typingService.stopTyping(io, conversationId, userId);
    } catch (error) {
      console.error('[Socket.IO] Error handling typing:stopped:', error);
      socket.emit('error', { message: 'Failed to stop typing' });
    }
  });

  // Get typing users in conversation
  socket.on('typing:get-users', (data: { conversationId: string }, callback) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        callback({ error: 'conversationId is required' });
        return;
      }

      const typingUsers = typingService.getTypingUsers(conversationId);
      callback({ typingUsers });
    } catch (error) {
      console.error('[Socket.IO] Error handling typing:get-users:', error);
      callback({ error: 'Failed to get typing users' });
    }
  });

  // Get typing statistics
  socket.on('typing:get-stats', (data: { conversationId: string }, callback) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        callback({ error: 'conversationId is required' });
        return;
      }

      const stats = typingService.getTypingStats(conversationId);
      callback(stats);
    } catch (error) {
      console.error('[Socket.IO] Error handling typing:get-stats:', error);
      callback({ error: 'Failed to get typing stats' });
    }
  });
}

/**
 * Register message broadcasting handlers
 * These are called from the message router when messages are created/updated/deleted
 */
export function broadcastMessageCreated(
  io: SocketIOServer,
  conversationId: string,
  messageData: {
    messageId: string;
    senderId: string;
    content: string;
    timestamp: Date;
  }
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('message:created', {
      conversationId,
      ...messageData,
    });
  } catch (error) {
    console.error('[Socket.IO] Error broadcasting message:created:', error);
  }
}

/**
 * Broadcast message update
 */
export function broadcastMessageUpdated(
  io: SocketIOServer,
  conversationId: string,
  messageData: {
    messageId: string;
    content: string;
    editedAt: Date;
  }
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('message:updated', {
      conversationId,
      ...messageData,
    });
  } catch (error) {
    console.error('[Socket.IO] Error broadcasting message:updated:', error);
  }
}

/**
 * Broadcast message deletion
 */
export function broadcastMessageDeleted(
  io: SocketIOServer,
  conversationId: string,
  messageData: {
    messageId: string;
    deletedAt: Date;
  }
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('message:deleted', {
      conversationId,
      ...messageData,
    });
  } catch (error) {
    console.error('[Socket.IO] Error broadcasting message:deleted:', error);
  }
}

/**
 * Broadcast reaction created
 */
export function broadcastReactionCreated(
  io: SocketIOServer,
  conversationId: string,
  reactionData: {
    messageId: string;
    userId: string;
    emoji: string;
    timestamp: Date;
  }
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('reaction:created', {
      conversationId,
      ...reactionData,
    });
  } catch (error) {
    console.error('[Socket.IO] Error broadcasting reaction:created:', error);
  }
}

/**
 * Broadcast reaction removed
 */
export function broadcastReactionRemoved(
  io: SocketIOServer,
  conversationId: string,
  reactionData: {
    messageId: string;
    userId: string;
    emoji: string;
    timestamp: Date;
  }
): void {
  try {
    io.to(`conversation:${conversationId}`).emit('reaction:removed', {
      conversationId,
      ...reactionData,
    });
  } catch (error) {
    console.error('[Socket.IO] Error broadcasting reaction:removed:', error);
  }
}

/**
 * Cleanup on disconnect
 */
export function cleanupOnDisconnect(socket: Socket, io: SocketIOServer): void {
  try {
    const userId = getUserIdFromSocket(socket);
    const typingService = getTypingService();

    // Clean up typing indicators
    typingService.cleanupUserTyping(io, userId);

    // Leave all rooms
    leaveAllRooms(socket);
  } catch (error) {
    console.error('[Socket.IO] Error during cleanup:', error);
  }
}

/**
 * Leave conversation
 */
export function leaveConversation(socket: Socket, conversationId: string): void {
  try {
    leaveConversationRoom(socket, conversationId);
    leaveTypingRoom(socket, conversationId);
  } catch (error) {
    console.error('[Socket.IO] Error leaving conversation:', error);
  }
}

/**
 * Join conversation
 */
export function joinConversation(socket: Socket, conversationId: string): void {
  try {
    socket.join(`conversation:${conversationId}`);
    socket.join(`typing:${conversationId}`);
  } catch (error) {
    console.error('[Socket.IO] Error joining conversation:', error);
  }
}
