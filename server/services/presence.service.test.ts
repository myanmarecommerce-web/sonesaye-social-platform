import { describe, it, expect, beforeEach, vi } from 'vitest';
import { presenceService } from './presence.service';
import * as presenceRepo from '../repositories/presence.repository';

// Mock the repository
vi.mock('../repositories/presence.repository', () => ({
  presenceRepository: {
    updatePresence: vi.fn(),
    getPresence: vi.fn(),
    getMultiplePresence: vi.fn(),
    getOnlineUsers: vi.fn(),
    setLastSeen: vi.fn(),
    createTypingIndicator: vi.fn(),
    removeTypingIndicator: vi.fn(),
    getTypingUsers: vi.fn(),
    clearExpiredTypingIndicators: vi.fn(),
    getPresenceStats: vi.fn(),
    disconnectUser: vi.fn(),
    getUserStatus: vi.fn(),
    getMultipleUserStatus: vi.fn(),
  },
}));

const mockUserId = '550e8400-e29b-41d4-a716-446655440000';
const mockConversationId = '660e8400-e29b-41d4-a716-446655440000';

const mockPresenceData = {
  userId: mockUserId,
  isOnline: true,
  lastSeenAt: new Date(),
  deviceType: 'web',
  socketId: 'socket-123',
};

describe('PresenceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('setOnline', () => {
    it('should set user online', async () => {
      vi.mocked(presenceRepo.presenceRepository.updatePresence).mockResolvedValueOnce(
        mockPresenceData
      );

      const result = await presenceService.setOnline(mockUserId);

      expect(result.userId).toBe(mockUserId);
      expect(result.status).toBe('online');
      expect(result.isOnline).toBe(true);
    });

    it('should reject invalid user ID', async () => {
      await expect(presenceService.setOnline('')).rejects.toThrow(
        'Invalid user ID'
      );
    });

    it('should set device type', async () => {
      vi.mocked(presenceRepo.presenceRepository.updatePresence).mockResolvedValueOnce(
        { ...mockPresenceData, deviceType: 'mobile' }
      );

      const result = await presenceService.setOnline(mockUserId, 'mobile');

      expect(result.deviceType).toBe('mobile');
    });
  });

  describe('setOffline', () => {
    it('should set user offline', async () => {
      vi.mocked(presenceRepo.presenceRepository.disconnectUser).mockResolvedValueOnce({
        ...mockPresenceData,
        isOnline: false,
      });

      const result = await presenceService.setOffline(mockUserId);

      expect(result.status).toBe('offline');
      expect(result.isOnline).toBe(false);
    });

    it('should reject invalid user ID', async () => {
      await expect(presenceService.setOffline('')).rejects.toThrow(
        'Invalid user ID'
      );
    });
  });

  describe('setAway', () => {
    it('should set user away', async () => {
      vi.mocked(presenceRepo.presenceRepository.updatePresence).mockResolvedValueOnce(
        mockPresenceData
      );

      const result = await presenceService.setAway(mockUserId);

      expect(result.status).toBe('away');
      expect(result.isOnline).toBe(true);
    });
  });

  describe('setBusy', () => {
    it('should set user busy', async () => {
      vi.mocked(presenceRepo.presenceRepository.updatePresence).mockResolvedValueOnce(
        mockPresenceData
      );

      const result = await presenceService.setBusy(mockUserId);

      expect(result.status).toBe('busy');
      expect(result.isOnline).toBe(true);
    });
  });

  describe('getPresence', () => {
    it('should get user presence', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce(
        mockPresenceData
      );

      const result = await presenceService.getPresence(mockUserId);

      expect(result).not.toBeNull();
      expect(result?.userId).toBe(mockUserId);
      expect(result?.status).toBe('online');
    });

    it('should return null for non-existent user', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce(
        null
      );

      const result = await presenceService.getPresence(mockUserId);

      expect(result).toBeNull();
    });

    it('should reject invalid user ID', async () => {
      await expect(presenceService.getPresence('')).rejects.toThrow(
        'Invalid user ID'
      );
    });
  });

  describe('getPresenceBatch', () => {
    it('should get presence for multiple users', async () => {
      const userIds = [mockUserId, '660e8400-e29b-41d4-a716-446655440001'];
      const mockData = [
        mockPresenceData,
        { ...mockPresenceData, userId: userIds[1], isOnline: false },
      ];

      vi.mocked(presenceRepo.presenceRepository.getMultiplePresence).mockResolvedValueOnce(
        mockData
      );

      const result = await presenceService.getPresenceBatch(userIds);

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('online');
      expect(result[1].status).toBe('offline');
    });

    it('should return empty array for empty input', async () => {
      const result = await presenceService.getPresenceBatch([]);

      expect(result).toEqual([]);
    });
  });

  describe('getOnlineUsers', () => {
    it('should get all online users', async () => {
      const mockOnlineUsers = [mockPresenceData, mockPresenceData];

      vi.mocked(presenceRepo.presenceRepository.getOnlineUsers).mockResolvedValueOnce(
        mockOnlineUsers
      );

      const result = await presenceService.getOnlineUsers();

      expect(result).toHaveLength(2);
      result.forEach((user) => {
        expect(user.status).toBe('online');
      });
    });
  });

  describe('updateLastSeen', () => {
    it('should update last seen timestamp', async () => {
      const now = new Date();
      vi.mocked(presenceRepo.presenceRepository.setLastSeen).mockResolvedValueOnce({
        ...mockPresenceData,
        lastSeenAt: now,
      });

      const result = await presenceService.updateLastSeen(mockUserId);

      expect(result?.lastSeenAt).toEqual(now);
    });

    it('should return null for non-existent user', async () => {
      vi.mocked(presenceRepo.presenceRepository.setLastSeen).mockResolvedValueOnce(
        null
      );

      const result = await presenceService.updateLastSeen(mockUserId);

      expect(result).toBeNull();
    });
  });

  describe('startTyping', () => {
    it('should start typing indicator', async () => {
      const expiresAt = new Date(Date.now() + 3000);
      vi.mocked(presenceRepo.presenceRepository.createTypingIndicator).mockResolvedValueOnce({
        userId: mockUserId,
        conversationId: mockConversationId,
        expiresAt,
      });

      const result = await presenceService.startTyping(
        mockConversationId,
        mockUserId
      );

      expect(result.userId).toBe(mockUserId);
      expect(result.conversationId).toBe(mockConversationId);
      expect(result.expiresAt).toEqual(expiresAt);
    });

    it('should reject invalid conversation ID', async () => {
      await expect(
        presenceService.startTyping('', mockUserId)
      ).rejects.toThrow('Invalid conversation ID');
    });

    it('should reject invalid user ID in startTyping', async () => {
      await expect(
        presenceService.startTyping(mockConversationId, '')
      ).rejects.toThrow('Invalid user ID');
    });
  });

  describe('stopTyping', () => {
    it('should stop typing indicator', async () => {
      vi.mocked(presenceRepo.presenceRepository.removeTypingIndicator).mockResolvedValueOnce(
        true
      );

      const result = await presenceService.stopTyping(
        mockConversationId,
        mockUserId
      );

      expect(result).toBe(true);
    });
  });

  describe('getTypingUsers', () => {
    it('should get typing users in conversation', async () => {
      const expiresAt = new Date(Date.now() + 3000);
      vi.mocked(presenceRepo.presenceRepository.getTypingUsers).mockResolvedValueOnce([
        {
          userId: mockUserId,
          conversationId: mockConversationId,
          expiresAt,
        },
      ]);

      const result = await presenceService.getTypingUsers(mockConversationId);

      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe(mockUserId);
    });

    it('should return empty array for no typing users', async () => {
      vi.mocked(presenceRepo.presenceRepository.getTypingUsers).mockResolvedValueOnce([]);

      const result = await presenceService.getTypingUsers(mockConversationId);

      expect(result).toEqual([]);
    });
  });

  describe('cleanupExpiredTypingIndicators', () => {
    it('should clean up expired typing indicators', async () => {
      vi.mocked(
        presenceRepo.presenceRepository.clearExpiredTypingIndicators
      ).mockResolvedValueOnce(5);

      const result = await presenceService.cleanupExpiredTypingIndicators();

      expect(result).toBe(5);
    });
  });

  describe('getPresenceStatistics', () => {
    it('should get presence statistics', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresenceStats).mockResolvedValueOnce({
        totalOnline: 50,
        totalOffline: 30,
        totalUsers: 80,
        averageLastSeen: new Date(),
      });

      const result = await presenceService.getPresenceStatistics();

      expect(result.totalOnline).toBe(50);
      expect(result.totalOffline).toBe(30);
      expect(result.totalUsers).toBe(80);
      expect(result.onlinePercentage).toBe(63); // 50/80 = 62.5, rounds to 63
    });
  });

  describe('bulkUpdatePresence', () => {
    it('should bulk update presence', async () => {
      const updates = [
        { userId: mockUserId, status: 'online' as const },
        { userId: '660e8400-e29b-41d4-a716-446655440001', status: 'away' as const },
      ];

      vi.mocked(presenceRepo.presenceRepository.updatePresence)
        .mockResolvedValueOnce(mockPresenceData)
        .mockResolvedValueOnce({
          ...mockPresenceData,
          userId: updates[1].userId,
        });

      const result = await presenceService.bulkUpdatePresence(updates);

      expect(result).toHaveLength(2);
      expect(result[0].status).toBe('online');
      expect(result[1].status).toBe('away');
    });

    it('should reject invalid status', async () => {
      const updates = [
        { userId: mockUserId, status: 'invalid' as any },
      ];

      await expect(presenceService.bulkUpdatePresence(updates)).rejects.toThrow(
        'Invalid status'
      );
    });
  });

  describe('isUserOnline', () => {
    it('should check if user is online', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce(
        mockPresenceData
      );

      const result = await presenceService.isUserOnline(mockUserId);

      expect(result).toBe(true);
    });

    it('should return false for offline user', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce({
        ...mockPresenceData,
        isOnline: false,
      });

      const result = await presenceService.isUserOnline(mockUserId);

      expect(result).toBe(false);
    });
  });

  describe('getTimeSinceLastSeen', () => {
    it('should get time since last seen', async () => {
      const pastDate = new Date(Date.now() - 60000); // 1 minute ago
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce({
        ...mockPresenceData,
        lastSeenAt: pastDate,
      });

      const result = await presenceService.getTimeSinceLastSeen(mockUserId);

      expect(result).toBeGreaterThanOrEqual(60000);
      expect(result).toBeLessThan(61000);
    });

    it('should return null for non-existent user', async () => {
      vi.mocked(presenceRepo.presenceRepository.getPresence).mockResolvedValueOnce(
        null
      );

      const result = await presenceService.getTimeSinceLastSeen(mockUserId);

      expect(result).toBeNull();
    });
  });
});
