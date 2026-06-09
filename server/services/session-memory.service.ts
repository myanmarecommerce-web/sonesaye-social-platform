/**
 * Session Memory Service
 *
 * Manages short-term memory for current session.
 */

export interface SessionMemory {
  sessionId: string;
  userId: string;
  currentTopic: string | null;
  recentlyViewed: string[];
  currentRecommendationFlow: string | null;
  contextData: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

/**
 * Session Memory Service
 */
export class SessionMemoryService {
  private memories: Map<string, SessionMemory> = new Map();
  private sessionTTL: number = 60 * 60 * 1000; // 1 hour
  private maxRecentlyViewed: number = 20;

  /**
   * Create session memory
   */
  createSessionMemory(userId: string, sessionId: string): SessionMemory {
    const memory: SessionMemory = {
      sessionId,
      userId,
      currentTopic: null,
      recentlyViewed: [],
      currentRecommendationFlow: null,
      contextData: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: Date.now() + this.sessionTTL,
    };

    this.memories.set(sessionId, memory);
    return memory;
  }

  /**
   * Get session memory
   */
  getMemory(sessionId: string): SessionMemory | null {
    const memory = this.memories.get(sessionId);

    if (!memory) return null;

    // Check if expired
    if (memory.expiresAt < Date.now()) {
      this.memories.delete(sessionId);
      return null;
    }

    return memory;
  }

  /**
   * Set current topic
   */
  setCurrentTopic(sessionId: string, topic: string): SessionMemory | null {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    memory.currentTopic = topic;
    memory.updatedAt = Date.now();
    memory.expiresAt = Date.now() + this.sessionTTL;

    return memory;
  }

  /**
   * Add recently viewed item
   */
  addRecentlyViewed(sessionId: string, itemId: string): SessionMemory | null {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    // Remove if already exists
    memory.recentlyViewed = memory.recentlyViewed.filter((id) => id !== itemId);

    // Add to front
    memory.recentlyViewed.unshift(itemId);

    // Maintain limit
    if (memory.recentlyViewed.length > this.maxRecentlyViewed) {
      memory.recentlyViewed.pop();
    }

    memory.updatedAt = Date.now();
    memory.expiresAt = Date.now() + this.sessionTTL;

    return memory;
  }

  /**
   * Get recently viewed items
   */
  getRecentlyViewed(sessionId: string, limit: number = 10): string[] {
    const memory = this.getMemory(sessionId);
    if (!memory) return [];

    return memory.recentlyViewed.slice(0, limit);
  }

  /**
   * Set recommendation flow
   */
  setRecommendationFlow(sessionId: string, flow: string): SessionMemory | null {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    memory.currentRecommendationFlow = flow;
    memory.updatedAt = Date.now();
    memory.expiresAt = Date.now() + this.sessionTTL;

    return memory;
  }

  /**
   * Set context data
   */
  setContextData(sessionId: string, key: string, value: unknown): SessionMemory | null {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    memory.contextData[key] = value;
    memory.updatedAt = Date.now();
    memory.expiresAt = Date.now() + this.sessionTTL;

    return memory;
  }

  /**
   * Get context data
   */
  getContextData(sessionId: string, key: string): unknown {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    return memory.contextData[key];
  }

  /**
   * Clear session memory
   */
  clearMemory(sessionId: string): boolean {
    return this.memories.delete(sessionId);
  }

  /**
   * Get session summary
   */
  getSummary(sessionId: string): {
    currentTopic: string | null;
    recentlyViewedCount: number;
    currentRecommendationFlow: string | null;
    contextDataKeys: string[];
    duration: number;
  } | null {
    const memory = this.getMemory(sessionId);
    if (!memory) return null;

    return {
      currentTopic: memory.currentTopic,
      recentlyViewedCount: memory.recentlyViewed.length,
      currentRecommendationFlow: memory.currentRecommendationFlow,
      contextDataKeys: Object.keys(memory.contextData),
      duration: Date.now() - memory.createdAt,
    };
  }

  /**
   * Clean expired sessions
   */
  cleanExpired(): number {
    let count = 0;
    const now = Date.now();

    for (const [sessionId, memory] of this.memories.entries()) {
      if (memory.expiresAt < now) {
        this.memories.delete(sessionId);
        count++;
      }
    }

    return count;
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalSessions: number;
    totalRecentlyViewed: number;
    avgRecentlyViewedPerSession: number;
    avgContextDataSize: number;
  } {
    const memories = Array.from(this.memories.values());
    const totalRecentlyViewed = memories.reduce((sum, m) => sum + m.recentlyViewed.length, 0);
    const avgRecentlyViewedPerSession =
      memories.length > 0 ? Math.round((totalRecentlyViewed / memories.length) * 100) / 100 : 0;

    const totalContextDataSize = memories.reduce((sum, m) => sum + Object.keys(m.contextData).length, 0);
    const avgContextDataSize =
      memories.length > 0 ? Math.round((totalContextDataSize / memories.length) * 100) / 100 : 0;

    return {
      totalSessions: memories.length,
      totalRecentlyViewed,
      avgRecentlyViewedPerSession,
      avgContextDataSize,
    };
  }

  /**
   * Set session TTL
   */
  setSessionTTL(ttl: number): void {
    this.sessionTTL = ttl;
  }
}

// Export factory function
export function createSessionMemoryService(): SessionMemoryService {
  return new SessionMemoryService();
}
