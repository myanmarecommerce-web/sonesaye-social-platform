/**
 * Socket.IO Presence Integration Service
 * Integrates Socket.IO connection events with PresenceService
 */

import type { Socket, Server as SocketIOServer } from 'socket.io';
import { PresenceService } from '../../services/presence.service';
import {
  joinPresenceRoom,
  leavePresenceRoom,
  joinUserRoom,
  leaveUserRoom,
  joinNotificationRoom,
  leaveNotificationRoom,
} from './room.service';

/**
 * Handle socket connection for presence
 * Updates user status to online and joins appropriate rooms
 */
export async function handleSocketConnection(
  socket: Socket,
  io: SocketIOServer,
  presenceService: PresenceService
): Promise<void> {
  const userId = socket.data.userId;

  if (!userId) {
    console.warn('[Presence Integration] Socket connected without userId');
    return;
  }

  try {
    // Update user presence to online
    await presenceService.setOnline(userId);

    // Join user room
    joinUserRoom(socket, userId);

    // Join online presence room
    joinPresenceRoom(socket, 'online');

    // Join notification room
    joinNotificationRoom(socket, userId);

    console.log(`[Presence Integration] User ${userId} connected and set to online`);
  } catch (error) {
    console.error(`[Presence Integration] Error handling connection for user ${userId}:`, error);
  }
}

/**
 * Handle socket disconnection for presence
 * Updates user status to offline after a grace period
 */
export async function handleSocketDisconnection(
  socket: Socket,
  io: SocketIOServer,
  presenceService: PresenceService,
  gracePeriodMs: number = 5000
): Promise<void> {
  const userId = socket.data.userId;

  if (!userId) {
    return;
  }

  try {
    // Check if user has other active connections
    const sockets = await io.in(`user:${userId}`).fetchSockets();

    // If no other connections exist, set user to offline after grace period
    if (sockets.length === 0) {
      setTimeout(async () => {
        try {
          // Check again to ensure no new connections were made
          const activeSockets = await io.in(`user:${userId}`).fetchSockets();
          if (activeSockets.length === 0) {
            await presenceService.setOffline(userId);
            console.log(`[Presence Integration] User ${userId} set to offline after grace period`);
          }
        } catch (error) {
          console.error(
            `[Presence Integration] Error setting user ${userId} to offline:`,
            error
          );
        }
      }, gracePeriodMs);
    }

    // Leave user room
    leaveUserRoom(socket, userId);

    // Leave online presence room
    leavePresenceRoom(socket, 'online');

    // Leave notification room
    leaveNotificationRoom(socket, userId);

    console.log(`[Presence Integration] User ${userId} disconnected`);
  } catch (error) {
    console.error(
      `[Presence Integration] Error handling disconnection for user ${userId}:`,
      error
    );
  }
}

/**
 * Handle presence status change
 * Updates room membership based on new status
 */
export async function handlePresenceStatusChange(
  socket: Socket,
  io: SocketIOServer,
  presenceService: PresenceService,
  userId: string,
  newStatus: 'online' | 'away' | 'busy' | 'offline'
): Promise<void> {
  try {
    // Get current status
    const presence = await presenceService.getPresence(userId);
    const oldStatus = presence?.status || 'offline';

    // Leave old presence room
    if (oldStatus !== newStatus) {
      leavePresenceRoom(socket, oldStatus as any);
      joinPresenceRoom(socket, newStatus);

      console.log(
        `[Presence Integration] User ${userId} status changed from ${oldStatus} to ${newStatus}`
      );
    }
  } catch (error) {
    console.error(
      `[Presence Integration] Error handling status change for user ${userId}:`,
      error
    );
  }
}

/**
 * Get online users in a conversation
 */
export async function getOnlineUsersInConversation(
  io: SocketIOServer,
  conversationId: string
): Promise<string[]> {
  try {
    const sockets = await io.in(`conversation:${conversationId}`).fetchSockets();
    const userIds = new Set<string>();

    sockets.forEach((socket) => {
      if (socket.data.userId) {
        userIds.add(socket.data.userId);
      }
    });

    return Array.from(userIds);
  } catch (error) {
    console.error(
      `[Presence Integration] Error getting online users in conversation ${conversationId}:`,
      error
    );
    return [];
  }
}

/**
 * Get all online users
 */
export async function getAllOnlineUsers(io: SocketIOServer): Promise<string[]> {
  try {
    const sockets = await io.in('presence:online').fetchSockets();
    const userIds = new Set<string>();

    sockets.forEach((socket) => {
      if (socket.data.userId) {
        userIds.add(socket.data.userId);
      }
    });

    return Array.from(userIds);
  } catch (error) {
    console.error('[Presence Integration] Error getting all online users:', error);
    return [];
  }
}

/**
 * Get user's socket count
 */
export async function getUserSocketCount(io: SocketIOServer, userId: string): Promise<number> {
  try {
    const sockets = await io.in(`user:${userId}`).fetchSockets();
    return sockets.length;
  } catch (error) {
    console.error(
      `[Presence Integration] Error getting socket count for user ${userId}:`,
      error
    );
    return 0;
  }
}

/**
 * Broadcast presence update to all users
 */
export function broadcastPresenceUpdate(
  io: SocketIOServer,
  userId: string,
  status: 'online' | 'away' | 'busy' | 'offline',
  lastSeen?: Date
): void {
  try {
    io.emit('user:presence-updated', {
      userId,
      status,
      lastSeen,
      timestamp: new Date(),
    });

    console.log(`[Presence Integration] Broadcasted presence update for user ${userId}`);
  } catch (error) {
    console.error(`[Presence Integration] Error broadcasting presence update:`, error);
  }
}
