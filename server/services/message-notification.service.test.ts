/**
 * Message Notification Service Tests
 * Unit tests for notification methods focusing on result structure and error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MessageNotificationService } from './message-notification.service';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockUsers = {
  sender: {
    id: 'user-sender-001',
    displayName: 'Alice',
    profilePicture: 'https://example.com/alice.jpg',
  },
  recipient: {
    id: 'user-recipient-001',
    displayName: 'Bob',
    profilePicture: 'https://example.com/bob.jpg',
  },
  reactor: {
    id: 'user-reactor-001',
    displayName: 'Charlie',
    profilePicture: 'https://example.com/charlie.jpg',
  },
  member1: {
    id: 'user-member-001',
    displayName: 'David',
    profilePicture: 'https://example.com/david.jpg',
  },
  member2: {
    id: 'user-member-002',
    displayName: 'Eve',
    profilePicture: 'https://example.com/eve.jpg',
  },
};

// ============================================================================
// TEST SETUP
// ============================================================================

describe('MessageNotificationService', () => {
  let service: MessageNotificationService;
  let mockUserFetcher: any;

  beforeEach(() => {
    service = new MessageNotificationService();

    // Mock user fetcher
    mockUserFetcher = vi.fn(async (userId: string) => {
      const userMap: Record<string, any> = {
        [mockUsers.sender.id]: mockUsers.sender,
        [mockUsers.recipient.id]: mockUsers.recipient,
        [mockUsers.reactor.id]: mockUsers.reactor,
        [mockUsers.member1.id]: mockUsers.member1,
        [mockUsers.member2.id]: mockUsers.member2,
      };
      return userMap[userId] || null;
    });

    service.setUserFetcher(mockUserFetcher);
  });

  // ============================================================================
  // RESULT STRUCTURE VALIDATION
  // ============================================================================

  describe('Result Structure', () => {
    it('should return object with required properties', async () => {
      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
      expect(typeof result.success).toBe('boolean');
      expect(typeof result.notificationsCreated).toBe('number');
      expect(Array.isArray(result.notificationIds)).toBe(true);
    });

    it('should include errors property on failure', async () => {
      const result = await service.notifyDirectMessage(
        'nonexistent-msg',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result.success).toBe(false);
      if (result.errors) {
        expect(Array.isArray(result.errors)).toBe(true);
      }
    });

    it('should have notificationsCreated as number', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      expect(typeof result.notificationsCreated).toBe('number');
      expect(result.notificationsCreated).toBeGreaterThanOrEqual(0);
    });

    it('should have notificationIds as array', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      expect(Array.isArray(result.notificationIds)).toBe(true);
    });
  });

  // ============================================================================
  // EMPTY INPUT HANDLING
  // ============================================================================

  describe('Empty Input Handling', () => {
    it('should handle empty mention list', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
      expect(result.notificationIds.length).toBe(0);
    });

    it('should handle null mention list', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        null as any,
        'biz-001',
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
    });

    it('should handle undefined mention list', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        undefined as any,
        'biz-001',
      );

      expect(result.success).toBe(true);
      expect(result.notificationsCreated).toBe(0);
    });
  });

  // ============================================================================
  // ERROR HANDLING
  // ============================================================================

  describe('Error Handling', () => {
    it('should return error when message not found', async () => {
      const result = await service.notifyDirectMessage(
        'nonexistent-msg',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
      expect(result.errors).toBeDefined();
      expect(result.errors?.length).toBeGreaterThan(0);
    });

    it('should return error when conversation not found', async () => {
      const result = await service.notifyDirectMessage(
        'msg-001',
        'nonexistent-conv',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
      expect(result.errors).toBeDefined();
    });

    it('should return error when sender not found', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        'nonexistent-user',
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.notificationsCreated).toBe(0);
      expect(result.errors).toBeDefined();
    });

    it('should handle database connection errors', async () => {
      mockUserFetcher.mockRejectedValueOnce(new Error('Database connection failed'));

      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain('Database');
    });

    it('should return error for invalid reactor', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyReaction(
        'msg-001',
        'conv-001',
        'nonexistent-user',
        '👍',
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should return error for invalid reader', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyReadReceipt(
        'msg-001',
        'conv-001',
        'nonexistent-user',
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should return error for invalid inviter', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyGroupInvitation(
        'conv-001',
        mockUsers.recipient.id,
        'nonexistent-user',
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should return error for invalid added user', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyUserAdded(
        'conv-001',
        'nonexistent-user',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should return error for invalid removed user', async () => {
      mockUserFetcher.mockResolvedValueOnce(null);

      const result = await service.notifyUserRemoved(
        'conv-001',
        'nonexistent-user',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });

  // ============================================================================
  // NOTIFICATION TYPE COVERAGE
  // ============================================================================

  describe('Notification Types', () => {
    it('should support notifyDirectMessage', async () => {
      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyGroupMessage', async () => {
      const result = await service.notifyGroupMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyMention', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [mockUsers.member1.id],
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyReaction', async () => {
      const result = await service.notifyReaction(
        'msg-001',
        'conv-001',
        mockUsers.reactor.id,
        '👍',
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyReply', async () => {
      const result = await service.notifyReply(
        'msg-reply-001',
        'msg-001',
        'conv-001',
        mockUsers.reactor.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyReadReceipt', async () => {
      const result = await service.notifyReadReceipt(
        'msg-001',
        'conv-001',
        mockUsers.recipient.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyGroupInvitation', async () => {
      const result = await service.notifyGroupInvitation(
        'conv-001',
        mockUsers.recipient.id,
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyUserAdded', async () => {
      const result = await service.notifyUserAdded(
        'conv-001',
        mockUsers.recipient.id,
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should support notifyUserRemoved', async () => {
      const result = await service.notifyUserRemoved(
        'conv-001',
        mockUsers.member1.id,
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });
  });

  // ============================================================================
  // USER FETCHER CONFIGURATION
  // ============================================================================

  describe('User Fetcher Configuration', () => {
    it('should allow setting custom user fetcher', async () => {
      const customFetcher = vi.fn(async () => mockUsers.sender);
      service.setUserFetcher(customFetcher);

      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });

    it('should use default user fetcher if not set', async () => {
      const newService = new MessageNotificationService();

      const result = await newService.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });
  });

  // ============================================================================
  // EDGE CASES
  // ============================================================================

  describe('Edge Cases', () => {
    it('should handle empty string IDs', async () => {
      const result = await service.notifyDirectMessage(
        '',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
    });

    it('should handle multiple emoji reactions', async () => {
      const emojis = ['👍', '❤️', '😂', '😮', '😢', '🔥', '⭐'];

      for (const emoji of emojis) {
        const result = await service.notifyReaction(
          'msg-001',
          'conv-001',
          mockUsers.reactor.id,
          emoji,
          'biz-001',
        );

        expect(result).toHaveProperty('success');
        expect(result).toHaveProperty('notificationsCreated');
      }
    });

    it('should handle large mention lists', async () => {
      const largeList = Array.from({ length: 100 }, (_, i) => `user-${i}`);

      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        largeList,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('notificationsCreated');
      expect(result).toHaveProperty('notificationIds');
    });

    it('should handle special characters in user IDs', async () => {
      const result = await service.notifyDirectMessage(
        'msg-001-@#$%',
        'conv-001-@#$%',
        'user-@#$%',
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });
  });

  // ============================================================================
  // CONSISTENCY CHECKS
  // ============================================================================

  describe('Consistency Checks', () => {
    it('should have consistent success/notificationsCreated relationship', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      if (result.success) {
        expect(result.notificationsCreated).toBeGreaterThanOrEqual(0);
      } else {
        expect(result.notificationsCreated).toBe(0);
      }
    });

    it('should have consistent notificationIds length', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      expect(result.notificationIds.length).toBe(result.notificationsCreated);
    });

    it('should return empty errors on success', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [],
        'biz-001',
      );

      if (result.success) {
        expect(!result.errors || result.errors.length === 0).toBe(true);
      }
    });

    it('should return errors on failure', async () => {
      const result = await service.notifyDirectMessage(
        'nonexistent-msg',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      if (!result.success) {
        expect(result.errors).toBeDefined();
        expect(result.errors?.length).toBeGreaterThan(0);
      }
    });
  });

  // ============================================================================
  // PARAMETER VALIDATION
  // ============================================================================

  describe('Parameter Validation', () => {
    it('should accept valid business IDs', async () => {
      const result = await service.notifyMention(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        [mockUsers.member1.id],
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });

    it('should accept valid user IDs', async () => {
      const result = await service.notifyDirectMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });

    it('should accept valid conversation IDs', async () => {
      const result = await service.notifyGroupMessage(
        'msg-001',
        'conv-001',
        mockUsers.sender.id,
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });

    it('should accept valid message IDs', async () => {
      const result = await service.notifyReaction(
        'msg-001',
        'conv-001',
        mockUsers.reactor.id,
        '👍',
        'biz-001',
      );

      expect(result).toHaveProperty('success');
    });
  });

  // ============================================================================
  // METHOD AVAILABILITY
  // ============================================================================

  describe('Method Availability', () => {
    it('should have all 9 notification methods', () => {
      expect(typeof service.notifyDirectMessage).toBe('function');
      expect(typeof service.notifyGroupMessage).toBe('function');
      expect(typeof service.notifyMention).toBe('function');
      expect(typeof service.notifyReaction).toBe('function');
      expect(typeof service.notifyReply).toBe('function');
      expect(typeof service.notifyReadReceipt).toBe('function');
      expect(typeof service.notifyGroupInvitation).toBe('function');
      expect(typeof service.notifyUserAdded).toBe('function');
      expect(typeof service.notifyUserRemoved).toBe('function');
    });

    it('should have setUserFetcher method', () => {
      expect(typeof service.setUserFetcher).toBe('function');
    });
  });
});
