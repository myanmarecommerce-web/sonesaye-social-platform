/**
 * Verified Badge Service
 * Manages verification status and badge display across platform
 */

import * as db from '../db';
import { TRPCError } from '@trpc/server';

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

export type BadgeLocation = 'profile' | 'marketplace' | 'post' | 'comment' | 'reel' | 'live_selling' | 'business_profile';

export interface VerificationStatus {
  businessId: string;
  isVerified: boolean;
  verificationLevel: 'bronze' | 'silver' | 'gold' | 'platinum';
  verifiedAt: Date | null;
  expiresAt: Date | null;
  badgeColor: string;
  badgeIcon: string;
}

export interface BadgeDisplay {
  show: boolean;
  level: 'bronze' | 'silver' | 'gold' | 'platinum' | null;
  tooltip: string;
  color: string;
  icon: string;
}

// Verification level configurations
const VERIFICATION_LEVELS = {
  bronze: {
    color: '#CD7F32',
    icon: '✓',
    tooltip: 'Verified Business',
  },
  silver: {
    color: '#C0C0C0',
    icon: '✓✓',
    tooltip: 'Silver Verified Business',
  },
  gold: {
    color: '#FFD700',
    icon: '★',
    tooltip: 'Gold Verified Business',
  },
  platinum: {
    color: '#E5E4E2',
    icon: '★★',
    tooltip: 'Platinum Verified Business',
  },
};

// ============================================================================
// CACHE LAYER
// ============================================================================

interface CacheEntry {
  status: VerificationStatus;
  timestamp: number;
}

const verificationCache = new Map<string, CacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCachedVerification(businessId: string): VerificationStatus | null {
  const cached = verificationCache.get(businessId);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.status;
  }

  verificationCache.delete(businessId);
  return null;
}

function setCachedVerification(businessId: string, status: VerificationStatus): void {
  verificationCache.set(businessId, {
    status,
    timestamp: Date.now(),
  });
}

function invalidateCache(businessId: string): void {
  verificationCache.delete(businessId);
}

function clearCache(): void {
  verificationCache.clear();
}

// ============================================================================
// VERIFICATION STATUS RETRIEVAL
// ============================================================================

/**
 * Get verification status for business
 * Checks cache first, then database
 */
export async function getVerificationStatus(businessId: string): Promise<VerificationStatus> {
  // Check cache
  const cached = getCachedVerification(businessId);
  if (cached) {
    return cached;
  }

  // Placeholder: would query database
  // const verification = await db.query.businessVerifications.findFirst({
  //   where: (bv) => eq(bv.businessId, businessId),
  // });

  const status: VerificationStatus = {
    businessId,
    isVerified: false,
    verificationLevel: 'bronze',
    verifiedAt: null,
    expiresAt: null,
    badgeColor: VERIFICATION_LEVELS.bronze.color,
    badgeIcon: VERIFICATION_LEVELS.bronze.icon,
  };

  // Cache result
  setCachedVerification(businessId, status);

  return status;
}

/**
 * Get batch verification statuses
 * Optimized for multiple lookups
 */
export async function getBatchVerificationStatuses(
  businessIds: string[],
): Promise<Map<string, VerificationStatus>> {
  const results = new Map<string, VerificationStatus>();
  const uncachedIds: string[] = [];

  // Check cache first
  for (const id of businessIds) {
    const cached = getCachedVerification(id);
    if (cached) {
      results.set(id, cached);
    } else {
      uncachedIds.push(id);
    }
  }

  // Query database for uncached
  if (uncachedIds.length > 0) {
    // Placeholder: would query database in batch
    // const verifications = await db.query.businessVerifications.findMany({
    //   where: (bv) => inArray(bv.businessId, uncachedIds),
    // });

    for (const id of uncachedIds) {
      const status: VerificationStatus = {
        businessId: id,
        isVerified: false,
        verificationLevel: 'bronze',
        verifiedAt: null,
        expiresAt: null,
        badgeColor: VERIFICATION_LEVELS.bronze.color,
        badgeIcon: VERIFICATION_LEVELS.bronze.icon,
      };

      results.set(id, status);
      setCachedVerification(id, status);
    }
  }

  return results;
}

// ============================================================================
// BADGE DISPLAY
// ============================================================================

/**
 * Get badge display for location
 */
export async function getBadgeDisplay(businessId: string, location: BadgeLocation): Promise<BadgeDisplay> {
  const status = await getVerificationStatus(businessId);

  if (!status.isVerified) {
    return {
      show: false,
      level: null,
      tooltip: '',
      color: '',
      icon: '',
    };
  }

  const level = status.verificationLevel;
  const config = VERIFICATION_LEVELS[level];

  // Customize display based on location
  const displays: Record<BadgeLocation, Partial<BadgeDisplay>> = {
    profile: { show: true },
    business_profile: { show: true },
    marketplace: { show: true },
    post: { show: true },
    comment: { show: true },
    reel: { show: true },
    live_selling: { show: true },
  };

  const display = displays[location] || { show: false };

  return {
    show: display.show ?? true,
    level,
    tooltip: config.tooltip,
    color: config.color,
    icon: config.icon,
  };
}

/**
 * Get badges for multiple entities
 */
export async function getEntityBadges(
  entityIds: Array<{ businessId: string; location: BadgeLocation }>,
): Promise<Map<string, BadgeDisplay>> {
  const results = new Map<string, BadgeDisplay>();
  const businessIds = Array.from(new Set(entityIds.map((e: any) => e.businessId)));

  // Get all verification statuses
  const statuses = await getBatchVerificationStatuses(businessIds);

  // Build badge displays
  for (const entity of entityIds) {
    // Type assertion for entity
    const typedEntity = entity as { businessId: string; location: BadgeLocation };
    const status = statuses.get(typedEntity.businessId);
    if (!status) continue;

    const key = `${typedEntity.businessId}:${typedEntity.location}`;
    if (!status.isVerified) {
      results.set(key, {
        show: false,
        level: null,
        tooltip: '',
        color: '',
        icon: '',
      });
    } else {
      const level = status.verificationLevel;
      const config = VERIFICATION_LEVELS[level];

      results.set(key, {
        show: true,
        level,
        tooltip: config.tooltip,
        color: config.color,
        icon: config.icon,
      });
    }
  }

  return results;
}

// ============================================================================
// VERIFICATION UPDATES
// ============================================================================

/**
 * Update verification status
 * Called when verification is approved
 */
export async function updateVerificationStatus(
  businessId: string,
  level: 'bronze' | 'silver' | 'gold' | 'platinum',
): Promise<void> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year

  // Placeholder: would update database
  // await db.update(businessVerifications)
  //   .set({
  //     isVerified: true,
  //     verificationLevel: level,
  //     verifiedAt: now,
  //     expiresAt,
  //   })
  //   .where(bv => bv.businessId === businessId);

  // Invalidate cache
  invalidateCache(businessId);
}

/**
 * Revoke verification
 * Called when verification is rejected or suspended
 */
export async function revokeVerification(businessId: string): Promise<void> {
  // Placeholder: would update database
  // await db.update(businessVerifications)
  //   .set({
  //     isVerified: false,
  //     verificationLevel: 'bronze',
  //     verifiedAt: null,
  //     expiresAt: null,
  //   })
  //   .where(bv => bv.businessId === businessId);

  // Invalidate cache
  invalidateCache(businessId);
}

/**
 * Suspend verification
 */
export async function suspendVerification(businessId: string, reason: string): Promise<void> {
  // Placeholder: would update database with suspension reason
  // await db.update(businessVerifications)
  //   .set({
  //     isVerified: false,
  //     suspensionReason: reason,
  //     suspendedAt: new Date(),
  //   })
  //   .where(bv => bv.businessId === businessId);

  // Invalidate cache
  invalidateCache(businessId);
}

// ============================================================================
// BADGE ANALYTICS
// ============================================================================

/**
 * Get verification statistics
 */
export async function getVerificationStats(): Promise<{
  totalVerified: number;
  byLevel: Record<string, number>;
  recentVerifications: number;
}> {
  // Placeholder: would query database
  return {
    totalVerified: 0,
    byLevel: {
      bronze: 0,
      silver: 0,
      gold: 0,
      platinum: 0,
    },
    recentVerifications: 0,
  };
}

/**
 * Get expiring verifications
 * For renewal reminders
 */
export async function getExpiringVerifications(daysUntilExpiry: number = 30): Promise<string[]> {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + daysUntilExpiry);

  // Placeholder: would query database
  // const expiring = await db.query.businessVerifications.findMany({
  //   where: (bv) => and(
  //     eq(bv.isVerified, true),
  //     lte(bv.expiresAt, expiryDate),
  //     gt(bv.expiresAt, new Date()),
  //   ),
  // });

  return [];
}

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

/**
 * Clear all verification caches
 * Called during maintenance or updates
 */
export function clearVerificationCache(): void {
  clearCache();
}

/**
 * Get cache statistics
 */
export function getCacheStats(): {
  size: number;
  entries: number;
} {
  return {
    size: verificationCache.size,
    entries: verificationCache.size,
  };
}

// ============================================================================
// BADGE COMPONENT DATA
// ============================================================================

/**
 * Get badge component props
 * Ready for React component consumption
 */
export async function getBadgeProps(businessId: string, location: BadgeLocation) {
  const display = await getBadgeDisplay(businessId, location);

  if (!display.show) {
    return null;
  }

  return {
    level: display.level,
    tooltip: display.tooltip,
    color: display.color,
    icon: display.icon,
    ariaLabel: `${display.tooltip} - ${display.level}`,
  };
}

/**
 * Get badges for feed items
 * Optimized for feed rendering
 */
export async function getFeedBadges(feedItems: Array<{ businessId: string; type: string }>) {
  const badges = new Map<string, BadgeDisplay>();

  for (const item of feedItems) {
    const display = await getBadgeDisplay(item.businessId, 'post');
    if (display.show) {
      badges.set(item.businessId, display);
    }
  }

  return badges;
}
