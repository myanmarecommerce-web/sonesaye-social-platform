/**
 * Long-Term Memory Service
 *
 * Manages persistent user preferences and interests.
 */

export interface UserMemory {
  userId: string;
  preferences: Record<string, unknown>;
  interests: Record<string, number>;
  followedTopics: string[];
  creatorPreferences: Record<string, number>;
  marketplacePreferences: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

/**
 * Long-Term Memory Service
 */
export class LongTermMemoryService {
  private memories: Map<string, UserMemory> = new Map();

  /**
   * Create user memory
   */
  createUserMemory(userId: string): UserMemory {
    const memory: UserMemory = {
      userId,
      preferences: {},
      interests: {},
      followedTopics: [],
      creatorPreferences: {},
      marketplacePreferences: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.memories.set(userId, memory);
    return memory;
  }

  /**
   * Get user memory
   */
  getMemory(userId: string): UserMemory | null {
    return this.memories.get(userId) || null;
  }

  /**
   * Store preference
   */
  storePreference(userId: string, key: string, value: unknown): UserMemory | null {
    let memory = this.getMemory(userId);
    if (!memory) {
      memory = this.createUserMemory(userId);
    }

    memory.preferences[key] = value;
    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Get preference
   */
  getPreference(userId: string, key: string): unknown {
    const memory = this.getMemory(userId);
    if (!memory) return null;

    return memory.preferences[key];
  }

  /**
   * Store interest
   */
  storeInterest(userId: string, topic: string, score: number): UserMemory | null {
    let memory = this.getMemory(userId);
    if (!memory) {
      memory = this.createUserMemory(userId);
    }

    memory.interests[topic] = score;
    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Get interests
   */
  getInterests(userId: string): Record<string, number> {
    const memory = this.getMemory(userId);
    if (!memory) return {};

    return memory.interests;
  }

  /**
   * Follow topic
   */
  followTopic(userId: string, topic: string): UserMemory | null {
    let memory = this.getMemory(userId);
    if (!memory) {
      memory = this.createUserMemory(userId);
    }

    if (!memory.followedTopics.includes(topic)) {
      memory.followedTopics.push(topic);
    }

    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Unfollow topic
   */
  unfollowTopic(userId: string, topic: string): UserMemory | null {
    const memory = this.getMemory(userId);
    if (!memory) return null;

    memory.followedTopics = memory.followedTopics.filter((t) => t !== topic);
    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Get followed topics
   */
  getFollowedTopics(userId: string): string[] {
    const memory = this.getMemory(userId);
    if (!memory) return [];

    return memory.followedTopics;
  }

  /**
   * Store creator preference
   */
  storeCreatorPreference(userId: string, creatorId: string, score: number): UserMemory | null {
    let memory = this.getMemory(userId);
    if (!memory) {
      memory = this.createUserMemory(userId);
    }

    memory.creatorPreferences[creatorId] = score;
    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Get creator preferences
   */
  getCreatorPreferences(userId: string): Record<string, number> {
    const memory = this.getMemory(userId);
    if (!memory) return {};

    return memory.creatorPreferences;
  }

  /**
   * Store marketplace preference
   */
  storeMarketplacePreference(userId: string, key: string, value: unknown): UserMemory | null {
    let memory = this.getMemory(userId);
    if (!memory) {
      memory = this.createUserMemory(userId);
    }

    memory.marketplacePreferences[key] = value;
    memory.updatedAt = Date.now();

    return memory;
  }

  /**
   * Get marketplace preferences
   */
  getMarketplacePreferences(userId: string): Record<string, unknown> {
    const memory = this.getMemory(userId);
    if (!memory) return {};

    return memory.marketplacePreferences;
  }

  /**
   * Get memory summary
   */
  getSummary(userId: string): {
    preferencesCount: number;
    interestsCount: number;
    followedTopicsCount: number;
    creatorPreferencesCount: number;
    marketplacePreferencesCount: number;
    lastUpdated: number;
  } | null {
    const memory = this.getMemory(userId);
    if (!memory) return null;

    return {
      preferencesCount: Object.keys(memory.preferences).length,
      interestsCount: Object.keys(memory.interests).length,
      followedTopicsCount: memory.followedTopics.length,
      creatorPreferencesCount: Object.keys(memory.creatorPreferences).length,
      marketplacePreferencesCount: Object.keys(memory.marketplacePreferences).length,
      lastUpdated: memory.updatedAt,
    };
  }

  /**
   * Clear user memory
   */
  clearMemory(userId: string): boolean {
    return this.memories.delete(userId);
  }

  /**
   * Export memory
   */
  exportMemory(userId: string): UserMemory | null {
    const memory = this.getMemory(userId);
    if (!memory) return null;

    // Create a copy to avoid external modifications
    return {
      ...memory,
      preferences: { ...memory.preferences },
      interests: { ...memory.interests },
      followedTopics: [...memory.followedTopics],
      creatorPreferences: { ...memory.creatorPreferences },
      marketplacePreferences: { ...memory.marketplacePreferences },
    };
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalUsers: number;
    totalPreferences: number;
    totalInterests: number;
    totalFollowedTopics: number;
    avgPreferencesPerUser: number;
    avgInterestsPerUser: number;
  } {
    const memories = Array.from(this.memories.values());
    const totalPreferences = memories.reduce((sum, m) => sum + Object.keys(m.preferences).length, 0);
    const totalInterests = memories.reduce((sum, m) => sum + Object.keys(m.interests).length, 0);
    const totalFollowedTopics = memories.reduce((sum, m) => sum + m.followedTopics.length, 0);

    const avgPreferencesPerUser =
      memories.length > 0 ? Math.round((totalPreferences / memories.length) * 100) / 100 : 0;
    const avgInterestsPerUser =
      memories.length > 0 ? Math.round((totalInterests / memories.length) * 100) / 100 : 0;

    return {
      totalUsers: memories.length,
      totalPreferences,
      totalInterests,
      totalFollowedTopics,
      avgPreferencesPerUser,
      avgInterestsPerUser,
    };
  }
}

// Export factory function
export function createLongTermMemoryService(): LongTermMemoryService {
  return new LongTermMemoryService();
}
