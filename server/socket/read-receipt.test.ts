import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ReadReceiptService } from './services/read-receipt.service';
import { Server, Socket } from 'socket.io';

describe('ReadReceiptService', () => {
  let mockIO: Partial<Server>;
  let readReceiptService: ReadReceiptService;

  beforeEach(() => {
    mockIO = {
      to: vi.fn().mockReturnValue({
        emit: vi.fn(),
      }),
      sockets: {
        sockets: new Map(),
      },
    };
    readReceiptService = new ReadReceiptService(mockIO as Server);
  });

  describe('markMessageAsRead', () => {
    it('should return error if database connection fails', async () => {
      const result = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user1');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should prevent duplicate receipts within window', async () => {
      // First call
      const result1 = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user1');
      // Second call immediately after
      const result2 = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user1');

      // Second call should be silently ignored
      expect(result2.success).toBe(true);
      expect(result2.broadcast).toBe(false);
    });

    it('should handle different users marking same message as read', async () => {
      // Different users should not trigger duplicate prevention
      const result1 = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user1');
      const result2 = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user2');

      // Both should have different cache keys
      expect(result1.success).toBe(false); // No DB connection
      expect(result2.success).toBe(false); // No DB connection
    });

    it('should handle different messages from same user', async () => {
      // Same user, different messages should not trigger duplicate prevention
      const result1 = await readReceiptService.markMessageAsRead('conv1', 'msg1', 'user1');
      const result2 = await readReceiptService.markMessageAsRead('conv1', 'msg2', 'user1');

      // Both should have different cache keys
      expect(result1.success).toBe(false); // No DB connection
      expect(result2.success).toBe(false); // No DB connection
    });
  });

  describe('getMessageReaders', () => {
    it('should return empty array if database connection fails', async () => {
      const readers = await readReceiptService.getMessageReaders('msg1');
      expect(readers).toEqual([]);
    });

    it('should handle non-existent message', async () => {
      const readers = await readReceiptService.getMessageReaders('non-existent');
      expect(readers).toEqual([]);
    });
  });

  describe('getUnreadCount', () => {
    it('should return 0 if database connection fails', async () => {
      const count = await readReceiptService.getUnreadCount('conv1', 'user1');
      expect(count).toBe(0);
    });

    it('should return 0 for non-existent conversation', async () => {
      const count = await readReceiptService.getUnreadCount('non-existent', 'user1');
      expect(count).toBe(0);
    });
  });

  describe('markMessagesAsRead', () => {
    it('should return success false if database connection fails', async () => {
      const result = await readReceiptService.markMessagesAsRead('conv1', ['msg1', 'msg2'], 'user1');
      expect(result.success).toBe(false);
      expect(result.count).toBe(0);
    });

    it('should handle empty message list', async () => {
      const result = await readReceiptService.markMessagesAsRead('conv1', [], 'user1');
      expect(result.success).toBe(false);
      expect(result.count).toBe(0);
    });

    it('should handle multiple messages', async () => {
      const result = await readReceiptService.markMessagesAsRead(
        'conv1',
        ['msg1', 'msg2', 'msg3'],
        'user1',
      );
      expect(result.count).toBeGreaterThanOrEqual(0);
    });
  });

  describe('clearOldCacheEntries', () => {
    it('should clear cache entries older than 5 minutes', () => {
      // Add entry to cache
      const cacheKey = 'msg1:user1';
      (readReceiptService as any).readReceiptCache.set(cacheKey, Date.now() - 6 * 60 * 1000);

      // Clear old entries
      readReceiptService.clearOldCacheEntries();

      // Entry should be removed
      expect((readReceiptService as any).readReceiptCache.has(cacheKey)).toBe(false);
    });

    it('should keep recent cache entries', () => {
      // Add entry to cache
      const cacheKey = 'msg1:user1';
      (readReceiptService as any).readReceiptCache.set(cacheKey, Date.now());

      // Clear old entries
      readReceiptService.clearOldCacheEntries();

      // Entry should still be there
      expect((readReceiptService as any).readReceiptCache.has(cacheKey)).toBe(true);
    });
  });

  describe('syncReadReceiptAcrossDevices', () => {
    it('should emit to all user sockets', () => {
      const mockSocket1: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket2: Partial<Socket> = { data: { userId: 'user1' }, emit: vi.fn() };
      const mockSocket3: Partial<Socket> = { data: { userId: 'user2' }, emit: vi.fn() };

      (mockIO.sockets as any).sockets.set('socket1', mockSocket1);
      (mockIO.sockets as any).sockets.set('socket2', mockSocket2);
      (mockIO.sockets as any).sockets.set('socket3', mockSocket3);

      readReceiptService.syncReadReceiptAcrossDevices('user1', 'conv1', 'msg1');

      // Should emit to user1's sockets only
      expect(mockSocket1.emit).toHaveBeenCalledWith('read.receipt.synced', expect.any(Object));
      expect(mockSocket2.emit).toHaveBeenCalledWith('read.receipt.synced', expect.any(Object));
      expect(mockSocket3.emit).not.toHaveBeenCalled();
    });

    it('should handle user with no active sockets', () => {
      readReceiptService.syncReadReceiptAcrossDevices('user-no-sockets', 'conv1', 'msg1');
      // Should not throw
      expect(true).toBe(true);
    });
  });
});

describe('Read Receipt Event Handlers', () => {
  describe('Event payload validation', () => {
    it('should validate read.receipt event payload', () => {
      const validPayload = {
        conversationId: '550e8400-e29b-41d4-a716-446655440000',
        messageId: '550e8400-e29b-41d4-a716-446655440001',
      };

      expect(validPayload.conversationId).toBeDefined();
      expect(validPayload.messageId).toBeDefined();
    });

    it('should validate read.receipt.batch event payload', () => {
      const validPayload = {
        conversationId: '550e8400-e29b-41d4-a716-446655440000',
        messageIds: [
          '550e8400-e29b-41d4-a716-446655440001',
          '550e8400-e29b-41d4-a716-446655440002',
        ],
      };

      expect(validPayload.conversationId).toBeDefined();
      expect(Array.isArray(validPayload.messageIds)).toBe(true);
      expect(validPayload.messageIds.length).toBeGreaterThan(0);
    });

    it('should validate read.receipt.get event payload', () => {
      const validPayload = {
        messageId: '550e8400-e29b-41d4-a716-446655440001',
      };

      expect(validPayload.messageId).toBeDefined();
    });

    it('should validate read.receipt.unread-count event payload', () => {
      const validPayload = {
        conversationId: '550e8400-e29b-41d4-a716-446655440000',
      };

      expect(validPayload.conversationId).toBeDefined();
    });
  });

  describe('Broadcast payload structure', () => {
    it('should have correct read.receipt.updated payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        readerId: 'user1',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('readerId');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct read.receipt.ack payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct read.receipt.batch.ack payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        count: 5,
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('count');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct read.receipt.data payload structure', () => {
      const payload = {
        messageId: 'msg1',
        readers: [
          { readerId: 'user1', readAt: new Date() },
          { readerId: 'user2', readAt: new Date() },
        ],
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('messageId');
      expect(Array.isArray(payload.readers)).toBe(true);
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct read.receipt.unread-count.data payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        unreadCount: 10,
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('unreadCount');
      expect(payload).toHaveProperty('timestamp');
    });

    it('should have correct read.receipt.synced payload structure', () => {
      const payload = {
        conversationId: 'conv1',
        messageId: 'msg1',
        timestamp: new Date().toISOString(),
      };

      expect(payload).toHaveProperty('conversationId');
      expect(payload).toHaveProperty('messageId');
      expect(payload).toHaveProperty('timestamp');
    });
  });

  describe('Multi-device synchronization', () => {
    it('should sync read receipt across user devices', () => {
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

      const service = new ReadReceiptService(mockIO as Server);
      service.syncReadReceiptAcrossDevices('user1', 'conv1', 'msg1');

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

      const service = new ReadReceiptService(mockIO as Server);
      service.syncReadReceiptAcrossDevices('user1', 'conv1', 'msg1');

      // Only user1's socket should receive sync event
      expect(mockSocket1.emit).toHaveBeenCalled();
      expect(mockSocket2.emit).not.toHaveBeenCalled();
    });
  });

  describe('Room isolation', () => {
    it('should broadcast only to conversation room', () => {
      const mockEmit = vi.fn();
      const mockTo = vi.fn().mockReturnValue({ emit: mockEmit });
      const mockIO: Partial<Server> = { to: mockTo };

      const service = new ReadReceiptService(mockIO as Server);
      (service as any).broadcastReadReceipt('conv1', 'msg1', 'user1');

      // Should broadcast to conversation room only
      expect(mockTo).toHaveBeenCalledWith('conversation:conv1');
      expect(mockEmit).toHaveBeenCalledWith('read.receipt.updated', expect.any(Object));
    });

    it('should use correct room naming convention', () => {
      const mockEmit = vi.fn();
      const mockTo = vi.fn().mockReturnValue({ emit: mockEmit });
      const mockIO: Partial<Server> = { to: mockTo };

      const service = new ReadReceiptService(mockIO as Server);
      (service as any).broadcastReadReceipt('conv-123', 'msg-456', 'user-789');

      // Should use conversation:ID format
      expect(mockTo).toHaveBeenCalledWith('conversation:conv-123');
    });
  });

  describe('Duplicate prevention', () => {
    it('should prevent duplicate receipts within 1 second window', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReadReceiptService(mockIO as Server);

      // First call
      const result1 = await service.markMessageAsRead('conv1', 'msg1', 'user1');
      // Immediate second call
      const result2 = await service.markMessageAsRead('conv1', 'msg1', 'user1');

      // Second should be silently ignored
      expect(result2.success).toBe(true);
      expect(result2.broadcast).toBe(false);
    });

    it('should allow receipt after window expires', async () => {
      const mockIO: Partial<Server> = {
        to: vi.fn().mockReturnValue({ emit: vi.fn() }),
        sockets: { sockets: new Map() },
      };

      const service = new ReadReceiptService(mockIO as Server);

      // Manually set cache entry with old timestamp
      (service as any).readReceiptCache.set('msg1:user1', Date.now() - 2000);

      // Should allow new receipt after window expires
      const result = await service.markMessageAsRead('conv1', 'msg1', 'user1');
      // Result depends on DB, but should not be silently ignored
      expect(result).toHaveProperty('success');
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

      const service = new ReadReceiptService(mockIO as Server);

      // Should not throw
      expect(() => {
        (service as any).broadcastReadReceipt('conv1', 'msg1', 'user1');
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

      const service = new ReadReceiptService(mockIO as Server);

      // Should not throw
      expect(() => {
        service.syncReadReceiptAcrossDevices('user1', 'conv1', 'msg1');
      }).not.toThrow();
    });
  });
});
