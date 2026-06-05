/**
 * Realtime Messaging Tests
 * Tests for typing indicators, message broadcasting, and event handlers
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Server as SocketIOServer } from 'socket.io';
import { TypingService } from './services/typing.service';
import {
  registerMessageHandlers,
  broadcastMessageCreated,
  broadcastMessageUpdated,
  broadcastMessageDeleted,
  broadcastReactionCreated,
  broadcastReactionRemoved,
  cleanupOnDisconnect,
  leaveConversation,
  joinConversation,
} from './handlers/message.handler';

describe('Realtime Messaging', () => {
  describe('Typing Service', () => {
    let typingService: TypingService;
    let mockIO: Partial<SocketIOServer>;

    beforeEach(() => {
      typingService = new TypingService({ timeoutMs: 1000, minIntervalMs: 100 });
      mockIO = {
        to: vi.fn().mockReturnThis(),
        emit: vi.fn(),
      };
    });

    afterEach(() => {
      typingService.clearAll();
    });

    it('should start typing indicator', () => {
      const result = typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(result).toBe(true);
      expect(typingService.isTyping('conv123', 'user456')).toBe(true);
    });

    it('should stop typing indicator', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      const result = typingService.stopTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(result).toBe(true);
      expect(typingService.isTyping('conv123', 'user456')).toBe(false);
    });

    it('should return false when stopping non-existent typing', () => {
      const result = typingService.stopTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(result).toBe(false);
    });

    it('should get typing users in conversation', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user2');
      typingService.startTyping(mockIO as SocketIOServer, 'conv456', 'user3');

      const typingUsers = typingService.getTypingUsers('conv123');
      expect(typingUsers).toContain('user1');
      expect(typingUsers).toContain('user2');
      expect(typingUsers).not.toContain('user3');
      expect(typingUsers.length).toBe(2);
    });

    it('should get typing statistics', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user2');

      const stats = typingService.getTypingStats('conv123');
      expect(stats.conversationId).toBe('conv123');
      expect(stats.count).toBe(2);
      expect(stats.typingUsers.length).toBe(2);
    });

    it('should enforce rate limiting', () => {
      const result1 = typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(result1).toBe(true);

      // Immediate second call should be rate limited
      const result2 = typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(result2).toBe(false);
    });

    it('should auto-timeout typing indicator', async () => {
      const fastTypingService = new TypingService({ timeoutMs: 50, minIntervalMs: 10 });

      fastTypingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      expect(fastTypingService.isTyping('conv123', 'user456')).toBe(true);

      // Wait for timeout
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(fastTypingService.isTyping('conv123', 'user456')).toBe(false);
      fastTypingService.clearAll();
    });

    it('should cleanup user typing on disconnect', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      typingService.startTyping(mockIO as SocketIOServer, 'conv456', 'user456');
      typingService.startTyping(mockIO as SocketIOServer, 'conv789', 'user789');

      typingService.cleanupUserTyping(mockIO as SocketIOServer, 'user456');

      expect(typingService.isTyping('conv123', 'user456')).toBe(false);
      expect(typingService.isTyping('conv456', 'user456')).toBe(false);
      expect(typingService.isTyping('conv789', 'user789')).toBe(true);
    });

    it('should cleanup conversation typing', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user2');
      typingService.startTyping(mockIO as SocketIOServer, 'conv456', 'user3');

      typingService.cleanupConversationTyping(mockIO as SocketIOServer, 'conv123');

      expect(typingService.isTyping('conv123', 'user1')).toBe(false);
      expect(typingService.isTyping('conv123', 'user2')).toBe(false);
      expect(typingService.isTyping('conv456', 'user3')).toBe(true);
    });

    it('should get all typing indicators', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv456', 'user2');

      const indicators = typingService.getAllTypingIndicators();
      expect(indicators.length).toBe(2);
      expect(indicators[0].conversationId).toBeDefined();
      expect(indicators[0].userId).toBeDefined();
    });

    it('should get typing count', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv456', 'user2');
      typingService.startTyping(mockIO as SocketIOServer, 'conv789', 'user3');

      expect(typingService.getTypingCount()).toBe(3);
    });

    it('should update configuration', () => {
      const config1 = typingService.getConfig();
      expect(config1.timeoutMs).toBe(1000);

      typingService.updateConfig({ timeoutMs: 2000 });
      const config2 = typingService.getConfig();
      expect(config2.timeoutMs).toBe(2000);
    });

    it('should handle multiple typing events for same user', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      const firstIndicator = typingService.getAllTypingIndicators()[0];

      // Start typing again (should replace existing)
      typingService.startTyping(mockIO as SocketIOServer, 'conv123', 'user456');
      const indicators = typingService.getAllTypingIndicators();

      expect(indicators.length).toBe(1);
    });

    it('should handle typing in multiple conversations', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv1', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv2', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv3', 'user1');

      expect(typingService.getTypingUsers('conv1')).toContain('user1');
      expect(typingService.getTypingUsers('conv2')).toContain('user1');
      expect(typingService.getTypingUsers('conv3')).toContain('user1');
    });
  });

  describe('Message Broadcasting', () => {
    let mockIO: Partial<SocketIOServer>;

    beforeEach(() => {
      mockIO = {
        to: vi.fn().mockReturnThis(),
        emit: vi.fn(),
      };
    });

    it('should broadcast message created', () => {
      broadcastMessageCreated(mockIO as SocketIOServer, 'conv123', {
        messageId: 'msg456',
        senderId: 'user789',
        content: 'Hello',
        timestamp: new Date(),
      });

      expect(mockIO.to).toHaveBeenCalledWith('conversation:conv123');
      expect(mockIO.emit).toHaveBeenCalled();
    });

    it('should broadcast message updated', () => {
      broadcastMessageUpdated(mockIO as SocketIOServer, 'conv123', {
        messageId: 'msg456',
        content: 'Updated',
        editedAt: new Date(),
      });

      expect(mockIO.to).toHaveBeenCalledWith('conversation:conv123');
      expect(mockIO.emit).toHaveBeenCalled();
    });

    it('should broadcast message deleted', () => {
      broadcastMessageDeleted(mockIO as SocketIOServer, 'conv123', {
        messageId: 'msg456',
        deletedAt: new Date(),
      });

      expect(mockIO.to).toHaveBeenCalledWith('conversation:conv123');
      expect(mockIO.emit).toHaveBeenCalled();
    });

    it('should broadcast reaction created', () => {
      broadcastReactionCreated(mockIO as SocketIOServer, 'conv123', {
        messageId: 'msg456',
        userId: 'user789',
        emoji: '👍',
        timestamp: new Date(),
      });

      expect(mockIO.to).toHaveBeenCalledWith('conversation:conv123');
      expect(mockIO.emit).toHaveBeenCalled();
    });

    it('should broadcast reaction removed', () => {
      broadcastReactionRemoved(mockIO as SocketIOServer, 'conv123', {
        messageId: 'msg456',
        userId: 'user789',
        emoji: '👍',
        timestamp: new Date(),
      });

      expect(mockIO.to).toHaveBeenCalledWith('conversation:conv123');
      expect(mockIO.emit).toHaveBeenCalled();
    });

    it('should handle broadcast errors gracefully', () => {
      const errorIO: Partial<SocketIOServer> = {
        to: vi.fn().mockImplementation(() => {
          throw new Error('Broadcast failed');
        }),
      };

      // Should not throw
      expect(() => {
        broadcastMessageCreated(errorIO as SocketIOServer, 'conv123', {
          messageId: 'msg456',
          senderId: 'user789',
          content: 'Hello',
          timestamp: new Date(),
        });
      }).not.toThrow();
    });
  });

  describe('Event Handler Utilities', () => {
    let mockSocket: any;
    let mockIO: Partial<SocketIOServer>;

    beforeEach(() => {
      mockSocket = {
        id: 'socket123',
        data: { userId: 'user456' },
        join: vi.fn(),
        leave: vi.fn(),
        rooms: new Set(['socket123']),
        on: vi.fn(),
        emit: vi.fn(),
      };

      mockIO = {
        to: vi.fn().mockReturnThis(),
        emit: vi.fn(),
      };
    });

    it('should join conversation', () => {
      joinConversation(mockSocket, 'conv123');

      expect(mockSocket.join).toHaveBeenCalledWith('conversation:conv123');
      expect(mockSocket.join).toHaveBeenCalledWith('typing:conv123');
    });

    it('should leave conversation', () => {
      leaveConversation(mockSocket, 'conv123');

      expect(mockSocket.leave).toHaveBeenCalledWith('conversation:conv123');
      expect(mockSocket.leave).toHaveBeenCalledWith('typing:conv123');
    });

    it('should cleanup on disconnect', () => {
      mockSocket.rooms = new Set(['socket123', 'user:user456', 'conversation:conv123']);

      cleanupOnDisconnect(mockSocket, mockIO as SocketIOServer);

      expect(mockSocket.leave).toHaveBeenCalled();
    });
  });

  describe('Room Isolation', () => {
    let typingService: TypingService;
    let mockIO: Partial<SocketIOServer>;

    beforeEach(() => {
      typingService = new TypingService();
      mockIO = {
        to: vi.fn().mockReturnThis(),
        emit: vi.fn(),
      };
    });

    afterEach(() => {
      typingService.clearAll();
    });

    it('should not mix typing indicators from different conversations', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv1', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv2', 'user1');

      const conv1Users = typingService.getTypingUsers('conv1');
      const conv2Users = typingService.getTypingUsers('conv2');

      expect(conv1Users).toContain('user1');
      expect(conv2Users).toContain('user1');
      expect(conv1Users).not.toEqual(conv2Users);
    });

    it('should isolate typing indicators by user', () => {
      typingService.startTyping(mockIO as SocketIOServer, 'conv1', 'user1');
      typingService.startTyping(mockIO as SocketIOServer, 'conv1', 'user2');

      const typingUsers = typingService.getTypingUsers('conv1');
      expect(typingUsers.length).toBe(2);
      expect(typingUsers).toContain('user1');
      expect(typingUsers).toContain('user2');
    });
  });

  describe('Edge Cases', () => {
    let typingService: TypingService;
    let mockIO: Partial<SocketIOServer>;

    beforeEach(() => {
      typingService = new TypingService();
      mockIO = {
        to: vi.fn().mockReturnThis(),
        emit: vi.fn(),
      };
    });

    afterEach(() => {
      typingService.clearAll();
    });

    it('should handle empty conversation ID', () => {
      const result = typingService.startTyping(mockIO as SocketIOServer, '', 'user456');
      expect(result).toBe(true);
    });

    it('should handle empty user ID', () => {
      const result = typingService.startTyping(mockIO as SocketIOServer, 'conv123', '');
      expect(result).toBe(true);
    });

    it('should handle special characters in IDs', () => {
      const result = typingService.startTyping(
        mockIO as SocketIOServer,
        'conv-123-abc',
        'user-456-def'
      );
      expect(result).toBe(true);
      expect(typingService.isTyping('conv-123-abc', 'user-456-def')).toBe(true);
    });

    it('should handle UUID format IDs', () => {
      const uuid1 = '550e8400-e29b-41d4-a716-446655440000';
      const uuid2 = '550e8400-e29b-41d4-a716-446655440001';

      const result = typingService.startTyping(mockIO as SocketIOServer, uuid1, uuid2);
      expect(result).toBe(true);
      expect(typingService.isTyping(uuid1, uuid2)).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should use default configuration', () => {
      const typingService = new TypingService();
      const config = typingService.getConfig();

      expect(config.timeoutMs).toBe(3000);
      expect(config.minIntervalMs).toBe(300);
    });

    it('should use custom configuration', () => {
      const typingService = new TypingService({
        timeoutMs: 5000,
        minIntervalMs: 500,
      });

      const config = typingService.getConfig();
      expect(config.timeoutMs).toBe(5000);
      expect(config.minIntervalMs).toBe(500);
    });

    it('should partially update configuration', () => {
      const typingService = new TypingService({
        timeoutMs: 1000,
        minIntervalMs: 100,
      });

      typingService.updateConfig({ timeoutMs: 2000 });
      const config = typingService.getConfig();

      expect(config.timeoutMs).toBe(2000);
      expect(config.minIntervalMs).toBe(100);
    });
  });
});
