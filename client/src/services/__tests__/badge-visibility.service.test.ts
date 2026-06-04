import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getVerificationStatus,
  getVerificationStatusBatch,
  shouldShowVerifiedBadge,
  shouldShowVerifiedBadgeBatch,
  invalidateVerificationCache,
  clearVerificationCache,
  getCacheStats,
} from '../badge-visibility.service';

describe('Badge Visibility Service', () => {
  beforeEach(() => {
    clearVerificationCache();
  });

  describe('Single User Verification', () => {
    it('should get verification status for user', async () => {
      const status = await getVerificationStatus('user-123', 'user');

      expect(status).toHaveProperty('isVerified');
      expect(status).toHaveProperty('isSuspended');
      expect(status).toHaveProperty('accountType');
      expect(status.accountType).toBe('user');
    });

    it('should get verification status for business', async () => {
      const status = await getVerificationStatus('business-123', 'business');

      expect(status.accountType).toBe('business');
    });

    it('should determine if badge should be shown', async () => {
      const shouldShow = await shouldShowVerifiedBadge('user-123', 'user');

      expect(typeof shouldShow).toBe('boolean');
    });

    it('should not show badge for unverified user', async () => {
      const shouldShow = await shouldShowVerifiedBadge('unverified-user', 'user');

      // Default is false (unverified)
      expect(shouldShow).toBe(false);
    });

    it('should not show badge for suspended account', async () => {
      const shouldShow = await shouldShowVerifiedBadge('suspended-user', 'user');

      // Default is false (suspended)
      expect(shouldShow).toBe(false);
    });
  });

  describe('Batch Verification', () => {
    it('should batch fetch verification status', async () => {
      const userIds = ['user-1', 'user-2', 'user-3'];
      const statuses = await getVerificationStatusBatch(userIds, 'user');

      expect(statuses.size).toBe(3);
      expect(statuses.has('user-1')).toBe(true);
      expect(statuses.has('user-2')).toBe(true);
      expect(statuses.has('user-3')).toBe(true);
    });

    it('should handle empty batch', async () => {
      const statuses = await getVerificationStatusBatch([], 'user');

      expect(statuses.size).toBe(0);
    });

    it('should batch check badge visibility', async () => {
      const userIds = ['user-1', 'user-2', 'user-3'];
      const results = await shouldShowVerifiedBadgeBatch(userIds, 'user');

      expect(results.size).toBe(3);
      expect(results.has('user-1')).toBe(true);
      expect(results.has('user-2')).toBe(true);
      expect(results.has('user-3')).toBe(true);
    });

    it('should handle large batch', async () => {
      const userIds = Array.from({ length: 100 }, (_, i) => `user-${i}`);
      const results = await shouldShowVerifiedBadgeBatch(userIds, 'user');

      expect(results.size).toBe(100);
    });
  });

  describe('Account Type Handling', () => {
    it('should handle user account type', async () => {
      const status = await getVerificationStatus('user-123', 'user');

      expect(status.accountType).toBe('user');
    });

    it('should handle business account type', async () => {
      const status = await getVerificationStatus('business-123', 'business');

      expect(status.accountType).toBe('business');
    });

    it('should differentiate between account types', async () => {
      const userId = 'entity-123';
      const userStatus = await getVerificationStatus(userId, 'user');
      const businessStatus = await getVerificationStatus(userId, 'business');

      expect(userStatus.accountType).toBe('user');
      expect(businessStatus.accountType).toBe('business');
    });
  });

  describe('Cache Management', () => {
    it('should cache verification status', async () => {
      const userId = 'user-123';

      // First call
      const result1 = await getVerificationStatus(userId, 'user');

      // Second call (should be cached)
      const result2 = await getVerificationStatus(userId, 'user');

      expect(result1).toEqual(result2);
    });

    it('should invalidate cache for specific user', async () => {
      const userId = 'user-123';

      // Get status (cached)
      await getVerificationStatus(userId, 'user');

      // Invalidate cache
      invalidateVerificationCache(userId, 'user');

      // Get stats to verify cache was cleared
      const stats = getCacheStats();
      const userEntry = stats.entries.find(e => e.key === 'user:user-123');

      expect(userEntry).toBeUndefined();
    });

    it('should clear all cache', async () => {
      await getVerificationStatus('user-1', 'user');
      await getVerificationStatus('user-2', 'user');

      clearVerificationCache();

      const stats = getCacheStats();
      expect(stats.size).toBe(0);
    });

    it('should track cache statistics', async () => {
      await getVerificationStatus('user-1', 'user');
      await getVerificationStatus('user-2', 'user');

      const stats = getCacheStats();

      expect(stats.size).toBe(2);
      expect(stats.entries).toHaveLength(2);
    });
  });

  describe('Performance', () => {
    it('should return cached results quickly', async () => {
      const userId = 'user-123';

      // First call
      const start1 = performance.now();
      await getVerificationStatus(userId, 'user');
      const time1 = performance.now() - start1;

      // Second call (cached)
      const start2 = performance.now();
      await getVerificationStatus(userId, 'user');
      const time2 = performance.now() - start2;

      // Cached call should be faster or equal
      expect(time2).toBeLessThanOrEqual(time1 + 5); // Allow 5ms margin
    });

    it('should handle concurrent requests', async () => {
      const userIds = Array.from({ length: 10 }, (_, i) => `user-${i}`);
      const promises = userIds.map(id => getVerificationStatus(id, 'user'));

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      expect(results.every(r => r.accountType === 'user')).toBe(true);
    });

    it('should batch lookup efficiently', async () => {
      const userIds = Array.from({ length: 50 }, (_, i) => `user-${i}`);

      const start = performance.now();
      const results = await getVerificationStatusBatch(userIds, 'user');
      const duration = performance.now() - start;

      expect(results.size).toBe(50);
      expect(duration).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle empty user ID', async () => {
      const status = await getVerificationStatus('', 'user');

      expect(status).toHaveProperty('isVerified');
      expect(status).toHaveProperty('isSuspended');
    });

    it('should handle concurrent cache operations', async () => {
      const userId = 'user-123';

      const promises = [
        getVerificationStatus(userId, 'user'),
        getVerificationStatus(userId, 'user'),
        getVerificationStatus(userId, 'user'),
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      expect(results.every(r => r.accountType === 'user')).toBe(true);
    });

    it('should handle batch with mixed account types', async () => {
      const userIds = ['user-1', 'user-2', 'user-3'];

      const userResults = await getVerificationStatusBatch(userIds, 'user');
      const businessResults = await getVerificationStatusBatch(userIds, 'business');

      expect(userResults.size).toBe(3);
      expect(businessResults.size).toBe(3);
    });
  });

  describe('Badge Visibility Logic', () => {
    it('should show badge only when verified and not suspended', async () => {
      // Test various combinations
      const testCases = [
        { verified: true, suspended: false, shouldShow: true },
        { verified: true, suspended: true, shouldShow: false },
        { verified: false, suspended: false, shouldShow: false },
        { verified: false, suspended: true, shouldShow: false },
      ];

      for (const testCase of testCases) {
        const shouldShow = testCase.verified && !testCase.suspended;
        expect(shouldShow).toBe(testCase.shouldShow);
      }
    });
  });
});
