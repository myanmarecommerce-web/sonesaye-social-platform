/**
 * AI Chat Memory Bridge
 * Connects chat, memory, context, and reasoning systems
 */

export interface MemoryEntry {
  id: string;
  userId: string;
  key: string;
  value: any;
  timestamp: number;
  expiresAt?: number;
  category: string;
}

export interface ConversationMemory {
  conversationId: string;
  userId: string;
  shortTermMemory: MemoryEntry[];
  longTermMemory: MemoryEntry[];
  contextSummary: string;
  lastUpdated: number;
}

export interface ContextSnapshot {
  conversationId: string;
  userId: string;
  currentTopic: string;
  previousTopics: string[];
  userPreferences: Record<string, any>;
  conversationHistory: string;
  timestamp: number;
}

export class AIChatMemoryBridge {
  private memoryStore: Map<string, ConversationMemory> = new Map();
  private contextSnapshots: Map<string, ContextSnapshot> = new Map();
  private userMemory: Map<string, MemoryEntry[]> = new Map();
  private memoryIdCounter: number = 0;
  private maxShortTermMemory: number = 100;
  private maxLongTermMemory: number = 1000;
  private shortTermRetentionMs: number = 3600000; // 1 hour
  private longTermRetentionMs: number = 2592000000; // 30 days

  /**
   * Load context for a conversation
   */
  loadContext(conversationId: string, userId: string): ConversationMemory {
    let memory = this.memoryStore.get(conversationId);

    if (!memory) {
      memory = {
        conversationId,
        userId,
        shortTermMemory: [],
        longTermMemory: [],
        contextSummary: '',
        lastUpdated: Date.now(),
      };
      this.memoryStore.set(conversationId, memory);
    }

    // Load user-level memory
    const userMem = this.userMemory.get(userId) || [];
    this.userMemory.set(userId, userMem);

    return { ...memory };
  }

  /**
   * Save context for a conversation
   */
  saveContext(conversationId: string, userId: string, context: Partial<ConversationMemory>): ConversationMemory {
    let memory = this.memoryStore.get(conversationId);

    if (!memory) {
      memory = {
        conversationId,
        userId,
        shortTermMemory: [],
        longTermMemory: [],
        contextSummary: '',
        lastUpdated: Date.now(),
      };
    }

    if (context.shortTermMemory) {
      memory.shortTermMemory = context.shortTermMemory.slice(-this.maxShortTermMemory);
    }

    if (context.longTermMemory) {
      memory.longTermMemory = context.longTermMemory.slice(-this.maxLongTermMemory);
    }

    if (context.contextSummary) {
      memory.contextSummary = context.contextSummary;
    }

    memory.lastUpdated = Date.now();
    this.memoryStore.set(conversationId, memory);

    return { ...memory };
  }

  /**
   * Store a memory entry
   */
  storeMemory(
    userId: string,
    key: string,
    value: any,
    category: string = 'general',
    isLongTerm: boolean = false
  ): MemoryEntry {
    const memoryId = `mem-${++this.memoryIdCounter}`;
    const entry: MemoryEntry = {
      id: memoryId,
      userId,
      key,
      value,
      timestamp: Date.now(),
      category,
      expiresAt: isLongTerm ? Date.now() + this.longTermRetentionMs : Date.now() + this.shortTermRetentionMs,
    };

    const userMem = this.userMemory.get(userId) || [];
    userMem.push(entry);

    // Limit memory size
    if (userMem.length > this.maxLongTermMemory) {
      userMem.shift();
    }

    this.userMemory.set(userId, userMem);
    return entry;
  }

  /**
   * Retrieve a memory entry
   */
  retrieveMemory(userId: string, key: string): MemoryEntry | undefined {
    const userMem = this.userMemory.get(userId) || [];

    // Find most recent entry with matching key
    for (let i = userMem.length - 1; i >= 0; i--) {
      const entry = userMem[i];
      if (entry.key === key && (!entry.expiresAt || entry.expiresAt > Date.now())) {
        return entry;
      }
    }

    return undefined;
  }

  /**
   * Retrieve all memories for a user in a category
   */
  retrieveMemoriesByCategory(userId: string, category: string): MemoryEntry[] {
    const userMem = this.userMemory.get(userId) || [];
    return userMem.filter(
      (entry) =>
        entry.category === category &&
        (!entry.expiresAt || entry.expiresAt > Date.now())
    );
  }

  /**
   * Sync memory with conversation
   */
  syncMemory(conversationId: string, userId: string, updates: Record<string, any>): void {
    const memory = this.loadContext(conversationId, userId);

    // Store each update
    for (const [key, value] of Object.entries(updates)) {
      this.storeMemory(userId, key, value, 'conversation', false);

      // Also add to short-term memory
      memory.shortTermMemory.push({
        id: `mem-${++this.memoryIdCounter}`,
        userId,
        key,
        value,
        timestamp: Date.now(),
        category: 'conversation',
      });
    }

    this.saveContext(conversationId, userId, memory);
  }

  /**
   * Clear context for a conversation
   */
  clearContext(conversationId: string): boolean {
    this.memoryStore.delete(conversationId);
    this.contextSnapshots.delete(conversationId);
    return true;
  }

  /**
   * Clear all memory for a user
   */
  clearUserMemory(userId: string): boolean {
    this.userMemory.delete(userId);

    // Also clear conversation memories for this user
    for (const [convId, memory] of this.memoryStore) {
      if (memory.userId === userId) {
        this.memoryStore.delete(convId);
      }
    }

    return true;
  }

  /**
   * Create a context snapshot
   */
  createSnapshot(
    conversationId: string,
    userId: string,
    currentTopic: string,
    userPreferences: Record<string, any>,
    conversationHistory: string
  ): ContextSnapshot {
    const snapshot: ContextSnapshot = {
      conversationId,
      userId,
      currentTopic,
      previousTopics: [],
      userPreferences,
      conversationHistory,
      timestamp: Date.now(),
    };

    this.contextSnapshots.set(conversationId, snapshot);
    return snapshot;
  }

  /**
   * Get context snapshot
   */
  getSnapshot(conversationId: string): ContextSnapshot | undefined {
    return this.contextSnapshots.get(conversationId);
  }

  /**
   * Get memory statistics
   */
  getMemoryStats(userId: string): {
    totalMemories: number;
    shortTermCount: number;
    longTermCount: number;
    categories: Record<string, number>;
    storageSize: number;
  } {
    const userMem = this.userMemory.get(userId) || [];
    const now = Date.now();

    const shortTermCount = userMem.filter(
      (m) => !m.expiresAt || m.expiresAt <= now + this.shortTermRetentionMs
    ).length;

    const longTermCount = userMem.filter(
      (m) => m.expiresAt && m.expiresAt > now + this.shortTermRetentionMs
    ).length;

    const categories: Record<string, number> = {};
    for (const entry of userMem) {
      categories[entry.category] = (categories[entry.category] || 0) + 1;
    }

    // Estimate storage size (simplified)
    const storageSize = userMem.reduce((sum, m) => sum + JSON.stringify(m).length, 0);

    return {
      totalMemories: userMem.length,
      shortTermCount,
      longTermCount,
      categories,
      storageSize,
    };
  }

  /**
   * Get all memories for a user
   */
  getAllMemories(userId: string): MemoryEntry[] {
    return this.userMemory.get(userId) || [];
  }

  /**
   * Update memory entry
   */
  updateMemory(userId: string, key: string, newValue: any): MemoryEntry | undefined {
    const userMem = this.userMemory.get(userId) || [];

    // Find and update the most recent entry
    for (let i = userMem.length - 1; i >= 0; i--) {
      if (userMem[i].key === key) {
        userMem[i].value = newValue;
        userMem[i].timestamp = Date.now();
        return userMem[i];
      }
    }

    return undefined;
  }

  /**
   * Delete memory entry
   */
  deleteMemory(userId: string, key: string): boolean {
    const userMem = this.userMemory.get(userId) || [];

    const index = userMem.findIndex((m) => m.key === key);
    if (index !== -1) {
      userMem.splice(index, 1);
      return true;
    }

    return false;
  }

  /**
   * Cleanup expired memories
   */
  cleanupExpiredMemories(userId: string): number {
    const userMem = this.userMemory.get(userId) || [];
    const now = Date.now();

    const beforeCount = userMem.length;
    const filtered = userMem.filter((m) => !m.expiresAt || m.expiresAt > now);

    this.userMemory.set(userId, filtered);
    return beforeCount - filtered.length;
  }

  /**
   * Get conversation memory summary
   */
  getConversationMemorySummary(conversationId: string): {
    conversationId: string;
    shortTermMemoryCount: number;
    longTermMemoryCount: number;
    contextSummary: string;
    lastUpdated: number;
  } | null {
    const memory = this.memoryStore.get(conversationId);
    if (!memory) return null;

    return {
      conversationId: memory.conversationId,
      shortTermMemoryCount: memory.shortTermMemory.length,
      longTermMemoryCount: memory.longTermMemory.length,
      contextSummary: memory.contextSummary,
      lastUpdated: memory.lastUpdated,
    };
  }

  /**
   * Reset all memory
   */
  reset(): void {
    this.memoryStore.clear();
    this.contextSnapshots.clear();
    this.userMemory.clear();
    this.memoryIdCounter = 0;
  }
}
