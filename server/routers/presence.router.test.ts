import { describe, it, expect, beforeEach, vi } from 'vitest';
import { presenceRouter } from './presence.router';
import * as presenceService from '../services/presence.service';

// Mock the service
vi.mock('../services/presence.service', () => ({
  presenceService: {
    getPresence: vi.fn(),
    getPresenceBatch: vi.fn(),
    getOnlineUsers: vi.fn(),
    getTypingUsers: vi.fn(),
    getPresenceStatistics: vi.fn(),
    getTimeSinceLastSeen: vi.fn(),
    setOnline: vi.fn(),
    setOffline: vi.fn(),
    setAway: vi.fn(),
    setBusy: vi.fn(),
    startTyping: vi.fn(),
    stopTyping: vi.fn(),
    updateLastSeen: vi.fn(),
    cleanupExpiredTypingIndicators: vi.fn(),
  },
}));

const mockUserId = '550e8400-e29b-41d4-a716-446655440000';
const mockConversationId = '660e8400-e29b-41d4-a716-446655440000';
const mockUserId2 = '770e8400-e29b-41d4-a716-446655440000';

const mockPresenceInfo = {
  userId: mockUserId,
  status: 'online' as const,
  lastSeenAt: new Date(),
  isOnline: true,
  deviceType: 'web',
};

const mockTypingInfo = {
  userId: mockUserId,
  conversationId: mockConversationId,
  startedAt: new Date(),
  expiresAt: new Date(Date.now() + 3000),
};

describe('Presence Router', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Queries', () => {
    describe('getPresence', () => {
      it('should get user presence', async () => {
        vi.mocked(presenceService.presenceService.getPresence).mockResolvedValueOnce(
          mockPresenceInfo
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getPresence({ userId: mockUserId });

        expect(result).toEqual(mockPresenceInfo);
      });

      it('should reject invalid user ID', async () => {
        const caller = presenceRouter.createCaller({} as any);

        await expect(
          caller.getPresence({ userId: 'invalid-id' })
        ).rejects.toThrow();
      });

      it('should return null for non-existent user', async () => {
        vi.mocked(presenceService.presenceService.getPresence).mockResolvedValueOnce(
          null
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getPresence({ userId: mockUserId });

        expect(result).toBeNull();
      });
    });

    describe('getPresenceBatch', () => {
      it('should get presence for multiple users', async () => {
        const userIds = [mockUserId, mockUserId2];
        const mockPresences = [
          mockPresenceInfo,
          { ...mockPresenceInfo, userId: mockUserId2, status: 'away' as const },
        ];

        vi.mocked(presenceService.presenceService.getPresenceBatch).mockResolvedValueOnce(
          mockPresences
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getPresenceBatch({ userIds });

        expect(result).toHaveLength(2);
        expect(result[0].userId).toBe(mockUserId);
        expect(result[1].userId).toBe(mockUserId2);
      });

      it('should reject empty user IDs', async () => {
        const caller = presenceRouter.createCaller({} as any);

        await expect(
          caller.getPresenceBatch({ userIds: [] })
        ).rejects.toThrow();
      });

      it('should reject more than 100 user IDs', async () => {
        const caller = presenceRouter.createCaller({} as any);
        const userIds = Array(101).fill(mockUserId);

        await expect(
          caller.getPresenceBatch({ userIds })
        ).rejects.toThrow();
      });
    });

    describe('getOnlineUsers', () => {
      it('should get all online users', async () => {
        const mockOnlineUsers = [mockPresenceInfo, mockPresenceInfo];

        vi.mocked(presenceService.presenceService.getOnlineUsers).mockResolvedValueOnce(
          mockOnlineUsers
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getOnlineUsers();

        expect(result).toHaveLength(2);
        result.forEach((user) => {
          expect(user.status).toBe('online');
        });
      });

      it('should return empty array if no users online', async () => {
        vi.mocked(presenceService.presenceService.getOnlineUsers).mockResolvedValueOnce(
          []
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getOnlineUsers();

        expect(result).toEqual([]);
      });
    });

    describe('getTypingUsers', () => {
      it('should get typing users in conversation', async () => {
        const mockTypingUsers = [mockTypingInfo];

        vi.mocked(presenceService.presenceService.getTypingUsers).mockResolvedValueOnce(
          mockTypingUsers
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getTypingUsers({
          conversationId: mockConversationId,
        });

        expect(result).toHaveLength(1);
        expect(result[0].userId).toBe(mockUserId);
      });

      it('should reject invalid conversation ID', async () => {
        const caller = presenceRouter.createCaller({} as any);

        await expect(
          caller.getTypingUsers({ conversationId: 'invalid-id' })
        ).rejects.toThrow();
      });
    });

    describe('getPresenceStatistics', () => {
      it('should get presence statistics', async () => {
        const mockStats = {
          totalOnline: 50,
          totalOffline: 30,
          totalUsers: 80,
          onlinePercentage: 63,
        };

        vi.mocked(presenceService.presenceService.getPresenceStatistics).mockResolvedValueOnce(
          mockStats
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getPresenceStatistics();

        expect(result).toEqual(mockStats);
      });
    });

    describe('getTimeSinceLastSeen', () => {
      it('should get time since last seen', async () => {
        vi.mocked(presenceService.presenceService.getTimeSinceLastSeen).mockResolvedValueOnce(
          60000
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getTimeSinceLastSeen({ userId: mockUserId });

        expect(result).toBe(60000);
      });

      it('should return null for non-existent user', async () => {
        vi.mocked(presenceService.presenceService.getTimeSinceLastSeen).mockResolvedValueOnce(
          null
        );

        const caller = presenceRouter.createCaller({} as any);
        const result = await caller.getTimeSinceLastSeen({ userId: mockUserId });

        expect(result).toBeNull();
      });
    });
  });

  describe('Mutations', () => {
    const mockCtx = {
      user: { id: mockUserId, role: 'user' },
      req: {} as any,
      res: {} as any,
    };

    describe('setOnline', () => {
      it('should set user online', async () => {
        vi.mocked(presenceService.presenceService.setOnline).mockResolvedValueOnce(
          mockPresenceInfo
        );

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.setOnline({ deviceType: 'mobile' });

        expect(result.status).toBe('online');
        expect(result.isOnline).toBe(true);
      });

      it('should require authentication', async () => {
        const caller = presenceRouter.createCaller({} as any);

        await expect(caller.setOnline({ deviceType: 'web' })).rejects.toThrow();
      });
    });

    describe('setOffline', () => {
      it('should set user offline', async () => {
        vi.mocked(presenceService.presenceService.setOffline).mockResolvedValueOnce({
          ...mockPresenceInfo,
          isOnline: false,
          status: 'offline' as const,
        });

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.setOffline();

        expect(result.status).toBe('offline');
        expect(result.isOnline).toBe(false);
      });
    });

    describe('setAway', () => {
      it('should set user away', async () => {
        vi.mocked(presenceService.presenceService.setAway).mockResolvedValueOnce({
          ...mockPresenceInfo,
          status: 'away' as const,
        });

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.setAway();

        expect(result.status).toBe('away');
      });
    });

    describe('setBusy', () => {
      it('should set user busy', async () => {
        vi.mocked(presenceService.presenceService.setBusy).mockResolvedValueOnce({
          ...mockPresenceInfo,
          status: 'busy' as const,
        });

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.setBusy();

        expect(result.status).toBe('busy');
      });
    });

    describe('startTyping', () => {
      it('should start typing indicator', async () => {
        vi.mocked(presenceService.presenceService.startTyping).mockResolvedValueOnce(
          mockTypingInfo
        );

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.startTyping({
          conversationId: mockConversationId,
        });

        expect(result.userId).toBe(mockUserId);
        expect(result.conversationId).toBe(mockConversationId);
      });

      it('should reject invalid conversation ID', async () => {
        const caller = presenceRouter.createCaller(mockCtx as any);

        await expect(
          caller.startTyping({ conversationId: 'invalid-id' })
        ).rejects.toThrow();
      });
    });

    describe('stopTyping', () => {
      it('should stop typing indicator', async () => {
        vi.mocked(presenceService.presenceService.stopTyping).mockResolvedValueOnce(
          true
        );

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.stopTyping({
          conversationId: mockConversationId,
        });

        expect(result.success).toBe(true);
      });
    });

    describe('updateLastSeen', () => {
      it('should update last seen', async () => {
        vi.mocked(presenceService.presenceService.updateLastSeen).mockResolvedValueOnce(
          mockPresenceInfo
        );

        const caller = presenceRouter.createCaller(mockCtx as any);
        const result = await caller.updateLastSeen();

        expect(result.userId).toBe(mockUserId);
      });
    });

    describe('cleanupExpiredTypingIndicators', () => {
      it('should cleanup expired typing indicators for admin', async () => {
        const adminCtx = {
          user: { id: mockUserId, role: 'admin' },
          req: {} as any,
          res: {} as any,
        };

        vi.mocked(
          presenceService.presenceService.cleanupExpiredTypingIndicators
        ).mockResolvedValueOnce(5);

        const caller = presenceRouter.createCaller(adminCtx as any);
        const result = await caller.cleanupExpiredTypingIndicators();

        expect(result.cleaned).toBe(5);
      });

      it('should reject non-admin users', async () => {
        const caller = presenceRouter.createCaller(mockCtx as any);

        await expect(
          caller.cleanupExpiredTypingIndicators()
        ).rejects.toThrow('FORBIDDEN');
      });

      it('should allow super_admin users', async () => {
        const superAdminCtx = {
          user: { id: mockUserId, role: 'super_admin' },
          req: {} as any,
          res: {} as any,
        };

        vi.mocked(
          presenceService.presenceService.cleanupExpiredTypingIndicators
        ).mockResolvedValueOnce(3);

        const caller = presenceRouter.createCaller(superAdminCtx as any);
        const result = await caller.cleanupExpiredTypingIndicators();

        expect(result.cleaned).toBe(3);
      });
    });
  });
});
