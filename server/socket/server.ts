/**
 * Socket.IO Server Configuration
 * Initializes Socket.IO with authentication, namespaces, and middleware
 */

import { Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import { authMiddleware } from './middleware/auth.middleware';

export interface SocketIOConfig {
  cors?: {
    origin: string | string[];
    credentials: boolean;
  };
  transports?: string[];
  maxHttpBufferSize?: number;
  pingInterval?: number;
  pingTimeout?: number;
}

/**
 * Initialize Socket.IO server with default configuration
 */
export async function initializeSocketServer(
  expressServer: HTTPServer,
  config?: SocketIOConfig
): Promise<SocketIOServer> {
  const defaultConfig: SocketIOConfig = {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    maxHttpBufferSize: 1e6,
    pingInterval: 25000,
    pingTimeout: 60000,
  };

  const finalConfig = { ...defaultConfig, ...config };

  // Create Socket.IO server
  const io = new SocketIOServer(expressServer, {
    cors: finalConfig.cors,
    transports: finalConfig.transports as any,
    maxHttpBufferSize: finalConfig.maxHttpBufferSize,
    pingInterval: finalConfig.pingInterval,
    pingTimeout: finalConfig.pingTimeout,
  });

  // Apply authentication middleware
  io.use(authMiddleware);

  // Set up namespaces
  setupNamespaces(io);

  // Set up connection handlers
  setupConnectionHandlers(io);

  return io;
}

/**
 * Setup Socket.IO namespaces
 */
function setupNamespaces(io: SocketIOServer): void {
  // Messenger namespace (legacy - deprecated)
  io.of('/messenger').on('connection', (socket) => {
    console.log(`[Socket.IO] User ${socket.data.userId} connected to /messenger (legacy)`);
  });

  // Sonesaye Chat namespace (new - primary)
  io.of('/sonesaye-chat').on('connection', (socket) => {
    console.log(`[Socket.IO] User ${socket.data.userId} connected to /sonesaye-chat`);
  });

  // Presence namespace
  io.of('/presence').on('connection', (socket) => {
    console.log(`[Socket.IO] User ${socket.data.userId} connected to /presence`);
  });

  // Typing namespace
  io.of('/typing').on('connection', (socket) => {
    console.log(`[Socket.IO] User ${socket.data.userId} connected to /typing`);
  });

  // Notifications namespace
  io.of('/notifications').on('connection', (socket) => {
    console.log(`[Socket.IO] User ${socket.data.userId} connected to /notifications`);
  });
}

/**
 * Setup global connection handlers
 */
function setupConnectionHandlers(io: SocketIOServer): void {
  // Handle connections on default namespace
  io.on('connection', (socket) => {
    const userId = socket.data.userId;

    console.log(`[Socket.IO] User ${userId} connected with socket ID ${socket.id}`);

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] User ${userId} disconnected: ${reason}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`[Socket.IO] Error for user ${userId}:`, error);
    });
  });
}

/**
 * Get namespace instance
 */
export function getNamespace(io: SocketIOServer, namespace: string) {
  return io.of(namespace);
}

/**
 * Broadcast to all connected clients
 */
export function broadcastToAll(io: SocketIOServer, event: string, data: any): void {
  io.emit(event, data);
}

/**
 * Broadcast to specific namespace
 */
export function broadcastToNamespace(
  io: SocketIOServer,
  namespace: string,
  event: string,
  data: any
): void {
  io.of(namespace).emit(event, data);
}

/**
 * Broadcast to specific room
 */
export function broadcastToRoom(
  io: SocketIOServer,
  room: string,
  event: string,
  data: any
): void {
  io.to(room).emit(event, data);
}

/**
 * Broadcast to specific room in namespace
 */
export function broadcastToRoomInNamespace(
  io: SocketIOServer,
  namespace: string,
  room: string,
  event: string,
  data: any
): void {
  io.of(namespace).to(room).emit(event, data);
}

/**
 * Send to specific socket
 */
export function sendToSocket(
  io: SocketIOServer,
  socketId: string,
  event: string,
  data: any
): void {
  io.to(socketId).emit(event, data);
}

/**
 * Send to specific socket in namespace
 */
export function sendToSocketInNamespace(
  io: SocketIOServer,
  namespace: string,
  socketId: string,
  event: string,
  data: any
): void {
  io.of(namespace).to(socketId).emit(event, data);
}

/**
 * Get connected clients count
 */
export function getConnectedClientsCount(io: SocketIOServer): number {
  return io.engine.clientsCount;
}

/**
 * Get connected clients count in namespace
 */
export function getConnectedClientsCountInNamespace(
  io: SocketIOServer,
  namespace: string
): number {
  return io.of(namespace).sockets.size;
}
