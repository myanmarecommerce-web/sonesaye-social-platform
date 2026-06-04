import { and, eq, gt, inArray, sql } from 'drizzle-orm';
import { db } from '../db';
import { onlineStatus, typingIndicators, users } from '../../drizzle/schema';

export type PresenceStatus = 'online' | 'offline' | 'away';

export interface PresenceData {
  userId: string;
  isOnline: boolean;
  lastSeenAt: Date;
  deviceType?: string;
  socketId?: string;
}

export interface TypingIndicator {
  userId: string;
  conversationId: string;
  expiresAt: Date;
}

export interface PresenceStats {
  totalOnline: number;
  totalOffline: number;
  totalUsers: number;
  averageLastSeen: Date;
}

export class PresenceRepository {
  /**
   * Update user presence status
   */
  async updatePresence(
    userId: string,
    isOnline: boolean,
    deviceType?: string,
    socketId?: string
  ): Promise<PresenceData> {
    // Try to update existing record
    const existing = await db
      .select()
      .from(onlineStatus)
      .where(eq(onlineStatus.userId, userId))
      .limit(1);

    if (existing && existing.length > 0) {
      const result = await db
        .update(onlineStatus)
        .set({
          isOnline,
          lastSeenAt: isOnline ? new Date() : existing[0].lastSeenAt,
          deviceType: deviceType || existing[0].deviceType,
          socketId: socketId || existing[0].socketId,
        })
        .where(eq(onlineStatus.userId, userId))
        .returning();

      if (result.length === 0) {
        throw new Error('Failed to update presence');
      }

      return {
        userId: result[0].userId,
        isOnline: result[0].isOnline,
        lastSeenAt: result[0].lastSeenAt,
        deviceType: result[0].deviceType || undefined,
        socketId: result[0].socketId || undefined,
      };
    }

    // Create new record
    const result = await db
      .insert(onlineStatus)
      .values({
        id: crypto.randomUUID(),
        userId,
        isOnline,
        lastSeenAt: new Date(),
        deviceType: deviceType || null,
        socketId: socketId || null,
      })
      .returning();

    if (result.length === 0) {
      throw new Error('Failed to create presence');
    }

    return {
      userId: result[0].userId,
      isOnline: result[0].isOnline,
      lastSeenAt: result[0].lastSeenAt,
      deviceType: result[0].deviceType || undefined,
      socketId: result[0].socketId || undefined,
    };
  }

  /**
   * Get user presence
   */
  async getPresence(userId: string): Promise<PresenceData | null> {
    const result = await db
      .select()
      .from(onlineStatus)
      .where(eq(onlineStatus.userId, userId))
      .limit(1);

    if (!result || result.length === 0) {
      return null;
    }

    return {
      userId: result[0].userId,
      isOnline: result[0].isOnline,
      lastSeenAt: result[0].lastSeenAt,
      deviceType: result[0].deviceType || undefined,
      socketId: result[0].socketId || undefined,
    };
  }

  /**
   * Get presence for multiple users
   */
  async getMultiplePresence(userIds: string[]): Promise<PresenceData[]> {
    if (userIds.length === 0) {
      return [];
    }

    const results = await db
      .select()
      .from(onlineStatus)
      .where(inArray(onlineStatus.userId, userIds));

    return results.map((row: any) => ({
      userId: row.userId,
      isOnline: row.isOnline,
      lastSeenAt: row.lastSeenAt,
      deviceType: row.deviceType || undefined,
      socketId: row.socketId || undefined,
    }));
  }

  /**
   * Get all online users
   */
  async getOnlineUsers(): Promise<PresenceData[]> {
    const results = await db
      .select()
      .from(onlineStatus)
      .where(eq(onlineStatus.isOnline, true));

    return results.map((row: any) => ({
      userId: row.userId,
      isOnline: row.isOnline,
      lastSeenAt: row.lastSeenAt,
      deviceType: row.deviceType || undefined,
      socketId: row.socketId || undefined,
    }));
  }

  /**
   * Set last seen timestamp
   */
  async setLastSeen(userId: string): Promise<PresenceData | null> {
    const result = await db
      .update(onlineStatus)
      .set({
        lastSeenAt: new Date(),
      })
      .where(eq(onlineStatus.userId, userId))
      .returning();

    if (!result || result.length === 0) {
      return null;
    }

    return {
      userId: result[0].userId,
      isOnline: result[0].isOnline,
      lastSeenAt: result[0].lastSeenAt,
      deviceType: result[0].deviceType || undefined,
      socketId: result[0].socketId || undefined,
    };
  }

  /**
   * Create typing indicator
   */
  async createTypingIndicator(
    conversationId: string,
    userId: string,
    expiresIn: number = 3000 // 3 seconds default
  ): Promise<TypingIndicator> {
    const expiresAt = new Date(Date.now() + expiresIn);

    const result = await db
      .insert(typingIndicators)
      .values({
        id: crypto.randomUUID(),
        conversationId,
        userId,
        expiresAt,
      })
      .onConflictDoNothing()
      .returning();

    if (!result || result.length === 0) {
      // Return existing indicator if it already exists
      const existing = await db
        .select()
        .from(typingIndicators)
        .where(
          and(
            eq(typingIndicators.conversationId, conversationId),
            eq(typingIndicators.userId, userId)
          )
        )
        .limit(1);

      if (existing && existing.length > 0) {
        return {
          userId: existing[0].userId,
          conversationId: existing[0].conversationId,
          expiresAt: existing[0].expiresAt,
        };
      }

      throw new Error('Failed to create typing indicator');
    }

    return {
      userId: result[0].userId,
      conversationId: result[0].conversationId,
      expiresAt: result[0].expiresAt,
    };
  }

  /**
   * Remove typing indicator
   */
  async removeTypingIndicator(
    conversationId: string,
    userId: string
  ): Promise<boolean> {
    const result = await db
      .delete(typingIndicators)
      .where(
        and(
          eq(typingIndicators.conversationId, conversationId),
          eq(typingIndicators.userId, userId)
        )
      );

    return true;
  }

  /**
   * Get typing users in conversation
   */
  async getTypingUsers(conversationId: string): Promise<TypingIndicator[]> {
    const now = new Date();

    const results = await db
      .select()
      .from(typingIndicators)
      .where(
        and(
          eq(typingIndicators.conversationId, conversationId),
          sql`${typingIndicators.expiresAt} > ${now}`
        )
      );

    return results.map((row: any) => ({
      userId: row.userId,
      conversationId: row.conversationId,
      expiresAt: row.expiresAt,
    }));
  }

  /**
   * Clear expired typing indicators
   */
  async clearExpiredTypingIndicators(): Promise<number> {
    const now = new Date();

    // Get count of expired indicators before deletion
    const expiredIndicators = await db
      .select()
      .from(typingIndicators)
      .where(sql`${typingIndicators.expiresAt} < ${now}`);

    const count = expiredIndicators.length;

    // Delete expired indicators
    if (count > 0) {
      await db
        .delete(typingIndicators)
        .where(sql`${typingIndicators.expiresAt} < ${now}`);
    }

    return count;
  }

  /**
   * Get presence statistics
   */
  async getPresenceStats(): Promise<PresenceStats> {
    const allUsers = await db.select().from(onlineStatus);

    const onlineUsers = allUsers.filter((u: any) => u.isOnline);
    const offlineUsers = allUsers.filter((u: any) => !u.isOnline);

    // Calculate average last seen
    const lastSeenTimes = allUsers.map((u: any) => u.lastSeenAt.getTime());
    const averageTime =
      lastSeenTimes.length > 0
        ? lastSeenTimes.reduce((a: number, b: number) => a + b, 0) / lastSeenTimes.length
        : Date.now();

    return {
      totalOnline: onlineUsers.length,
      totalOffline: offlineUsers.length,
      totalUsers: allUsers.length,
      averageLastSeen: new Date(averageTime),
    };
  }

  /**
   * Disconnect user (set offline and clear socket)
   */
  async disconnectUser(userId: string): Promise<PresenceData | null> {
    const result = await db
      .update(onlineStatus)
      .set({
        isOnline: false,
        lastSeenAt: new Date(),
        socketId: null,
      })
      .where(eq(onlineStatus.userId, userId))
      .returning();

    if (!result || result.length === 0) {
      return null;
    }

    // Clear typing indicators for all conversations
    await db
      .delete(typingIndicators)
      .where(eq(typingIndicators.userId, userId));

    return {
      userId: result[0].userId,
      isOnline: result[0].isOnline,
      lastSeenAt: result[0].lastSeenAt,
      deviceType: result[0].deviceType || undefined,
      socketId: result[0].socketId || undefined,
    };
  }

  /**
   * Get user online status with details
   */
  async getUserStatus(userId: string) {
    const presence = await this.getPresence(userId);
    if (!presence) {
      return null;
    }

    const user = await db
      .select({
        id: users.id,
        displayName: users.displayName,
        avatar: users.avatar,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user || user.length === 0) {
      return null;
    }

    return {
      userId: presence.userId,
      displayName: user[0].displayName,
      avatar: user[0].avatar,
      isOnline: presence.isOnline,
      lastSeenAt: presence.lastSeenAt,
      deviceType: presence.deviceType,
    };
  }

  /**
   * Get multiple users' status
   */
  async getMultipleUserStatus(userIds: string[]) {
    if (userIds.length === 0) {
      return [];
    }

    const presenceData = await this.getMultiplePresence(userIds);
    const userDetails = await db
      .select({
        id: users.id,
        displayName: users.displayName,
        avatar: users.avatar,
      })
      .from(users)
      .where(inArray(users.id, userIds));

    return presenceData.map((presence) => {
      const user = userDetails.find((u: any) => u.id === presence.userId);
      return {
        userId: presence.userId,
        displayName: user?.displayName || 'Unknown',
        avatar: user?.avatar || null,
        isOnline: presence.isOnline,
        lastSeenAt: presence.lastSeenAt,
        deviceType: presence.deviceType,
      };
    });
  }

  /**
   * Bulk update presence for multiple users
   */
  async bulkUpdatePresence(
    updates: Array<{
      userId: string;
      isOnline: boolean;
      deviceType?: string;
      socketId?: string;
    }>
  ): Promise<PresenceData[]> {
    const results: PresenceData[] = [];

    for (const update of updates) {
      const result = await this.updatePresence(
        update.userId,
        update.isOnline,
        update.deviceType,
        update.socketId
      );
      results.push(result);
    }

    return results;
  }
}

export const presenceRepository = new PresenceRepository();
