/**
 * Socket.IO Server
 * Central export for Socket.IO singleton instance with lifecycle management
 */

import { initializeSocketServer } from './server';
import type { Server as SocketIOServer } from 'socket.io';

let socketServer: SocketIOServer | null = null;

/**
 * Get or initialize Socket.IO server
 * Should be called once during application startup
 */
export function getSocketServer(): SocketIOServer {
  if (!socketServer) {
    throw new Error('Socket.IO server not initialized. Call setupSocketServer first.');
  }
  return socketServer;
}

/**
 * Initialize Socket.IO server
 * Should be called once during application startup
 */
export async function setupSocketServer(expressServer: any): Promise<SocketIOServer> {
  if (socketServer) {
    console.warn('[Socket.IO] Server already initialized, returning existing instance');
    return socketServer;
  }

  try {
    socketServer = await initializeSocketServer(expressServer);
    console.log('[Socket.IO] Server initialized successfully');
    return socketServer;
  } catch (error) {
    console.error('[Socket.IO] Failed to initialize server:', error);
    throw error;
  }
}

/**
 * Check if Socket.IO server is initialized
 */
export function isSocketServerInitialized(): boolean {
  return socketServer !== null;
}

/**
 * Close Socket.IO server gracefully
 */
export async function closeSocketServer(): Promise<void> {
  if (!socketServer) {
    console.warn('[Socket.IO] Server not initialized, nothing to close');
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      console.log('[Socket.IO] Closing server...');
      
      // Disconnect all sockets
      socketServer!.disconnectSockets();
      
      // Close server
      socketServer!.close(() => {
        console.log('[Socket.IO] Server closed successfully');
        socketServer = null;
        resolve();
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        console.warn('[Socket.IO] Close timeout, forcing shutdown');
        socketServer = null;
        resolve();
      }, 10000);
    } catch (error) {
      console.error('[Socket.IO] Error closing server:', error);
      socketServer = null;
      reject(error);
    }
  });
}

/**
 * Reset Socket.IO server (for testing)
 */
export function resetSocketServer(): void {
  socketServer = null;
}

/**
 * Get connected clients count
 */
export function getConnectedClientsCount(): number {
  if (!socketServer) return 0;
  return socketServer.engine.clientsCount;
}

export type { SocketIOServer };
