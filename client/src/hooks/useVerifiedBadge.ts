/**
 * useVerifiedBadge Hook
 * React hook for checking if a user should display a verified badge
 * Integrates with badge visibility service and caching
 */

import { useEffect, useState } from 'react';
import { trpc } from '@/lib/trpc';
import {
  getVerificationStatus,
  shouldShowVerifiedBadge,
  shouldShowVerifiedBadgeBatch,
} from '@/services/badge-visibility.service';

interface UseVerifiedBadgeOptions {
  userId: string;
  accountType?: 'user' | 'business';
  enabled?: boolean;
}

interface UseVerifiedBadgeResult {
  isVerified: boolean;
  isSuspended: boolean;
  shouldShowBadge: boolean;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook to check if a single user should display a verified badge
 */
export function useVerifiedBadge({
  userId,
  accountType = 'user',
  enabled = true,
}: UseVerifiedBadgeOptions): UseVerifiedBadgeResult {
  const [isVerified, setIsVerified] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [shouldShowBadge, setShouldShowBadge] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Query verification status from tRPC
  const { data: status, isLoading: isQueryLoading } = trpc.verificationStatus.getStatus.useQuery(
    { userId, accountType },
    { enabled },
  );

  useEffect(() => {
    if (!enabled || !status) return;

    setIsVerified(status.isVerified);
    setIsSuspended(status.isSuspended);
    setShouldShowBadge(status.isVerified && !status.isSuspended);
    setIsLoading(false);
  }, [status, enabled]);

  useEffect(() => {
    setIsLoading(isQueryLoading);
  }, [isQueryLoading]);

  return {
    isVerified,
    isSuspended,
    shouldShowBadge,
    isLoading,
    error,
  };
}

interface UseVerifiedBadgeBatchOptions {
  userIds: string[];
  accountType?: 'user' | 'business';
  enabled?: boolean;
}

interface UseVerifiedBadgeBatchResult {
  badges: Map<string, boolean>;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook to check if multiple users should display verified badges
 * More efficient than calling useVerifiedBadge multiple times
 */
export function useVerifiedBadgeBatch({
  userIds,
  accountType = 'user',
  enabled = true,
}: UseVerifiedBadgeBatchOptions): UseVerifiedBadgeBatchResult {
  const [badges, setBadges] = useState<Map<string, boolean>>(new Map());
  const [error, setError] = useState<Error | null>(null);

  // Query batch verification status from tRPC
  const { data: statuses, isLoading } = trpc.verificationStatus.shouldShowBadgeBatch.useQuery(
    { userIds, accountType },
    { enabled: enabled && userIds.length > 0 },
  );

  useEffect(() => {
    if (!enabled || !statuses) return;

    const badgeMap = new Map<string, boolean>();
    for (const [userId, shouldShow] of Object.entries(statuses)) {
      badgeMap.set(userId, shouldShow as boolean);
    }
    setBadges(badgeMap);
  }, [statuses, enabled]);

  return {
    badges,
    isLoading,
    error,
  };
}

/**
 * Hook to check if a user should display a verified badge
 * Uses cached service layer for better performance
 */
export function useVerifiedBadgeWithCache({
  userId,
  accountType = 'user',
  enabled = true,
}: UseVerifiedBadgeOptions): UseVerifiedBadgeResult {
  const [result, setResult] = useState<UseVerifiedBadgeResult>({
    isVerified: false,
    isSuspended: false,
    shouldShowBadge: false,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    if (!enabled) return;

    const fetchStatus = async () => {
      try {
        setResult((prev) => ({ ...prev, isLoading: true }));
        const status = await getVerificationStatus(userId, accountType);
        const shouldShow = await shouldShowVerifiedBadge(userId, accountType);

        setResult({
          isVerified: status.isVerified,
          isSuspended: status.isSuspended,
          shouldShowBadge: shouldShow,
          isLoading: false,
          error: null,
        });
      } catch (err) {
        setResult((prev) => ({
          ...prev,
          isLoading: false,
          error: err instanceof Error ? err : new Error('Unknown error'),
        }));
      }
    };

    fetchStatus();
  }, [userId, accountType, enabled]);

  return result;
}
