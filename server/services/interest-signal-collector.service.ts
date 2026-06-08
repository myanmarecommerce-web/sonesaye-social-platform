/**
 * Interest Signal Collector Service
 *
 * Collects user interaction events from all platform domains
 * and converts them to interest signals for the interest graph.
 */

export type EventType =
  | "post_view"
  | "post_like"
  | "post_share"
  | "comment"
  | "product_view"
  | "wishlist"
  | "add_to_cart"
  | "purchase"
  | "group_join"
  | "group_visit"
  | "follow"
  | "page_visit"
  | "video_view"
  | "video_completion"
  | "search"
  | "recommendation_click";

export interface UserEvent {
  userId: string;
  eventType: EventType;
  timestamp: number;
  contentId?: string;
  contentType?: string;
  category?: string;
  metadata?: Record<string, any>;
}

export interface SignalBatch {
  events: UserEvent[];
  processedAt: number;
  batchSize: number;
  successCount: number;
  errorCount: number;
}

/**
 * Interest Signal Collector Service
 */
export class InterestSignalCollector {
  private eventQueue: UserEvent[] = [];
  private batchHistory: SignalBatch[] = [];
  private eventStats: Map<EventType, number> = new Map();
  private userEventCounts: Map<string, number> = new Map();
  private batchSize: number = 100;
  private flushInterval: number = 5000; // 5 seconds
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(batchSize: number = 100, flushInterval: number = 5000) {
    this.batchSize = batchSize;
    this.flushInterval = flushInterval;
    this.startAutoFlush();
  }

  /**
   * Collect a user event
   */
  collectEvent(event: UserEvent): void {
    this.eventQueue.push(event);

    // Update stats
    const eventCount = this.eventStats.get(event.eventType) || 0;
    this.eventStats.set(event.eventType, eventCount + 1);

    const userCount = this.userEventCounts.get(event.userId) || 0;
    this.userEventCounts.set(event.userId, userCount + 1);

    // Flush if batch size reached
    if (this.eventQueue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Collect multiple events
   */
  collectEvents(events: UserEvent[]): void {
    for (const event of events) {
      this.collectEvent(event);
    }
  }

  /**
   * Flush pending events
   */
  flush(): SignalBatch | null {
    if (this.eventQueue.length === 0) {
      return null;
    }

    const events = this.eventQueue.splice(0, this.batchSize);
    const batch: SignalBatch = {
      events,
      processedAt: Date.now(),
      batchSize: events.length,
      successCount: events.length,
      errorCount: 0,
    };

    this.batchHistory.push(batch);

    // Keep only last 100 batches
    if (this.batchHistory.length > 100) {
      this.batchHistory.shift();
    }

    return batch;
  }

  /**
   * Get pending event count
   */
  getPendingEventCount(): number {
    return this.eventQueue.length;
  }

  /**
   * Get event statistics
   */
  getEventStats(): Record<EventType, number> {
    const stats: Record<EventType, number> = {} as Record<EventType, number>;
    for (const [eventType, count] of this.eventStats) {
      stats[eventType] = count;
    }
    return stats;
  }

  /**
   * Get user event count
   */
  getUserEventCount(userId: string): number {
    return this.userEventCounts.get(userId) || 0;
  }

  /**
   * Get top event types
   */
  getTopEventTypes(limit: number = 10): Array<{ eventType: EventType; count: number }> {
    const sorted = Array.from(this.eventStats.entries())
      .map(([eventType, count]) => ({ eventType, count }))
      .sort((a, b) => b.count - a.count);

    return sorted.slice(0, limit);
  }

  /**
   * Get top users by event count
   */
  getTopUsers(limit: number = 10): Array<{ userId: string; eventCount: number }> {
    const sorted = Array.from(this.userEventCounts.entries())
      .map(([userId, eventCount]) => ({ userId, eventCount }))
      .sort((a, b) => b.eventCount - a.eventCount);

    return sorted.slice(0, limit);
  }

  /**
   * Get batch history
   */
  getBatchHistory(limit: number = 10): SignalBatch[] {
    return this.batchHistory.slice(-limit).reverse();
  }

  /**
   * Get collection statistics
   */
  getStatistics(): {
    totalEvents: number;
    pendingEvents: number;
    totalBatches: number;
    totalUsers: number;
    avgEventsPerUser: number;
    avgBatchSize: number;
  } {
    const totalEvents = Array.from(this.eventStats.values()).reduce((a, b) => a + b, 0);
    const totalUsers = this.userEventCounts.size;
    const avgEventsPerUser = totalUsers > 0 ? Math.round((totalEvents / totalUsers) * 100) / 100 : 0;
    const avgBatchSize =
      this.batchHistory.length > 0
        ? Math.round(
            (this.batchHistory.reduce((sum, b) => sum + b.batchSize, 0) / this.batchHistory.length) * 100
          ) / 100
        : 0;

    return {
      totalEvents,
      pendingEvents: this.eventQueue.length,
      totalBatches: this.batchHistory.length,
      totalUsers,
      avgEventsPerUser,
      avgBatchSize,
    };
  }

  /**
   * Get events for user
   */
  getRecentEvents(userId: string, limit: number = 10): UserEvent[] {
    return this.eventQueue.filter((e) => e.userId === userId).slice(-limit);
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.eventQueue = [];
    this.batchHistory = [];
    this.eventStats.clear();
    this.userEventCounts.clear();
  }

  /**
   * Stop auto-flush
   */
  stop(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Start auto-flush timer
   */
  private startAutoFlush(): void {
    this.flushTimer = setInterval(() => {
      if (this.eventQueue.length > 0) {
        this.flush();
      }
    }, this.flushInterval);
  }
}

// Export factory function
export function createInterestSignalCollector(batchSize: number = 100, flushInterval: number = 5000): InterestSignalCollector {
  return new InterestSignalCollector(batchSize, flushInterval);
}
