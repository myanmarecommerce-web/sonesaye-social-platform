import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { verifyToken } from '../_core/auth-middleware';
import type { User } from '../../shared/types';

/**
 * Real-time Socket.IO Server Configuration
 * Handles WebSocket connections with Redis Pub/Sub for distributed messaging
 */

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: User;
  sessionId?: string;
}

export interface SocketServerConfig {
  httpServer: HTTPServer;
  redisUrl?: string;
  corsOrigin?: string | string[];
}

let io: SocketIOServer | null = null;
let redisClient: ReturnType<typeof createClient> | null = null;
let redisPubClient: ReturnType<typeof createClient> | null = null;

/**
 * Initialize Socket.IO server with Redis adapter
 */
export async function initializeSocketServer(config: SocketServerConfig): Promise<SocketIOServer> {
  const { httpServer, redisUrl = process.env.REDIS_URL, corsOrigin = '*' } = config;

  // Initialize Socket.IO
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  // Initialize Redis clients for Pub/Sub
  if (redisUrl) {
    try {
      redisClient = createClient({ url: redisUrl });
      redisPubClient = redisClient.duplicate();

      await redisClient.connect();
      await redisPubClient.connect();

      // Setup Redis adapter for Socket.IO
      io.adapter(createAdapter(redisClient, redisPubClient));

      console.log('[Socket.IO] Redis adapter initialized');
    } catch (error) {
      console.error('[Socket.IO] Redis connection failed:', error);
      console.log('[Socket.IO] Falling back to in-memory adapter');
    }
  }

  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      // Verify JWT token
      const decoded = await verifyToken(token);
      if (!decoded) {
        return next(new Error('Invalid token'));
      }

      socket.userId = decoded.userId;
      socket.user = decoded;
      socket.sessionId = socket.id;

      next();
    } catch (error) {
      console.error('[Socket.IO] Authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  // Connection handler
  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`[Socket.IO] User connected: ${socket.userId} (${socket.id})`);

    // Join user's personal room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      socket.join(`user:${socket.userId}:notifications`);
    }

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`[Socket.IO] User disconnected: ${socket.userId} (${socket.id})`);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`[Socket.IO] Socket error for ${socket.userId}:`, error);
    });
  });

  return io;
}

/**
 * Get Socket.IO instance
 */
export function getSocketServer(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.IO server not initialized');
  }
  return io;
}

/**
 * Emit event to specific user
 */
export async function emitToUser(userId: string, event: string, data: any): Promise<void> {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, data);
}

/**
 * Emit event to specific room
 */
export async function emitToRoom(room: string, event: string, data: any): Promise<void> {
  if (!io) return;
  io.to(room).emit(event, data);
}

/**
 * Emit event to all connected clients
 */
export async function broadcastEvent(event: string, data: any): Promise<void> {
  if (!io) return;
  io.emit(event, data);
}

/**
 * Get connected users count
 */
export async function getConnectedUsersCount(): Promise<number> {
  if (!io) return 0;
  const sockets = await io.fetchSockets();
  return sockets.length;
}

/**
 * Get users in specific room
 */
export async function getUsersInRoom(room: string): Promise<string[]> {
  if (!io) return [];
  const sockets = await io.in(room).fetchSockets();
  return sockets
    .map((socket: AuthenticatedSocket) => socket.userId)
    .filter((userId): userId is string => !!userId);
}

/**
 * Close Socket.IO server
 */
export async function closeSocketServer(): Promise<void> {
  if (io) {
    io.close();
    io = null;
  }

  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }

  if (redisPubClient) {
    await redisPubClient.quit();
    redisPubClient = null;
  }

  console.log('[Socket.IO] Server closed');
}

export default {
  initializeSocketServer,
  getSocketServer,
  emitToUser,
  emitToRoom,
  broadcastEvent,
  getConnectedUsersCount,
  getUsersInRoom,
  closeSocketServer,
};
