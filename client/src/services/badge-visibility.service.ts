/**
 * Badge Visibility Service
 * Determines if a user/business should display a verified badge
 * Implements caching to avoid N+1 queries
 */

import { trpc } from '@/lib/trpc';

interface VerificationStatus {
  isVerified: boolean;
  isSuspended: boolean;
  accountType: 'user' | 'business';
}

interface CacheEntry {
  data: VerificationStatus;
  timestamp: number;
}

// Cache configuration
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const cache = new Map<string, CacheEntry>();

/**
 * Get verification status for a user or business
 * Uses cache to avoid repeated queries
 */
export async function getVerificationStatus(
  userId: string,
  accountType: 'user' | 'business' = 'user',
): Promise<VerificationStatus> {
  const cacheKey = `${accountType}:${userId}`;

  // Check cache
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  // Fetch from server
  try {
    const status = await fetchVerificationStatus(userId, accountType);

    // Store in cache
    cache.set(cacheKey, {
      data: status,
      timestamp: Date.now(),
    });

    return status;
  } catch (error) {
    console.error('Error fetching verification status:', error);
    return {
      isVerified: false,
      isSuspended: false,
      accountType,
    };
  }
}

/**
 * Batch fetch verification status for multiple users
 * More efficient than individual queries
 */
export async function getVerificationStatusBatch(
  userIds: string[],
  accountType: 'user' | 'business' = 'user',
): Promise<Map<string, VerificationStatus>> {
  const result = new Map<string, VerificationStatus>();

  // Separate cached and uncached IDs
  const uncachedIds: string[] = [];

  for (const userId of userIds) {
    const cacheKey = `${accountType}:${userId}`;
    const cached = cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      result.set(userId, cached.data);
    } else {
      uncachedIds.push(userId);
    }
  }

  // Fetch uncached IDs
  if (uncachedIds.length > 0) {
    try {
      const statuses = await fetchVerificationStatusBatch(uncachedIds, accountType);

      for (const [userId, status] of statuses) {
        result.set(userId, status);

        // Store in cache
        const cacheKey = `${accountType}:${userId}`;
        cache.set(cacheKey, {
          data: status,
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      console.error('Error fetching batch verification status:', error);

      // Return default status for uncached IDs
      for (const userId of uncachedIds) {
        result.set(userId, {
          isVerified: false,
          isSuspended: false,
          accountType,
        });
      }
    }
  }

  return result;
}

/**
 * Invalidate cache for a specific user
 * Called when verification status changes
 */
export function invalidateVerificationCache(userId: string, accountType?: 'user' | 'business') {
  if (accountType) {
    const cacheKey = `${accountType}:${userId}`;
    cache.delete(cacheKey);
  } else {
    // Invalidate both user and business cache for this ID
    cache.delete(`user:${userId}`);
    cache.delete(`business:${userId}`);
  }
}

/**
 * Clear entire cache
 * Use with caution
 */
export function clearVerificationCache() {
  cache.clear();
}

/**
 * Get cache statistics for debugging
 */
export function getCacheStats() {
  return {
    size: cache.size,
    entries: Array.from(cache.entries()).map(([key, entry]) => ({
      key,
      age: Date.now() - entry.timestamp,
      isExpired: Date.now() - entry.timestamp > CACHE_TTL,
    })),
  };
}

/**
 * Fetch verification status from server
 * Internal function - use getVerificationStatus instead
 */
async function fetchVerificationStatus(
  userId: string,
  accountType: 'user' | 'business',
): Promise<VerificationStatus> {
  // This would call a tRPC procedure to fetch verification status
  // For now, return default status
  // In production, this would query the verification_requests table

  return {
    isVerified: false,
    isSuspended: false,
    accountType,
  };
}

/**
 * Batch fetch verification status from server
 * Internal function - use getVerificationStatusBatch instead
 */
async function fetchVerificationStatusBatch(
  userIds: string[],
  accountType: 'user' | 'business',
): Promise<Map<string, VerificationStatus>> {
  const result = new Map<string, VerificationStatus>();

  // This would call a tRPC procedure to batch fetch verification status
  // For now, return default statuses
  // In production, this would query the verification_requests table

  for (const userId of userIds) {
    result.set(userId, {
      isVerified: false,
      isSuspended: false,
      accountType,
    });
  }

  return result;
}

/**
 * Check if a user should display a verified badge
 * Convenience function that combines visibility logic
 */
export async function shouldShowVerifiedBadge(
  userId: string,
  accountType: 'user' | 'business' = 'user',
): Promise<boolean> {
  const status = await getVerificationStatus(userId, accountType);
  return status.isVerified && !status.isSuspended;
}

/**
 * Check if multiple users should display verified badges
 * Returns a map of userId -> shouldShowBadge
 */
export async function shouldShowVerifiedBadgeBatch(
  userIds: string[],
  accountType: 'user' | 'business' = 'user',
): Promise<Map<string, boolean>> {
  const statuses = await getVerificationStatusBatch(userIds, accountType);
  const result = new Map<string, boolean>();

  for (const [userId, status] of statuses) {
    result.set(userId, status.isVerified && !status.isSuspended);
  }

  return result;
}
