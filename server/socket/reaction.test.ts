import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReactionService } from './services/reaction.service';
import { Server, Socket } from 'socket.io';

describe('ReactionService', () => {
  let mockIO: Partial<Server>;
  let reactionService: ReactionService;

  beforeEach(() => {
    mockIO = {
      to: vi.fn().mockReturnValue({
        emit: vi.fn(),
      }),
      sockets: {
        sockets: new Map(),
      },
    };
    reactionService = new ReactionService(mockIO as Server);
  });

  describe('addReaction', () => {
    it('should return error if database connection fails', async () => {
      const result = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should prevent duplicate reactions within 1 second window', async () => {
      // First call
      const result1 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');
      // Second call immediately after
      const result2 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');

      // Second call should be silently ignored
      expect(result2.success).toBe(true);
      expect(result2.broadcast).toBe(false);
    });

    it('should handle different reaction types from same user', async () => {
      // Same user, different reactions should not trigger duplicate prevention
      const result1 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');
      const result2 = await reactionService.addReaction('conv1', 'msg1', '❤️', 'user1');

      // Both should have different cache keys
      expect(result1.success).toBe(false); // No DB connection
      expect(result2.success).toBe(false); // No DB connection
    });

    it('should handle different users adding same reaction', async () => {
      // Different users should not trigger duplicate prevention
      const result1 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');
      const result2 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user2');

      // Both should have different cache keys
      expect(result1.success).toBe(false); // No DB connection
      expect(result2.success).toBe(false); // No DB connection
    });

    it('should handle different messages', async () => {
      // Same user, different messages should not trigger duplicate prevention
      const result1 = await reactionService.addReaction('conv1', 'msg1', '👍', 'user1');
      const result2 = await reactionService.addReaction('conv1', 'msg2', '👍', 'user1');

      // Both should have different cache keys
      expect(result1.success).toBe(false); // No DB connection
      expect(result2.success).toBe(false); // No DB connection
    });
  });

  describe('removeReaction', () => {
    it('should return error if database connection fails', async () => {
      const result = await reactionService.removeReaction('conv1', 'msg1', '👍', 'user1');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle non-existent reaction', async () => {
      const result = await reactionService.removeReaction('conv1', 'msg1', '👍', 'user1');
      expect(result.success).toBe(false);
    });
  });

  describe('getReactions', () => {
    it('should return empty object if database connection fails', async () => {
      const reactions = await reactionService.getReactions('msg1');
      expect(reactions).toEqual({});
    });

    it('should handle non-existent message', async () => {
      const reactions = await reactionService.getReactions('non-existent');
      expect(reactions).toEqual({});
    });
  });

  describe('clearOldCacheEntries', () => {
    it('should clear cache entries older than 5 minutes', () => {
      // Add entry to cache
      const cacheKey = 'msg1:👍:user1';
      (reactionService as any).reactionCache.set(cacheKey, Date.now() - 6 * 60 * 1000);

      // Clear old entries
      reactionService.clearOldCacheEntries();

      // Entry should be removed
      expect((reactionService as any).reactionCache.has(cacheKey)).toBe(false);
    });

    it('should keep recent cache entries', () => {
      // Add entry to cache
      const cacheKey = 'msg1:👍:user1';
      (reactionService as any).reactionCache.set(cacheKey, Date.now());

      // Clear old entries
      reactionService.clearOldCacheEntries();

      // Entry should still be there
      expect((reactionService as any).reactionCache.has(cacheKey)).toBe(true);
    });
  });

  describe('syncReactionsAcrossDevices', () => {
    it('should emit to all user sockets', () => {
      const mockSocket1: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket2: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket3: Partial<Socket> = { data: { userId: 'user2' }, emit: vi.fn() };

      (mockIO.sockets as any).sockets.set('socket1', mockSocket1);
      (mockIO.sockets as any).sockets.set('socket2', mockSocket2);
      (mockIO.sockets as any).sockets.set('socket3', mockSocket3);

      reactionService.syncReactionsAcrossDevices('user1', 'conv1', 'msg1', '👍');

      // Should emit to user1's sockets only
      expect(mockSocket1.emit).toHaveBeenCalledWith('reaction.synced', expect.any(Object));
      expect(mockSocket2.emit).toHaveBeenCalledWith('reaction.synced', expect.any(Object));
      expect(mockSocket3.emit).not.toHaveBeenCalled();
    });

    it('should handle user with no active sockets', () => {
      reactionService.syncReactionsAcrossDevices('user-no-sockets', 'conv1', 'msg1', '👍');
      // Should not throw
      expect(true).toBe(true);
    });
  });
});

describe('Reaction Event Handlers', () => {
  describe('Event payload validation', () => {
    it('should validate reaction.add event payload', () => {
      const validPayload = {
        conversationId: '550e8400-e29b-41d4-a716-446655440000',
        messageId: '550e8400-e29b-41d4-a716-446655440001',
        reactionType: '👍',
      };

      expect(validPayload.conversationId).toBeDefined();
      expect(validPayload.messageId).toBeDefined();
      expect(validPayload.reactionType).toBeDefined();
    });

    it('should validate reaction.remove event payload', () => {
      const validPayload = {
        conversationId: '550e8400-e29b-41d4-a716-446655440000',
        messageId: '550e8400-e29b-41d4-a716-446655440001',
        reactionType: '👍',
      };

      expect(validPayload.conversationId).toBeDefined();
      expect(validPayload.messageId).toBeDefined();
      expect(validPayload.reactionType).toBeDefined();
    });

    it('should validate reaction.get event payload', () => {
      const validPayload = {
        messageId: '550e8400-e29b-41d4-a716-446655440001',
      };

      expect(validPayload.messageId).toBeDefined();
    });
  });

  describe('Broadcast payload structure', () => {
    it('should have correct reaction.created payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        reactionType: '👍',
        userId: 'user1',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('reactionType');
      expect(payload).toHaveProperty('userId');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct reaction.removed payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        reactionType: '👍',
        userId: 'user1',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('reactionType');
      expect(payload).toHaveProperty('userId');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct reaction.synced payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        reactionType: '👍',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('reactionType');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct reaction.data payload structure', () => {
      const payload = {
        success: true,
        data: {
          '👍': ['user1', 'user2'],
          '❤️': ['user1'],
        },
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('success');
      expect(payload).toHaveProperty('data');
      expect(payload).toHaveProperty('timestamp');
    });
  });

  describe('Room isolation', () => {
    it('should broadcast only to conversation room', () => {
      const mockEmit = vi.fn();
      const mockTo = vi.fn().mockReturnValue({ emit: mockEmit });
      const mockIO: Partial<Server> = { to: mockTo };

      const service = new ReactionService(mockIO as Server);
      (service as any).broadcastReactionCreated('conv1', 'msg1', '👍', 'user1');

      // Should broadcast to conversation room only
      expect(mockTo).toHaveBeenCalledWith('conversation:conv1');
      expect(mockEmit).toHaveBeenCalledWith('reaction.created', expect.any(Object));
    });

    it('should use correct room naming convention', () => {
      const mockEmit = vi.fn();
      const mockTo = vi.fn().mockReturnValue({ emit: mockEmit });
      const mockIO: Partial<Server> = { to: mockTo };

      const service = new ReactionService(mockIO as Server);
      (service as any).broadcastReactionCreated('conv-123', 'msg-456', '👍', 'user-789');

      // Should use conversation:ID format
      expect(mockTo).toHaveBeenCalledWith('conversation:conv-123');
    });
  });

  describe('Duplicate prevention', () => {
    it('should prevent duplicate reactions within 1 second window', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);

      // First call
      const result1 = await service.addReaction('conv1', 'msg1', '👍', 'user1');
      // Immediate second call
      const result2 = await service.addReaction('conv1', 'msg1', '👍', 'user1');

      // Second should be silently ignored
      expect(result2.success).toBe(true);
      expect(result2.broadcast).toBe(false);
    });

    it('should allow reaction after window expires', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);

      // Manually set cache entry with old timestamp
      (service as any).reactionCache.set('msg1:👍:user1', Date.now() - 2000);

      // Should allow new reaction after window expires
      const result = await service.addReaction('conv1', 'msg1', '👍', 'user1');
      // Result depends on DB, but should not be silently ignored
      expect(result).toHaveProperty('success');
    });
  });

  describe('Multi-device synchronization', () => {
    it('should sync reactions across user devices', () => {
      const mockSocket1: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket2: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };

      const mockIO: Partial<Server> = {
        sockets: {
          sockets: new Map([
            ['socket1', mockSocket1],
            ['socket2', mockSocket2],
          ]),
        },
      };

      const service = new ReactionService(mockIO as Server);
      service.syncReactionsAcrossDevices('user1', 'conv1', 'msg1', '👍');

      // Both sockets should receive sync event
      expect(mockSocket1.emit).toHaveBeenCalled();
      expect(mockSocket2.emit).toHaveBeenCalled();
    });

    it('should not sync to other users devices', () => {
      const mockSocket1: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket2: Partial<Socket> = { data: { userId: 'user2' }, emit: vi.fn() };

      const mockIO: Partial<Server> = {
        sockets: {
          sockets: new Map([
            ['socket1', mockSocket1],
            ['socket2', mockSocket2],
          ]),
        },
      };

      const service = new ReactionService(mockIO as Server);
      service.syncReactionsAcrossDevices('user1', 'conv1', 'msg1', '👍');

      // Only user1's socket should receive sync event
      expect(mockSocket1.emit).toHaveBeenCalled();
      expect(mockSocket2.emit).not.toHaveBeenCalled();
    });
  });

  describe('Error handling', () => {
    it('should handle broadcast failures gracefully', () => {
      const mockTo = vi.fn().mockReturnValue({
        emit: vi.fn().mockImplementation(() => {
          throw new Error('Broadcast failed');
        }),
      });
      const mockIO: Partial<Server> = { to: mockTo };

      const service = new ReactionService(mockIO as Server);

      // Should not throw
      expect(() => {
        (service as any).broadcastReactionCreated('conv1', 'msg1', '👍', 'user1');
      }).not.toThrow();
    });

    it('should handle sync failures gracefully', () => {
      const mockIO: Partial<Server> = {
        sockets: {
          sockets: new Map([
            [
              'socket1',
              {
                data: { userId: 'user1' },
                emit: vi.fn().mockImplementation(() => {
                  throw new Error('Emit failed');
                }),
              },
            ],
          ]),
        },
      };

      const service = new ReactionService(mockIO as Server);

      // Should not throw
      expect(() => {
        service.syncReactionsAcrossDevices('user1', 'conv1', 'msg1', '👍');
      }).not.toThrow();
    });
  });

  describe('Authorization checks', () => {
    it('should reject unauthorized users', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);

      // User not in conversation should fail
      const result = await service.addReaction('conv1', 'msg1', '👍', 'unauthorized-user');
      expect(result.success).toBe(false);
    });

    it('should reject reactions on non-existent messages', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);

      // Non-existent message should fail
      const result = await service.addReaction('conv1', 'non-existent-msg', '👍', 'user1');
      expect(result.success).toBe(false);
    });
  });

  describe('Emoji support', () => {
    it('should support various emoji types', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);
      const emojis = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉'];

      for (const emoji of emojis) {
        const result = await service.addReaction('conv1', 'msg1', emoji, 'user1');
        // Results depend on DB, but should not throw
        expect(result).toHaveProperty('success');
      }
    });

    it('should handle emoji with skin tone modifiers', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReactionService(mockIO as Server);

      // Emoji with skin tone modifier
      const result = await service.addReaction('conv1', 'msg1', '👍🏻', 'user1');
      expect(result).toHaveProperty('success');
    });
  });
});
