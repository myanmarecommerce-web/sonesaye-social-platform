/**
 * Conversation Membership Validation Service
 * Validates user membership before allowing realtime operations
 */

import { getDb } from '../../db';
import { conversationMembers, conversations } from '../../../drizzle/schema-chat';
import { eq, and } from 'drizzle-orm';

/**
 * Cache for membership validation (5 minute TTL)
 */
class MembershipCache {
  private cache = new Map<string, { isMember: boolean; expiry: number }>();

  /**
   * Get cached membership status
   */
  get(userId: string, conversationId: string): boolean | null {
    const key = `${userId}:${conversationId}`;
    const entry = this.cache.get(key);

    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }

    return entry.isMember;
  }

  /**
   * Set cached membership status
   */
  set(userId: string, conversationId: string, isMember: boolean): void {
    const key = `${userId}:${conversationId}`;
    this.cache.set(key, {
      isMember,
      expiry: Date.now() + 5 * 60 * 1000, // 5 minute TTL
    });
  }

  /**
   * Invalidate cache for a user/conversation
   */
  invalidate(userId: string, conversationId: string): void {
    const key = `${userId}:${conversationId}`;
    this.cache.delete(key);
  }

  /**
   * Invalidate all cache for a conversation (when members change)
   */
  invalidateConversation(conversationId: string): void {
    for (const key of Array.from(this.cache.keys())) {
      if (key.endsWith(`:${conversationId}`)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache size (for monitoring)
   */
  getSize(): number {
    return this.cache.size;
  }

  /**
   * Cleanup expired entries
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of Array.from(this.cache.entries())) {
      if (now > entry.expiry) {
        this.cache.delete(key);
      }
    }
  }
}

// Global membership cache
const membershipCache = new MembershipCache();

// Run cleanup every 5 minutes
const cleanupInterval = setInterval(() => {
  membershipCache.cleanup();
}, 5 * 60 * 1000);

/**
 * Stop cleanup interval (for testing/shutdown)
 */
export function stopMembershipValidationCleanup(): void {
  clearInterval(cleanupInterval);
}

/**
 * Validate user membership in conversation
 */
export async function validateMembership(
  userId: string,
  conversationId: string
): Promise<boolean> {
  // Check cache first
  const cached = membershipCache.get(userId, conversationId);
  if (cached !== null) {
    return cached;
  }

  try {
    const db = await getDb();
    if (!db) {
      console.error('Database connection failed');
      return false;
    }

    // Check if user is member of conversation
    const member = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId)
        )
      )
      .limit(1);

    const isMember = member.length > 0;

    // Cache result
    membershipCache.set(userId, conversationId, isMember);

    return isMember;
  } catch (error) {
    console.error('Error validating membership:', error);
    return false;
  }
}

/**
 * Validate user membership in multiple conversations
 */
export async function validateMemberships(
  userId: string,
  conversationIds: string[]
): Promise<Map<string, boolean>> {
  const result = new Map<string, boolean>();

  try {
    const db = await getDb();
    if (!db) {
      console.error('Database connection failed');
      for (const conversationId of conversationIds) {
        result.set(conversationId, false);
      }
      return result;
    }

    // Get all memberships for user
    const members = await db
      .select()
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));

    const memberConversationIds = new Set(
      members.map((m) => m.conversationId)
    );

    // Check each conversation
    for (const conversationId of conversationIds) {
      const isMember = memberConversationIds.has(conversationId);
      result.set(conversationId, isMember);
      membershipCache.set(userId, conversationId, isMember);
    }

    return result;
  } catch (error) {
    console.error('Error validating memberships:', error);
    for (const conversationId of conversationIds) {
      result.set(conversationId, false);
    }
    return result;
  }
}

/**
 * Get conversation members
 */
export async function getConversationMembers(
  conversationId: string
): Promise<string[]> {
  try {
    const db = await getDb();
    if (!db) {
      console.error('Database connection failed');
      return [];
    }

    const members = await db
      .select()
      .from(conversationMembers)
      .where(eq(conversationMembers.conversationId, conversationId));

    return members.map((m) => m.userId);
  } catch (error) {
    console.error('Error getting conversation members:', error);
    return [];
  }
}

/**
 * Check if conversation exists
 */
export async function conversationExists(
  conversationId: string
): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) {
      console.error('Database connection failed');
      return false;
    }

    const conversation = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    return conversation.length > 0;
  } catch (error) {
    console.error('Error checking conversation existence:', error);
    return false;
  }
}

/**
 * Invalidate membership cache when members change
 */
export function invalidateMembershipCache(
  userId?: string,
  conversationId?: string
): void {
  if (userId && conversationId) {
    membershipCache.invalidate(userId, conversationId);
  } else if (conversationId) {
    membershipCache.invalidateConversation(conversationId);
  } else {
    membershipCache.clear();
  }
}

/**
 * Get membership cache for monitoring
 */
export function getMembershipCache(): MembershipCache {
  return membershipCache;
}

/**
 * Export cache class for testing
 */
export { MembershipCache };
