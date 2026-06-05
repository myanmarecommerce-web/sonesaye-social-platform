/**
 * Socket.IO Authentication Middleware
 * Validates JWT tokens and attaches user context to socket
 */

import type { Socket } from 'socket.io';
import { sdk } from '../../_core/sdk';
import { COOKIE_NAME } from '../../_core/cookies';

export interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
    [key: string]: any;
  };
}

/**
 * Authentication middleware for Socket.IO
 * Validates JWT token from handshake and attaches user context
 */
export async function authMiddleware(socket: Socket, next: (err?: Error) => void): Promise<void> {
  try {
    // Get token from query, headers, or auth
    const token =
      socket.handshake.auth.token ||
      socket.handshake.headers.authorization?.replace('Bearer ', '') ||
      socket.handshake.query.token;

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    // Verify session token using SDK
    let userInfo: any;
    try {
      userInfo = await sdk.getUserInfo(token as string);
    } catch (error) {
      return next(new Error('Authentication error: Invalid token'));
    }

    if (!userInfo || !userInfo.openId) {
      return next(new Error('Authentication error: Invalid token payload'));
    }

    // Attach user info to socket data
    socket.data.userId = userInfo.openId;
    socket.data.email = userInfo.email;
    socket.data.name = userInfo.name;

    console.log(`[Socket.IO Auth] User ${userInfo.openId} authenticated`);

    next();
  } catch (error) {
    console.error('[Socket.IO Auth] Authentication error:', error);
    next(new Error('Authentication error: Internal server error'));
  }
}

/**
 * Extract user ID from socket
 */
export function getUserIdFromSocket(socket: Socket): string {
  return socket.data.userId;
}

/**
 * Check if socket is authenticated
 */
export function isSocketAuthenticated(socket: Socket): boolean {
  return !!socket.data.userId;
}

/**
 * Get user data from socket
 */
export function getUserDataFromSocket(socket: Socket) {
  return {
    userId: socket.data.userId,
    email: socket.data.email,
    name: socket.data.name,
  };
}
