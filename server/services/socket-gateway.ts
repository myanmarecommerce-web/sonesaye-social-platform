import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { getDb } from '../db';
import { onlineStatus, messages, conversationMembers, conversations, messageReads } from '../../drizzle/schema-chat';
import { eq, and } from 'drizzle-orm';

// ============================================================================
// TYPES
// ============================================================================

export interface UserSocket {
  userId: string;
  socketId: string;
  deviceType: 'mobile' | 'desktop' | 'web';
  connectedAt: Date;
}

export interface TypingUser {
  userId: string;
  username: string;
  conversationId: string;
}

// ============================================================================
// SOCKET GATEWAY
// ============================================================================

export class SocketGateway {
  private io: SocketIOServer;
  private redisClient: ReturnType<typeof createClient>;
  private userSockets: Map<string, UserSocket[]> = new Map();
  private typingUsers: Map<string, Set<string>> = new Map(); // conversationId -> Set<userId>

  constructor(httpServer: HTTPServer, redisUrl: string) {
    // Initialize Socket.IO
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
      },
      transports: ['websocket', 'polling'],
      pingInterval: 25000,
      pingTimeout: 60000,
    });

    // Initialize Redis client
    this.redisClient = createClient({ url: redisUrl });
    this.setupRedisAdapter();
    this.setupEventHandlers();
  }

  /**
   * Setup Redis adapter for distributed messaging
   */
  private async setupRedisAdapter() {
    try {
      await this.redisClient.connect();
      const pubClient = this.redisClient.duplicate();
      await pubClient.connect();

      this.io.adapter(createAdapter(this.redisClient, pubClient));
      console.log('✅ Socket.IO Redis adapter connected');
    } catch (error) {
      console.error('❌ Failed to setup Redis adapter:', error);
    }
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupEventHandlers() {
    this.io.on('connection', (socket: Socket) => {
      console.log(`✅ User connected: ${socket.id}`);

      // User authentication & join
      socket.on('user:join', (data: { userId: string; deviceType: string }) => {
        this.handleUserJoin(socket, data);
      });

      // Message events
      socket.on('message:send', (data: any) => this.handleMessageSend(socket, data));
      socket.on('message:edit', (data: any) => this.handleMessageEdit(socket, data));
      socket.on('message:delete', (data: any) => this.handleMessageDelete(socket, data));
      socket.on('message:react', (data: any) => this.handleMessageReact(socket, data));

      // Typing indicators
      socket.on('typing:start', (data: any) => this.handleTypingStart(socket, data));
      socket.on('typing:stop', (data: any) => this.handleTypingStop(socket, data));

      // Read receipts
      socket.on('message:read', (data: any) => this.handleMessageRead(socket, data));
      socket.on('conversation:read', (data: any) => this.handleConversationRead(socket, data));

      // Call events
      socket.on('call:initiate', (data: any) => this.handleCallInitiate(socket, data));
      socket.on('call:answer', (data: any) => this.handleCallAnswer(socket, data));
      socket.on('call:reject', (data: any) => this.handleCallReject(socket, data));
      socket.on('call:end', (data: any) => this.handleCallEnd(socket, data));

      // Disconnect
      socket.on('disconnect', () => this.handleUserDisconnect(socket));
    });
  }

  /**
   * Handle user join
   */
  private async handleUserJoin(socket: Socket, data: { userId: string; deviceType: string }) {
    try {
      const { userId, deviceType } = data;

      // Store socket connection
      if (!this.userSockets.has(userId)) {
        this.userSockets.set(userId, []);
      }
      this.userSockets.get(userId)!.push({
        userId,
        socketId: socket.id,
        deviceType: deviceType as 'mobile' | 'desktop' | 'web',
        connectedAt: new Date(),
      });

      // Update online status in database
      const db = await getDb();
      if (db) {
        await db
          .delete(onlineStatus)
          .where(eq(onlineStatus.userId, userId));

        await db.insert(onlineStatus).values({
          userId,
          isOnline: true,
          deviceType,
          socketId: socket.id,
        });
      }

      // Join user to their own room
      socket.join(`user:${userId}`);

      // Broadcast user online status
      this.io.emit('user:online', {
        userId,
        isOnline: true,
        timestamp: new Date(),
      });

      console.log(`✅ User ${userId} joined (${deviceType})`);
    } catch (error) {
      console.error('❌ Error handling user join:', error);
    }
  }

  /**
   * Handle message send
   */
  private async handleMessageSend(socket: Socket, data: any) {
    try {
      const { conversationId, content, type = 'text', mediaUrl, replyToMessageId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Create message
      const message = await db
        .insert(messages)
        .values({
          conversationId,
          senderId: userId,
          type,
          content,
          mediaUrl,
          replyToMessageId,
        })
        .returning();

      // Update conversation last message
      await db
        .update(conversations)
        .set({
          lastMessageAt: new Date(),
          lastMessageContent: content,
          lastMessageSenderId: userId,
          messageCount: (await db.select().from(conversations).where(eq(conversations.id, conversationId)))[0]?.messageCount || 0 + 1,
        })
        .where(eq(conversations.id, conversationId));

      // Broadcast message to conversation
      this.io.to(`conversation:${conversationId}`).emit('message:new', {
        ...message[0],
        sender: { id: userId },
        timestamp: new Date(),
      });

      // Send notification to members
      await this.notifyConversationMembers(conversationId, {
        type: 'message',
        title: 'New message',
        body: content,
        messageId: message[0].id,
      });

      socket.emit('message:sent', { messageId: message[0].id });
    } catch (error) {
      console.error('❌ Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  /**
   * Handle message edit
   */
  private async handleMessageEdit(socket: Socket, data: any) {
    try {
      const { messageId, content } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Verify ownership
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (message.length === 0 || message[0].senderId !== userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Update message
      await db
        .update(messages)
        .set({
          content,
          isEdited: true,
          editedAt: new Date(),
        })
        .where(eq(messages.id, messageId));

      // Broadcast edit
      this.io.to(`conversation:${message[0].conversationId}`).emit('message:edited', {
        messageId,
        content,
        editedAt: new Date(),
      });
    } catch (error) {
      console.error('❌ Error editing message:', error);
      socket.emit('error', { message: 'Failed to edit message' });
    }
  }

  /**
   * Handle message delete
   */
  private async handleMessageDelete(socket: Socket, data: any) {
    try {
      const { messageId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Verify ownership
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (message.length === 0 || message[0].senderId !== userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Soft delete message
      await db
        .update(messages)
        .set({
          isDeleted: true,
          deletedAt: new Date(),
        })
        .where(eq(messages.id, messageId));

      // Broadcast deletion
      this.io.to(`conversation:${message[0].conversationId}`).emit('message:deleted', {
        messageId,
      });
    } catch (error) {
      console.error('❌ Error deleting message:', error);
      socket.emit('error', { message: 'Failed to delete message' });
    }
  }

  /**
   * Handle message reaction
   */
  private async handleMessageReact(socket: Socket, data: any) {
    try {
      const { messageId, emoji, action } = data; // action: 'add' or 'remove'
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) {
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Get message
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (message.length === 0) {
        socket.emit('error', { message: 'Message not found' });
        return;
      }

      // Update reactions
      const reactions = (message[0].reactions as any) || {};
      if (!reactions[emoji]) {
        reactions[emoji] = [];
      }

      if (action === 'add') {
        if (!reactions[emoji].includes(userId)) {
          reactions[emoji].push(userId);
        }
      } else if (action === 'remove') {
        reactions[emoji] = reactions[emoji].filter((id: string) => id !== userId);
        if (reactions[emoji].length === 0) {
          delete reactions[emoji];
        }
      }

      // Update message
      await db
        .update(messages)
        .set({ reactions })
        .where(eq(messages.id, messageId));

      // Broadcast reaction
      this.io.to(`conversation:${message[0].conversationId}`).emit('message:reacted', {
        messageId,
        emoji,
        action,
        userId,
        reactions,
      });
    } catch (error) {
      console.error('❌ Error reacting to message:', error);
      socket.emit('error', { message: 'Failed to react' });
    }
  }

  /**
   * Handle typing start
   */
  private handleTypingStart(socket: Socket, data: any) {
    try {
      const { conversationId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      if (!this.typingUsers.has(conversationId)) {
        this.typingUsers.set(conversationId, new Set());
      }
      this.typingUsers.get(conversationId)!.add(userId);

      // Broadcast typing indicator
      this.io.to(`conversation:${conversationId}`).emit('typing:indicator', {
        conversationId,
        userId,
        isTyping: true,
      });

      // Auto-clear after 5 seconds
      setTimeout(() => {
        this.handleTypingStop(socket, data);
      }, 5000);
    } catch (error) {
      console.error('❌ Error handling typing start:', error);
    }
  }

  /**
   * Handle typing stop
   */
  private handleTypingStop(socket: Socket, data: any) {
    try {
      const { conversationId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      this.typingUsers.get(conversationId)?.delete(userId);

      // Broadcast typing stop
      this.io.to(`conversation:${conversationId}`).emit('typing:indicator', {
        conversationId,
        userId,
        isTyping: false,
      });
    } catch (error) {
      console.error('❌ Error handling typing stop:', error);
    }
  }

  /**
   * Handle message read
   */
  private async handleMessageRead(socket: Socket, data: any) {
    try {
      const { messageId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Record read
      try {
        await db.insert(messageReads).values({
          messageId,
          userId,
        });
      } catch (e) {
        // Already read, ignore
      }

      // Get message and broadcast read receipt
      const message = await db
        .select()
        .from(messages)
        .where(eq(messages.id, messageId))
        .limit(1);

      if (message.length > 0) {
        this.io.to(`conversation:${message[0].conversationId}`).emit('message:read', {
          messageId,
          userId,
          readAt: new Date(),
        });
      }
    } catch (error) {
      console.error('❌ Error handling message read:', error);
    }
  }

  /**
   * Handle conversation read
   */
  private async handleConversationRead(socket: Socket, data: any) {
    try {
      const { conversationId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      const db = await getDb();
      if (!db) throw new Error('Database connection failed');

      // Update member's last read
      await db
        .update(conversationMembers)
        .set({
          lastReadAt: new Date(),
          unreadCount: 0,
        })
        .where(
          and(
            eq(conversationMembers.conversationId, conversationId),
            eq(conversationMembers.userId, userId),
          ),
        );

      // Broadcast read
      this.io.to(`conversation:${conversationId}`).emit('conversation:read', {
        conversationId,
        userId,
        readAt: new Date(),
      });
    } catch (error) {
      console.error('❌ Error handling conversation read:', error);
    }
  }

  /**
   * Handle call initiate
   */
  private handleCallInitiate(socket: Socket, data: any) {
    try {
      const { conversationId, callType, targetUserId } = data;
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      // Send call to target user
      this.io.to(`user:${targetUserId}`).emit('call:incoming', {
        conversationId,
        callType,
        callerId: userId,
        callerSocketId: socket.id,
      });
    } catch (error) {
      console.error('❌ Error initiating call:', error);
    }
  }

  /**
   * Handle call answer
   */
  private handleCallAnswer(socket: Socket, data: any) {
    try {
      const { conversationId, callerId } = data;

      // Notify caller
      this.io.to(`user:${callerId}`).emit('call:answered', {
        conversationId,
        answererSocketId: socket.id,
      });
    } catch (error) {
      console.error('❌ Error answering call:', error);
    }
  }

  /**
   * Handle call reject
   */
  private handleCallReject(socket: Socket, data: any) {
    try {
      const { conversationId, callerId } = data;

      // Notify caller
      this.io.to(`user:${callerId}`).emit('call:rejected', {
        conversationId,
      });
    } catch (error) {
      console.error('❌ Error rejecting call:', error);
    }
  }

  /**
   * Handle call end
   */
  private handleCallEnd(socket: Socket, data: any) {
    try {
      const { conversationId } = data;

      // Broadcast call end
      this.io.to(`conversation:${conversationId}`).emit('call:ended', {
        conversationId,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('❌ Error ending call:', error);
    }
  }

  /**
   * Handle user disconnect
   */
  private async handleUserDisconnect(socket: Socket) {
    try {
      const userId = this.getUserIdFromSocket(socket);

      if (!userId) return;

      // Remove socket
      const sockets = this.userSockets.get(userId);
      if (sockets) {
        const index = sockets.findIndex((s) => s.socketId === socket.id);
        if (index > -1) {
          sockets.splice(index, 1);
        }
      }

      // If no more sockets, mark as offline
      if (!sockets || sockets.length === 0) {
        const db = await getDb();
        if (db) {
          await db
            .update(onlineStatus)
            .set({
              isOnline: false,
              lastSeenAt: new Date(),
            })
            .where(eq(onlineStatus.userId, userId));
        }

        // Broadcast user offline
        this.io.emit('user:offline', {
          userId,
          isOnline: false,
          timestamp: new Date(),
        });
      }

      console.log(`✅ User ${userId} disconnected`);
    } catch (error) {
      console.error('❌ Error handling disconnect:', error);
    }
  }

  /**
   * Get user ID from socket
   */
  private getUserIdFromSocket(socket: Socket): string | null {
    const userId = socket.handshake.auth.userId || socket.handshake.query.userId;
    return userId as string | null;
  }

  /**
   * Notify conversation members
   */
  private async notifyConversationMembers(conversationId: string, notification: any) {
    try {
      const db = await getDb();
      if (!db) return;

      const members = await db
        .select()
        .from(conversationMembers)
        .where(eq(conversationMembers.conversationId, conversationId));

      for (const member of members) {
        this.io.to(`user:${member.userId}`).emit('notification:new', notification);
      }
    } catch (error) {
      console.error('❌ Error notifying members:', error);
    }
  }

  /**
   * Join user to conversation room
   */
  public joinConversation(userId: string, conversationId: string) {
    const userSockets = this.userSockets.get(userId);
    if (userSockets) {
      userSockets.forEach((socket) => {
        this.io.sockets.sockets.get(socket.socketId)?.join(`conversation:${conversationId}`);
      });
    }
  }

  /**
   * Leave user from conversation room
   */
  public leaveConversation(userId: string, conversationId: string) {
    const userSockets = this.userSockets.get(userId);
    if (userSockets) {
      userSockets.forEach((socket) => {
        this.io.sockets.sockets.get(socket.socketId)?.leave(`conversation:${conversationId}`);
      });
    }
  }

  /**
   * Get Socket.IO instance
   */
  public getIO(): SocketIOServer {
    return this.io;
  }

  /**
   * Shutdown
   */
  public async shutdown() {
    await this.redisClient.quit();
    this.io.close();
    console.log('✅ Socket gateway shutdown');
  }
}

export default SocketGateway;
