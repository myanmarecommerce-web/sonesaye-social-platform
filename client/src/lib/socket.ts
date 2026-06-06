import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

/**
 * Initialize Socket.IO client connection
 * @param token - JWT authentication token
 * @returns Socket instance
 */
export function initializeSocket(token: string): Socket {
  if (socket?.connected) {
    return socket;
  }

  const socketUrl = import.meta.env.VITE_API_URL || window.location.origin;

  socket = io(socketUrl, {
    auth: {
      token,
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket?.id);
  });

  socket.on('disconnect', (reason: string) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error: Error) => {
    console.error('Socket connection error:', error);
  });

  return socket;
}

/**
 * Get the current Socket instance
 * @returns Socket instance or null if not initialized
 */
export function getSocket(): Socket | null {
  return socket;
}

/**
 * Disconnect Socket.IO client
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Join a conversation room
 * @param conversationId - Conversation ID
 */
export function joinConversation(conversationId: string): void {
  if (socket?.connected) {
    socket.emit('join_conversation', { conversationId });
  }
}

/**
 * Leave a conversation room
 * @param conversationId - Conversation ID
 */
export function leaveConversation(conversationId: string): void {
  if (socket?.connected) {
    socket.emit('leave_conversation', { conversationId });
  }
}

/**
 * Start typing indicator
 * @param conversationId - Conversation ID
 */
export function startTyping(conversationId: string): void {
  if (socket?.connected) {
    socket.emit('typing.started', { conversationId });
  }
}

/**
 * Stop typing indicator
 * @param conversationId - Conversation ID
 */
export function stopTyping(conversationId: string): void {
  if (socket?.connected) {
    socket.emit('typing.stopped', { conversationId });
  }
}

/**
 * Mark message as read
 * @param conversationId - Conversation ID
 * @param messageId - Message ID
 */
export function markMessageAsRead(conversationId: string, messageId: string): void {
  if (socket?.connected) {
    socket.emit('read.receipt', { conversationId, messageId });
  }
}

/**
 * Add reaction to message
 * @param conversationId - Conversation ID
 * @param messageId - Message ID
 * @param reactionType - Emoji reaction type
 */
export function addReaction(conversationId: string, messageId: string, reactionType: string): void {
  if (socket?.connected) {
    socket.emit('reaction.add', { conversationId, messageId, reactionType });
  }
}

/**
 * Remove reaction from message
 * @param conversationId - Conversation ID
 * @param messageId - Message ID
 * @param reactionType - Emoji reaction type
 */
export function removeReaction(conversationId: string, messageId: string, reactionType: string): void {
  if (socket?.connected) {
    socket.emit('reaction.remove', { conversationId, messageId, reactionType });
  }
}

/**
 * Listen for realtime message creation
 * @param callback - Callback function
 */
export function onMessageCreated(callback: (data: any) => void): void {
  if (socket) {
    socket.on('message.created', callback);
  }
}

/**
 * Listen for realtime message update
 * @param callback - Callback function
 */
export function onMessageUpdated(callback: (data: any) => void): void {
  if (socket) {
    socket.on('message.updated', callback);
  }
}

/**
 * Listen for realtime message deletion
 * @param callback - Callback function
 */
export function onMessageDeleted(callback: (data: any) => void): void {
  if (socket) {
    socket.on('message.deleted', callback);
  }
}

/**
 * Listen for typing started event
 * @param callback - Callback function
 */
export function onTypingStarted(callback: (data: any) => void): void {
  if (socket) {
    socket.on('typing.started', callback);
  }
}

/**
 * Listen for typing stopped event
 * @param callback - Callback function
 */
export function onTypingStopped(callback: (data: any) => void): void {
  if (socket) {
    socket.on('typing.stopped', callback);
  }
}

/**
 * Listen for read receipt updates
 * @param callback - Callback function
 */
export function onReadReceiptUpdated(callback: (data: any) => void): void {
  if (socket) {
    socket.on('read.receipt.updated', callback);
  }
}

/**
 * Listen for reaction created event
 * @param callback - Callback function
 */
export function onReactionCreated(callback: (data: any) => void): void {
  if (socket) {
    socket.on('reaction.created', callback);
  }
}

/**
 * Listen for reaction removed event
 * @param callback - Callback function
 */
export function onReactionRemoved(callback: (data: any) => void): void {
  if (socket) {
    socket.on('reaction.removed', callback);
  }
}

/**
 * Listen for user online event
 * @param callback - Callback function
 */
export function onUserOnline(callback: (data: any) => void): void {
  if (socket) {
    socket.on('user.online', callback);
  }
}

/**
 * Listen for user offline event
 * @param callback - Callback function
 */
export function onUserOffline(callback: (data: any) => void): void {
  if (socket) {
    socket.on('user.offline', callback);
  }
}

/**
 * Remove all listeners
 */
export function removeAllListeners(): void {
  if (socket) {
    socket.removeAllListeners();
  }
}

/**
 * Remove specific listener
 * @param event - Event name
 * @param callback - Callback function
 */
export function removeListener(event: string, callback: (...args: any[]) => void): void {
  if (socket) {
    socket.off(event, callback);
  }
}
