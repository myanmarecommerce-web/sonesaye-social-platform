/**
 * Socket.IO Server
 * Central export for Socket.IO singleton instance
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
    throw new Error('Socket.IO server not initialized. Call initializeSocketServer first.');
  }
  return socketServer;
}

/**
 * Initialize Socket.IO server
 * Should be called once during application startup
 */
export async function setupSocketServer(expressServer: any): Promise<SocketIOServer> {
  if (socketServer) {
    return socketServer;
  }

  socketServer = await initializeSocketServer(expressServer);
  return socketServer;
}

/**
 * Check if Socket.IO server is initialized
 */
export function isSocketServerInitialized(): boolean {
  return socketServer !== null;
}

export type { SocketIOServer };
