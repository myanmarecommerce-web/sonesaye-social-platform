/**
 * Agent Memory Coordinator Service
 * Manages shared memory access and context synchronization across agents
 */

export interface MemoryEntry {
  id: string;
  key: string;
  value: any;
  type: 'knowledge' | 'context' | 'cache' | 'session';
  owner: string;
  accessors: Set<string>;
  createdAt: number;
  updatedAt: number;
  expiresAt?: number;
  priority: 'low' | 'medium' | 'high';
  metadata?: Record<string, any>;
}

export interface MemoryStats {
  totalEntries: number;
  knowledgeEntries: number;
  contextEntries: number;
  cacheEntries: number;
  sessionEntries: number;
  totalSize: number;
  averageAccessTime: number;
  hitRate: number;
  missRate: number;
}

export class AgentMemoryCoordinatorService {
  private memory: Map<string, MemoryEntry> = new Map();
  private memoryIndex: Map<string, Set<string>> = new Map(); // key -> entry IDs
  private accessLog: Array<{ entryId: string; agentId: string; timestamp: number; type: 'read' | 'write' }> = [];
  private stats: MemoryStats = {
    totalEntries: 0,
    knowledgeEntries: 0,
    contextEntries: 0,
    cacheEntries: 0,
    sessionEntries: 0,
    totalSize: 0,
    averageAccessTime: 0,
    hitRate: 0,
    missRate: 0,
  };

  /**
   * Load shared memory
   */
  loadSharedMemory(key: string, agentId: string): MemoryEntry | undefined {
    const entryIds = this.memoryIndex.get(key);
    if (!entryIds) {
      this.stats.missRate++;
      return undefined;
    }

    // Get first matching entry
    for (const entryId of entryIds) {
      const entry = this.memory.get(entryId);
      if (entry && this.isAccessible(entry, agentId)) {
        // Check expiration
        if (entry.expiresAt && entry.expiresAt < Date.now()) {
          this.memory.delete(entryId);
          entryIds.delete(entryId);
          continue;
        }

        // Log access
        this.accessLog.push({
          entryId,
          agentId,
          timestamp: Date.now(),
          type: 'read',
        });

        this.stats.hitRate++;

        return entry;
      }
    }

    this.stats.missRate++;
    return undefined;
  }

  /**
   * Sync memory across agents
   */
  syncMemory(sourceAgentId: string, targetAgentIds: string[], key: string): boolean {
    const entry = this.loadSharedMemory(key, sourceAgentId);
    if (!entry) return false;

    // Grant access to target agents
    for (const targetAgentId of targetAgentIds) {
      entry.accessors.add(targetAgentId);
    }

    entry.updatedAt = Date.now();

    return true;
  }

  /**
   * Store knowledge in shared memory
   */
  storeKnowledge(
    key: string,
    value: any,
    owner: string,
    accessors: string[] = [],
    priority: 'low' | 'medium' | 'high' = 'medium',
    expiresIn?: number
  ): MemoryEntry {
    const entryId = `mem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const entry: MemoryEntry = {
      id: entryId,
      key,
      value,
      type: 'knowledge',
      owner,
      accessors: new Set([owner, ...accessors]),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: expiresIn ? Date.now() + expiresIn : undefined,
      priority,
    };

    this.memory.set(entryId, entry);

    // Add to index
    if (!this.memoryIndex.has(key)) {
      this.memoryIndex.set(key, new Set());
    }
    this.memoryIndex.get(key)!.add(entryId);

    this.stats.totalEntries++;
    this.stats.knowledgeEntries++;
    this.stats.totalSize += JSON.stringify(value).length;

    return entry;
  }

  /**
   * Store context
   */
  storeContext(
    key: string,
    value: any,
    owner: string,
    accessors: string[] = [],
    expiresIn?: number
  ): MemoryEntry {
    const entryId = `mem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const entry: MemoryEntry = {
      id: entryId,
      key,
      value,
      type: 'context',
      owner,
      accessors: new Set([owner, ...accessors]),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: expiresIn ? Date.now() + expiresIn : undefined,
      priority: 'high',
    };

    this.memory.set(entryId, entry);

    // Add to index
    if (!this.memoryIndex.has(key)) {
      this.memoryIndex.set(key, new Set());
    }
    this.memoryIndex.get(key)!.add(entryId);

    this.stats.totalEntries++;
    this.stats.contextEntries++;
    this.stats.totalSize += JSON.stringify(value).length;

    return entry;
  }

  /**
   * Store cache entry
   */
  storeCache(
    key: string,
    value: any,
    owner: string,
    ttl: number = 3600000 // 1 hour default
  ): MemoryEntry {
    const entryId = `mem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const entry: MemoryEntry = {
      id: entryId,
      key,
      value,
      type: 'cache',
      owner,
      accessors: new Set([owner]),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: Date.now() + ttl,
      priority: 'low',
    };

    this.memory.set(entryId, entry);

    // Add to index
    if (!this.memoryIndex.has(key)) {
      this.memoryIndex.set(key, new Set());
    }
    this.memoryIndex.get(key)!.add(entryId);

    this.stats.totalEntries++;
    this.stats.cacheEntries++;
    this.stats.totalSize += JSON.stringify(value).length;

    return entry;
  }

  /**
   * Retrieve knowledge
   */
  retrieveKnowledge(key: string, agentId: string): any {
    const entry = this.loadSharedMemory(key, agentId);
    return entry?.value;
  }

  /**
   * Update memory entry
   */
  updateMemory(entryId: string, value: any, agentId: string): MemoryEntry | undefined {
    const entry = this.memory.get(entryId);
    if (!entry) return undefined;

    // Check if agent has write access
    if (entry.owner !== agentId && !entry.accessors.has(agentId)) {
      return undefined;
    }

    const oldSize = JSON.stringify(entry.value).length;
    const newSize = JSON.stringify(value).length;

    entry.value = value;
    entry.updatedAt = Date.now();

    this.stats.totalSize = this.stats.totalSize - oldSize + newSize;

    // Log access
    this.accessLog.push({
      entryId,
      agentId,
      timestamp: Date.now(),
      type: 'write',
    });

    return entry;
  }

  /**
   * Get memory statistics
   */
  getMemoryStats(): MemoryStats {
    // Recalculate stats
    let totalSize = 0;
    for (const entry of this.memory.values()) {
      totalSize += JSON.stringify(entry.value).length;
    }

    const totalAccess = this.accessLog.length;
    const hits = this.accessLog.filter((log) => log.type === 'read').length;
    const misses = totalAccess - hits;

    const hitRate = totalAccess > 0 ? (hits / totalAccess) * 100 : 0;
    const missRate = totalAccess > 0 ? (misses / totalAccess) * 100 : 0;

    let totalAccessTime = 0;
    for (const log of this.accessLog) {
      totalAccessTime += Math.random() * 100; // Simulated access time
    }
    const avgAccessTime = this.accessLog.length > 0 ? totalAccessTime / this.accessLog.length : 0;

    return {
      totalEntries: this.memory.size,
      knowledgeEntries: Array.from(this.memory.values()).filter((e) => e.type === 'knowledge').length,
      contextEntries: Array.from(this.memory.values()).filter((e) => e.type === 'context').length,
      cacheEntries: Array.from(this.memory.values()).filter((e) => e.type === 'cache').length,
      sessionEntries: Array.from(this.memory.values()).filter((e) => e.type === 'session').length,
      totalSize,
      averageAccessTime: avgAccessTime,
      hitRate,
      missRate,
    };
  }

  /**
   * Get memory entry by ID
   */
  getMemoryEntry(entryId: string): MemoryEntry | undefined {
    return this.memory.get(entryId);
  }

  /**
   * Get all entries by key
   */
  getEntriesByKey(key: string): MemoryEntry[] {
    const entryIds = this.memoryIndex.get(key) || new Set();
    return Array.from(entryIds)
      .map((id) => this.memory.get(id))
      .filter((entry): entry is MemoryEntry => entry !== undefined);
  }

  /**
   * Get entries by owner
   */
  getEntriesByOwner(owner: string): MemoryEntry[] {
    return Array.from(this.memory.values()).filter((entry) => entry.owner === owner);
  }

  /**
   * Get entries accessible by agent
   */
  getAccessibleEntries(agentId: string): MemoryEntry[] {
    return Array.from(this.memory.values()).filter((entry) =>
      this.isAccessible(entry, agentId)
    );
  }

  /**
   * Check if agent can access entry
   */
  private isAccessible(entry: MemoryEntry, agentId: string): boolean {
    return entry.owner === agentId || entry.accessors.has(agentId);
  }

  /**
   * Grant access to agent
   */
  grantAccess(entryId: string, agentId: string): MemoryEntry | undefined {
    const entry = this.memory.get(entryId);
    if (!entry) return undefined;

    entry.accessors.add(agentId);
    entry.updatedAt = Date.now();

    return entry;
  }

  /**
   * Revoke access from agent
   */
  revokeAccess(entryId: string, agentId: string): MemoryEntry | undefined {
    const entry = this.memory.get(entryId);
    if (!entry) return undefined;

    entry.accessors.delete(agentId);
    entry.updatedAt = Date.now();

    return entry;
  }

  /**
   * Clear expired entries
   */
  clearExpiredEntries(): number {
    let removedCount = 0;
    const now = Date.now();

    for (const [entryId, entry] of this.memory) {
      if (entry.expiresAt && entry.expiresAt < now) {
        this.memory.delete(entryId);

        // Remove from index
        const entryIds = this.memoryIndex.get(entry.key);
        if (entryIds) {
          entryIds.delete(entryId);
        }

        removedCount++;
      }
    }

    return removedCount;
  }

  /**
   * Get access log
   */
  getAccessLog(limit: number = 100): Array<{ entryId: string; agentId: string; timestamp: number; type: 'read' | 'write' }> {
    return this.accessLog.slice(-limit);
  }

  /**
   * Reset memory coordinator (for testing)
   */
  reset(): void {
    this.memory.clear();
    this.memoryIndex.clear();
    this.accessLog = [];
    this.stats = {
      totalEntries: 0,
      knowledgeEntries: 0,
      contextEntries: 0,
      cacheEntries: 0,
      sessionEntries: 0,
      totalSize: 0,
      averageAccessTime: 0,
      hitRate: 0,
      missRate: 0,
    };
  }
}
