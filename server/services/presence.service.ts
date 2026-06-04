import { presenceRepository, PresenceData } from '../repositories/presence.repository';

export type UserStatus = 'online' | 'offline' | 'away' | 'busy';

export interface PresenceInfo {
  userId: string;
  status: UserStatus;
  lastSeenAt: Date;
  isOnline: boolean;
  deviceType?: string;
}

export interface TypingInfo {
  userId: string;
  conversationId: string;
  startedAt: Date;
  expiresAt: Date;
}

const TYPING_INDICATOR_TIMEOUT = 3000; // 3 seconds
const VALID_STATUSES: UserStatus[] = ['online', 'offline', 'away', 'busy'];

export class PresenceService {
  /**
   * Validate user ID
   */
  private validateUserId(userId: string): void {
    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      throw new Error('Invalid user ID');
    }
  }

  /**
   * Validate conversation ID
   */
  private validateConversationId(conversationId: string): void {
    if (
      !conversationId ||
      typeof conversationId !== 'string' ||
      conversationId.trim().length === 0
    ) {
      throw new Error('Invalid conversation ID');
    }
  }

  /**
   * Validate status
   */
  private validateStatus(status: string): status is UserStatus {
    return VALID_STATUSES.includes(status as UserStatus);
  }

  /**
   * Set user online
   */
  async setOnline(userId: string, deviceType?: string): Promise<PresenceInfo> {
    this.validateUserId(userId);

    const result = await presenceRepository.updatePresence(
      userId,
      true,
      deviceType || 'web'
    );

    return this.mapToPresenceInfo(result, 'online');
  }

  /**
   * Set user offline
   */
  async setOffline(userId: string): Promise<PresenceInfo> {
    this.validateUserId(userId);

    const result = await presenceRepository.disconnectUser(userId);

    if (!result) {
      throw new Error('Failed to set user offline');
    }

    return this.mapToPresenceInfo(result, 'offline');
  }

  /**
   * Set user away
   */
  async setAway(userId: string): Promise<PresenceInfo> {
    this.validateUserId(userId);

    const result = await presenceRepository.updatePresence(userId, true);

    return this.mapToPresenceInfo(result, 'away');
  }

  /**
   * Set user busy
   */
  async setBusy(userId: string): Promise<PresenceInfo> {
    this.validateUserId(userId);

    const result = await presenceRepository.updatePresence(userId, true);

    return this.mapToPresenceInfo(result, 'busy');
  }

  /**
   * Get user presence
   */
  async getPresence(userId: string): Promise<PresenceInfo | null> {
    this.validateUserId(userId);

    const result = await presenceRepository.getPresence(userId);

    if (!result) {
      return null;
    }

    // Determine status based on isOnline flag
    const status: UserStatus = result.isOnline ? 'online' : 'offline';

    return this.mapToPresenceInfo(result, status);
  }

  /**
   * Get presence for multiple users
   */
  async getPresenceBatch(userIds: string[]): Promise<PresenceInfo[]> {
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return [];
    }

    // Validate all user IDs
    userIds.forEach((id) => this.validateUserId(id));

    const results = await presenceRepository.getMultiplePresence(userIds);

    return results.map((result) => {
      const status: UserStatus = result.isOnline ? 'online' : 'offline';
      return this.mapToPresenceInfo(result, status);
    });
  }

  /**
   * Get all online users
   */
  async getOnlineUsers(): Promise<PresenceInfo[]> {
    const results = await presenceRepository.getOnlineUsers();

    return results.map((result) =>
      this.mapToPresenceInfo(result, 'online')
    );
  }

  /**
   * Update last seen timestamp
   */
  async updateLastSeen(userId: string): Promise<PresenceInfo | null> {
    this.validateUserId(userId);

    const result = await presenceRepository.setLastSeen(userId);

    if (!result) {
      return null;
    }

    const status: UserStatus = result.isOnline ? 'online' : 'offline';

    return this.mapToPresenceInfo(result, status);
  }

  /**
   * Start typing indicator
   */
  async startTyping(
    conversationId: string,
    userId: string
  ): Promise<TypingInfo> {
    this.validateConversationId(conversationId);
    this.validateUserId(userId);

    const result = await presenceRepository.createTypingIndicator(
      conversationId,
      userId,
      TYPING_INDICATOR_TIMEOUT
    );

    return {
      userId: result.userId,
      conversationId: result.conversationId,
      startedAt: new Date(),
      expiresAt: result.expiresAt,
    };
  }

  /**
   * Stop typing indicator
   */
  async stopTyping(
    conversationId: string,
    userId: string
  ): Promise<boolean> {
    this.validateConversationId(conversationId);
    this.validateUserId(userId);

    return await presenceRepository.removeTypingIndicator(
      conversationId,
      userId
    );
  }

  /**
   * Get typing users in conversation
   */
  async getTypingUsers(conversationId: string): Promise<TypingInfo[]> {
    this.validateConversationId(conversationId);

    const results = await presenceRepository.getTypingUsers(conversationId);

    return results.map((result) => ({
      userId: result.userId,
      conversationId: result.conversationId,
      startedAt: new Date(result.expiresAt.getTime() - TYPING_INDICATOR_TIMEOUT),
      expiresAt: result.expiresAt,
    }));
  }

  /**
   * Clean up expired typing indicators
   */
  async cleanupExpiredTypingIndicators(): Promise<number> {
    return await presenceRepository.clearExpiredTypingIndicators();
  }

  /**
   * Get presence statistics
   */
  async getPresenceStatistics() {
    const stats = await presenceRepository.getPresenceStats();

    return {
      totalOnline: stats.totalOnline,
      totalOffline: stats.totalOffline,
      totalUsers: stats.totalUsers,
      averageLastSeen: stats.averageLastSeen,
      onlinePercentage:
        stats.totalUsers > 0
          ? Math.round((stats.totalOnline / stats.totalUsers) * 100)
          : 0,
    };
  }

  /**
   * Bulk update presence for multiple users
   */
  async bulkUpdatePresence(
    updates: Array<{
      userId: string;
      status: UserStatus;
      deviceType?: string;
    }>
  ): Promise<PresenceInfo[]> {
    if (!Array.isArray(updates) || updates.length === 0) {
      return [];
    }

    // Validate all updates
    updates.forEach((update) => {
      this.validateUserId(update.userId);
      if (!this.validateStatus(update.status)) {
        throw new Error(`Invalid status: ${update.status}`);
      }
    });

    const results: PresenceInfo[] = [];

    for (const update of updates) {
      const isOnline = update.status !== 'offline';
      const result = await presenceRepository.updatePresence(
        update.userId,
        isOnline,
        update.deviceType
      );
      results.push(this.mapToPresenceInfo(result, update.status));
    }

    return results;
  }

  /**
   * Get user status with details
   */
  async getUserStatus(userId: string) {
    this.validateUserId(userId);

    return await presenceRepository.getUserStatus(userId);
  }

  /**
   * Get multiple users' status
   */
  async getMultipleUserStatus(userIds: string[]) {
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return [];
    }

    userIds.forEach((id) => this.validateUserId(id));

    return await presenceRepository.getMultipleUserStatus(userIds);
  }

  /**
   * Map repository data to service response
   */
  private mapToPresenceInfo(
    data: PresenceData,
    status: UserStatus
  ): PresenceInfo {
    return {
      userId: data.userId,
      status,
      lastSeenAt: data.lastSeenAt,
      isOnline: data.isOnline,
      deviceType: data.deviceType,
    };
  }

  /**
   * Check if user is online
   */
  async isUserOnline(userId: string): Promise<boolean> {
    const presence = await this.getPresence(userId);
    return presence?.isOnline ?? false;
  }

  /**
   * Check if multiple users are online
   */
  async areUsersOnline(userIds: string[]): Promise<Map<string, boolean>> {
    const presences = await this.getPresenceBatch(userIds);
    const map = new Map<string, boolean>();

    userIds.forEach((userId) => {
      const presence = presences.find((p) => p.userId === userId);
      map.set(userId, presence?.isOnline ?? false);
    });

    return map;
  }

  /**
   * Get time since last seen
   */
  async getTimeSinceLastSeen(userId: string): Promise<number | null> {
    const presence = await this.getPresence(userId);

    if (!presence) {
      return null;
    }

    return Date.now() - presence.lastSeenAt.getTime();
  }

  /**
   * Get idle time (for away/busy status)
   */
  async getIdleTime(userId: string): Promise<number | null> {
    const presence = await this.getPresence(userId);

    if (!presence || presence.isOnline) {
      return null;
    }

    return Date.now() - presence.lastSeenAt.getTime();
  }
}

export const presenceService = new PresenceService();
