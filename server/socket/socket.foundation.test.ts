/**
 * Socket.IO Foundation Layer Tests
 * Tests for Socket.IO server setup, authentication, room management, and presence integration
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Socket, Server as SocketIOServer } from 'socket.io';
import {
  getUserRoom,
  getConversationRoom,
  getPresenceRoom,
  getTypingRoom,
  getNotificationRoom,
  joinUserRoom,
  leaveUserRoom,
  joinConversationRoom,
  leaveConversationRoom,
  joinPresenceRoom,
  leavePresenceRoom,
  joinTypingRoom,
  leaveTypingRoom,
  joinNotificationRoom,
  leaveNotificationRoom,
  getSocketRooms,
  leaveAllRooms,
} from './services/room.service';
import {
  getUserIdFromSocket,
  isSocketAuthenticated,
  getUserDataFromSocket,
} from './middleware/auth.middleware';
import { getAllEventNames, isUserEvent, isMessageEvent, isTypingEvent } from './events';

describe('Socket.IO Foundation Layer', () => {
  describe('Room Naming', () => {
    it('should generate correct user room name', () => {
      const room = getUserRoom('user123');
      expect(room).toBe('user:user123');
    });

    it('should generate correct conversation room name', () => {
      const room = getConversationRoom('conv456');
      expect(room).toBe('conversation:conv456');
    });

    it('should generate correct presence room name', () => {
      const room = getPresenceRoom('online');
      expect(room).toBe('presence:online');
    });

    it('should generate correct typing room name', () => {
      const room = getTypingRoom('conv789');
      expect(room).toBe('typing:conv789');
    });

    it('should generate correct notification room name', () => {
      const room = getNotificationRoom('user123');
      expect(room).toBe('notification:user123');
    });

    it('should handle all presence statuses', () => {
      const statuses = ['online', 'away', 'busy', 'offline'] as const;
      statuses.forEach((status) => {
        const room = getPresenceRoom(status);
        expect(room).toBe(`presence:${status}`);
      });
    });
  });

  describe('Room Operations', () => {
    let mockSocket: Partial<Socket>;

    beforeEach(() => {
      mockSocket = {
        id: 'socket123',
        data: { userId: 'user123' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(['socket123']),
      };
    });

    it('should join user room', () => {
      joinUserRoom(mockSocket as Socket, 'user123');
      expect(mockSocket.join).toHaveBeenCalledWith('user:user123');
    });

    it('should leave user room', () => {
      leaveUserRoom(mockSocket as Socket, 'user123');
      expect(mockSocket.leave).toHaveBeenCalledWith('user:user123');
    });

    it('should join conversation room', () => {
      joinConversationRoom(mockSocket as Socket, 'conv456');
      expect(mockSocket.join).toHaveBeenCalledWith('conversation:conv456');
    });

    it('should leave conversation room', () => {
      leaveConversationRoom(mockSocket as Socket, 'conv456');
      expect(mockSocket.leave).toHaveBeenCalledWith('conversation:conv456');
    });

    it('should join presence room', () => {
      joinPresenceRoom(mockSocket as Socket, 'online');
      expect(mockSocket.join).toHaveBeenCalledWith('presence:online');
    });

    it('should leave presence room', () => {
      leavePresenceRoom(mockSocket as Socket, 'online');
      expect(mockSocket.leave).toHaveBeenCalledWith('presence:online');
    });

    it('should join typing room', () => {
      joinTypingRoom(mockSocket as Socket, 'conv789');
      expect(mockSocket.join).toHaveBeenCalledWith('typing:conv789');
    });

    it('should leave typing room', () => {
      leaveTypingRoom(mockSocket as Socket, 'conv789');
      expect(mockSocket.leave).toHaveBeenCalledWith('typing:conv789');
    });

    it('should join notification room', () => {
      joinNotificationRoom(mockSocket as Socket, 'user123');
      expect(mockSocket.join).toHaveBeenCalledWith('notification:user123');
    });

    it('should leave notification room', () => {
      leaveNotificationRoom(mockSocket as Socket, 'user123');
      expect(mockSocket.leave).toHaveBeenCalledWith('notification:user123');
    });
  });

  describe('Socket Room Management', () => {
    let mockSocket: Partial<Socket>;

    beforeEach(() => {
      mockSocket = {
        id: 'socket123',
        data: { userId: 'user123' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(['socket123', 'user:user123', 'conversation:conv456']),
      };
    });

    it('should get all socket rooms', () => {
      const rooms = getSocketRooms(mockSocket as Socket);
      expect(rooms).toContain('socket123');
      expect(rooms).toContain('user:user123');
      expect(rooms).toContain('conversation:conv456');
    });

    it('should leave all rooms except socket id', () => {
      leaveAllRooms(mockSocket as Socket);
      expect(mockSocket.leave).toHaveBeenCalledWith('user:user123');
      expect(mockSocket.leave).toHaveBeenCalledWith('conversation:conv456');
      expect(mockSocket.leave).not.toHaveBeenCalledWith('socket123');
    });
  });

  describe('Socket Authentication', () => {
    let mockSocket: Partial<Socket>;

    beforeEach(() => {
      mockSocket = {
        id: 'socket123',
        data: {
          userId: 'user123',
          email: 'user@example.com',
          name: 'Test User',
        },
      };
    });

    it('should get user ID from socket', () => {
      const userId = getUserIdFromSocket(mockSocket as Socket);
      expect(userId).toBe('user123');
    });

    it('should check if socket is authenticated', () => {
      const isAuth = isSocketAuthenticated(mockSocket as Socket);
      expect(isAuth).toBe(true);
    });

    it('should return false for unauthenticated socket', () => {
      mockSocket.data = {};
      const isAuth = isSocketAuthenticated(mockSocket as Socket);
      expect(isAuth).toBe(false);
    });

    it('should get user data from socket', () => {
      const userData = getUserDataFromSocket(mockSocket as Socket);
      expect(userData.userId).toBe('user123');
      expect(userData.email).toBe('user@example.com');
      expect(userData.name).toBe('Test User');
    });
  });

  describe('Socket Events', () => {
    it('should get all event names', () => {
      const events = getAllEventNames();
      expect(events.length).toBeGreaterThan(0);
      expect(events).toContain('user:online');
      expect(events).toContain('message:created');
      expect(events).toContain('typing:started');
    });

    it('should identify user events', () => {
      expect(isUserEvent('user:online')).toBe(true);
      expect(isUserEvent('user:offline')).toBe(true);
      expect(isUserEvent('message:created')).toBe(false);
    });

    it('should identify message events', () => {
      expect(isMessageEvent('message:created')).toBe(true);
      expect(isMessageEvent('message:updated')).toBe(true);
      expect(isMessageEvent('user:online')).toBe(false);
    });

    it('should identify typing events', () => {
      expect(isTypingEvent('typing:started')).toBe(true);
      expect(isTypingEvent('typing:stopped')).toBe(true);
      expect(isTypingEvent('message:created')).toBe(false);
    });
  });

  describe('Room Isolation', () => {
    it('should not mix different room types', () => {
      const userRoom = getUserRoom('user123');
      const conversationRoom = getConversationRoom('conv456');
      const presenceRoom = getPresenceRoom('online');

      expect(userRoom).not.toBe(conversationRoom);
      expect(userRoom).not.toBe(presenceRoom);
      expect(conversationRoom).not.toBe(presenceRoom);
    });

    it('should handle multiple rooms for same entity', () => {
      const userRoom1 = getUserRoom('user123');
      const userRoom2 = getUserRoom('user456');

      expect(userRoom1).not.toBe(userRoom2);
    });
  });

  describe('Room Naming Edge Cases', () => {
    it('should handle special characters in IDs', () => {
      const room = getUserRoom('user-123-abc');
      expect(room).toBe('user:user-123-abc');
    });

    it('should handle numeric IDs', () => {
      const room = getConversationRoom('12345');
      expect(room).toBe('conversation:12345');
    });

    it('should handle UUID format IDs', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const room = getUserRoom(uuid);
      expect(room).toBe(`user:${uuid}`);
    });
  });

  describe('Event Categorization', () => {
    it('should have distinct event categories', () => {
      const userEvents = ['user:online', 'user:offline'];
      const messageEvents = ['message:created', 'message:updated'];

      userEvents.forEach((event) => {
        expect(isUserEvent(event)).toBe(true);
        expect(isMessageEvent(event)).toBe(false);
      });

      messageEvents.forEach((event) => {
        expect(isMessageEvent(event)).toBe(true);
        expect(isUserEvent(event)).toBe(false);
      });
    });
  });

  describe('Socket Data Integrity', () => {
    it('should preserve socket data during room operations', () => {
      const mockSocket: Partial<Socket> = {
        id: 'socket123',
        data: { userId: 'user123', email: 'user@example.com' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(),
      };

      joinUserRoom(mockSocket as Socket, 'user123');

      expect(mockSocket.data.userId).toBe('user123');
      expect(mockSocket.data.email).toBe('user@example.com');
    });
  });

  describe('Multiple Presence Statuses', () => {
    it('should handle transitions between presence statuses', () => {
      const mockSocket: Partial<Socket> = {
        id: 'socket123',
        data: { userId: 'user123' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(),
      };

      // Transition from online to away
      joinPresenceRoom(mockSocket as Socket, 'online');
      leavePresenceRoom(mockSocket as Socket, 'online');
      joinPresenceRoom(mockSocket as Socket, 'away');

      expect(mockSocket.join).toHaveBeenCalledWith('presence:online');
      expect(mockSocket.leave).toHaveBeenCalledWith('presence:online');
      expect(mockSocket.join).toHaveBeenCalledWith('presence:away');
    });
  });

  describe('Room Cleanup', () => {
    it('should clean up all rooms on disconnect', () => {
      const mockSocket: Partial<Socket> = {
        id: 'socket123',
        data: { userId: 'user123' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(['socket123', 'user:user123', 'conversation:conv456', 'presence:online']),
      };

      leaveAllRooms(mockSocket as Socket);

      expect(mockSocket.leave).toHaveBeenCalledTimes(3);
      expect(mockSocket.leave).not.toHaveBeenCalledWith('socket123');
    });
  });
});
