/**
 * Index Worker Service
 * 
 * Handles real-time search index updates through event-driven architecture
 * Supports:
 * - Post created/updated/deleted
 * - Product created/updated/deleted
 * - User profile updated
 * - Group created/updated
 * - Page created/updated
 * - Video created/updated
 * - Arts & Culture content created/updated
 */

import { searchIndexService } from './search-index.service';
import { cacheService } from '../_core/cache-service';

export type IndexEventType =
  | 'post.created'
  | 'post.updated'
  | 'post.deleted'
  | 'product.created'
  | 'product.updated'
  | 'product.deleted'
  | 'user.updated'
  | 'group.created'
  | 'group.updated'
  | 'group.deleted'
  | 'page.created'
  | 'page.updated'
  | 'page.deleted'
  | 'video.created'
  | 'video.updated'
  | 'video.deleted'
  | 'arts.created'
  | 'arts.updated'
  | 'arts.deleted';

export interface IndexEvent {
  type: IndexEventType;
  id: string;
  data: Record<string, any>;
  timestamp: number;
  userId?: string;
  retryCount?: number;
  maxRetries?: number;
}

export interface IndexWorkerStats {
  eventsProcessed: number;
  eventsQueued: number;
  lastProcessedTime: number;
  averageProcessingTime: number;
  errors: number;
  retries: number;
  lastError?: string;
  lastErrorTime?: number;
}

/**
 * Index Worker Service
 * Processes events and updates search indexes in real-time
 * Includes retry logic and safe failure handling
 */
export class IndexWorkerService {
  private eventQueue: IndexEvent[] = [];
  private failedEventQueue: IndexEvent[] = [];
  private isProcessing = false;
  private stats: IndexWorkerStats = {
    eventsProcessed: 0,
    eventsQueued: 0,
    lastProcessedTime: 0,
    averageProcessingTime: 0,
    errors: 0,
    retries: 0,
  };

  private processingTimes: number[] = [];
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY_MS = 1000;
  private readonly FAILED_EVENT_CLEANUP_INTERVAL = 60000; // 1 minute

  constructor() {
    // Start processing queue
    this.startProcessing();
    // Start failed event cleanup
    this.startFailedEventCleanup();
  }

  /**
   * Queue an index event for processing
   */
  async queueEvent(event: IndexEvent): Promise<void> {
    const eventWithDefaults: IndexEvent = {
      ...event,
      retryCount: event.retryCount || 0,
      maxRetries: event.maxRetries || this.MAX_RETRIES,
    };

    this.eventQueue.push(eventWithDefaults);
    this.stats.eventsQueued = this.eventQueue.length;

    // Process immediately if queue is small
    if (this.eventQueue.length <= 5) {
      this.processQueue();
    }
  }

  /**
   * Batch queue events
   */
  async queueEvents(events: IndexEvent[]): Promise<void> {
    const eventsWithDefaults = events.map((event) => ({
      ...event,
      retryCount: event.retryCount || 0,
      maxRetries: event.maxRetries || this.MAX_RETRIES,
    }));

    this.eventQueue.push(...eventsWithDefaults);
    this.stats.eventsQueued = this.eventQueue.length;
    this.processQueue();
  }

  /**
   * Start processing queue on interval
   */
  private startProcessing(): void {
    setInterval(() => {
      if (this.eventQueue.length > 0 && !this.isProcessing) {
        this.processQueue();
      }
    }, 1000); // Process every 1 second
  }

  /**
   * Start failed event cleanup
   */
  private startFailedEventCleanup(): void {
    setInterval(() => {
      if (this.failedEventQueue.length > 0) {
        console.log(`[IndexWorker] Cleaning up ${this.failedEventQueue.length} permanently failed events`);
        this.failedEventQueue = [];
      }
    }, this.FAILED_EVENT_CLEANUP_INTERVAL);
  }

  /**
   * Process queued events with retry logic
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.eventQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    try {
      // Process events in batches
      const batchSize = 10;
      while (this.eventQueue.length > 0) {
        const batch = this.eventQueue.splice(0, batchSize);
        const startTime = Date.now();

        for (const event of batch) {
          try {
            await this.processEventWithRetry(event);
            this.stats.eventsProcessed++;
          } catch (error) {
            // Event failed after all retries
            this.stats.errors++;
            this.stats.lastError = error instanceof Error ? error.message : String(error);
            this.stats.lastErrorTime = Date.now();

            console.error(`[IndexWorker] Event ${event.type} (${event.id}) failed permanently:`, error);

            // Move to failed queue for later analysis
            this.failedEventQueue.push(event);
          }
        }

        const processingTime = Date.now() - startTime;
        this.processingTimes.push(processingTime);
        this.stats.lastProcessedTime = processingTime;

        // Keep only last 100 processing times for average calculation
        if (this.processingTimes.length > 100) {
          this.processingTimes.shift();
        }

        this.stats.averageProcessingTime =
          this.processingTimes.reduce((a, b) => a + b, 0) / this.processingTimes.length;

        this.stats.eventsQueued = this.eventQueue.length;
      }
    } catch (error) {
      console.error('[IndexWorker] Critical error in processQueue:', error);
      this.stats.errors++;
      this.stats.lastError = error instanceof Error ? error.message : String(error);
      this.stats.lastErrorTime = Date.now();
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process event with retry logic
   */
  private async processEventWithRetry(event: IndexEvent): Promise<void> {
    const maxRetries = event.maxRetries || this.MAX_RETRIES;

    while ((event.retryCount || 0) < maxRetries) {
      try {
        await this.processEvent(event);
        return; // Success
      } catch (error) {
        event.retryCount = (event.retryCount || 0) + 1;
        this.stats.retries++;

        if (event.retryCount >= maxRetries) {
          // Final attempt failed
          throw error;
        }

        // Wait before retry
        console.warn(
          `[IndexWorker] Retrying event ${event.type} (${event.id}) - attempt ${event.retryCount}/${maxRetries}`,
        );
        await this.delay(this.RETRY_DELAY_MS);
      }
    }
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Process individual event
   */
  private async processEvent(event: IndexEvent): Promise<void> {
    const { type, id, data } = event;

    switch (type) {
      // Post events
      case 'post.created':
      case 'post.updated':
        await this.indexPost(id, data);
        await this.invalidatePostCache(id);
        break;

      case 'post.deleted':
        await this.removeFromIndex('posts', id);
        await this.invalidatePostCache(id);
        break;

      // Product events
      case 'product.created':
      case 'product.updated':
        await this.indexProduct(id, data);
        await this.invalidateProductCache(id);
        break;

      case 'product.deleted':
        await this.removeFromIndex('marketplace_products', id);
        await this.invalidateProductCache(id);
        break;

      // User events
      case 'user.updated':
        await this.indexUser(id, data);
        await this.invalidateUserCache(id);
        break;

      // Group events
      case 'group.created':
      case 'group.updated':
        await this.indexGroup(id, data);
        await this.invalidateGroupCache(id);
        break;

      case 'group.deleted':
        await this.removeFromIndex('groups', id);
        await this.invalidateGroupCache(id);
        break;

      // Page events
      case 'page.created':
      case 'page.updated':
        await this.indexPage(id, data);
        await this.invalidatePageCache(id);
        break;

      case 'page.deleted':
        await this.removeFromIndex('pages', id);
        await this.invalidatePageCache(id);
        break;

      // Video events
      case 'video.created':
      case 'video.updated':
        await this.indexVideo(id, data);
        await this.invalidateVideoCache(id);
        break;

      case 'video.deleted':
        await this.removeFromIndex('videos', id);
        await this.invalidateVideoCache(id);
        break;

      // Arts & Culture events
      case 'arts.created':
      case 'arts.updated':
        await this.indexArts(id, data);
        await this.invalidateArtsCache(id);
        break;

      case 'arts.deleted':
        await this.removeFromIndex('arts_culture', id);
        await this.invalidateArtsCache(id);
        break;

      default:
        console.warn(`[IndexWorker] Unknown event type: ${type}`);
    }
  }

  /**
   * Index post
   */
  private async indexPost(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'post',
        title: data.title || data.content?.substring(0, 100) || '',
        description: data.content || '',
        content: data.content || '',
        tags: data.tags || [],
        authorId: data.authorId || '',
        visibility: data.visibility || 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        scoreMetadata: {
          views: data.views || 0,
          likes: data.likes || 0,
          comments: data.comments || 0,
          shares: data.shares || 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing post ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index product
   */
  private async indexProduct(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'marketplace',
        title: data.name || '',
        description: data.description || '',
        content: data.description || '',
        tags: data.tags || [],
        authorId: data.sellerId || '',
        visibility: 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        category: data.category,
        price: data.price,
        scoreMetadata: {
          views: data.viewCount || 0,
          likes: 0,
          comments: data.reviewCount || 0,
          shares: 0,
          rating: data.averageRating || 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index user
   */
  private async indexUser(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'page',
        title: data.fullName || data.username || '',
        description: data.bio || '',
        content: data.bio || '',
        tags: data.interests || [],
        authorId: id,
        visibility: 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        scoreMetadata: {
          views: data.followerCount || 0,
          likes: 0,
          comments: 0,
          shares: 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing user ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index group
   */
  private async indexGroup(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'group',
        title: data.name || '',
        description: data.description || '',
        content: data.description || '',
        tags: data.tags || [],
        authorId: data.creatorId || '',
        visibility: 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        groupId: id,
        scoreMetadata: {
          views: data.memberCount || 0,
          likes: 0,
          comments: data.postCount || 0,
          shares: 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing group ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index page
   */
  private async indexPage(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'page',
        title: data.title || '',
        description: data.description || '',
        content: data.content || '',
        tags: data.tags || [],
        authorId: data.authorId || '',
        visibility: data.visibility || 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        pageId: id,
        scoreMetadata: {
          views: data.followerCount || 0,
          likes: 0,
          comments: 0,
          shares: 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing page ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index video
   */
  private async indexVideo(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'video',
        title: data.title || '',
        description: data.description || '',
        content: data.description || '',
        tags: data.tags || [],
        authorId: data.authorId || '',
        visibility: data.visibility || 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        duration: data.duration,
        scoreMetadata: {
          views: data.viewCount || 0,
          likes: data.likes || 0,
          comments: 0,
          shares: 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing video ${id}:`, error);
      throw error;
    }
  }

  /**
   * Index arts & culture content
   */
  private async indexArts(id: string, data: any): Promise<void> {
    try {
      searchIndexService.indexDocument({
        id,
        type: 'news',
        title: data.title || '',
        description: data.description || '',
        content: data.description || '',
        tags: data.tags || [],
        authorId: data.creatorId || '',
        visibility: 'public',
        createdAt: data.createdAt || Date.now(),
        updatedAt: Date.now(),
        category: data.category,
        scoreMetadata: {
          views: data.viewCount || 0,
          likes: data.likes || 0,
          comments: 0,
          shares: 0,
        },
      });
    } catch (error) {
      console.error(`[IndexWorker] Error indexing arts content ${id}:`, error);
      throw error;
    }
  }

  /**
   * Remove from index
   */
  private async removeFromIndex(type: string, id: string): Promise<void> {
    try {
      // Mark as deleted in cache
      await cacheService.set(`deleted:${type}:${id}`, true, 3600);
    } catch (error) {
      console.error(`[IndexWorker] Error removing from index ${type}:${id}:`, error);
      throw error;
    }
  }

  /**
   * Invalidate caches
   */
  private async invalidatePostCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`post:${id}`);
      await cacheService.deletePattern('feed:.*');
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating post cache ${id}:`, error);
      // Don't throw - cache invalidation is best-effort
    }
  }

  private async invalidateProductCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`product:${id}`);
      await cacheService.deletePattern('marketplace:.*');
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating product cache ${id}:`, error);
    }
  }

  private async invalidateUserCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`user:${id}`);
      await cacheService.delete(`profile:${id}`);
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating user cache ${id}:`, error);
    }
  }

  private async invalidateGroupCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`group:${id}`);
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating group cache ${id}:`, error);
    }
  }

  private async invalidatePageCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`page:${id}`);
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating page cache ${id}:`, error);
    }
  }

  private async invalidateVideoCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`video:${id}`);
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating video cache ${id}:`, error);
    }
  }

  private async invalidateArtsCache(id: string): Promise<void> {
    try {
      await cacheService.delete(`arts:${id}`);
      await cacheService.deletePattern('search:.*');
    } catch (error) {
      console.warn(`[IndexWorker] Error invalidating arts cache ${id}:`, error);
    }
  }

  /**
   * Get worker statistics
   */
  getStats(): IndexWorkerStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats = {
      eventsProcessed: 0,
      eventsQueued: 0,
      lastProcessedTime: 0,
      averageProcessingTime: 0,
      errors: 0,
      retries: 0,
    };
    this.processingTimes = [];
  }

  /**
   * Get queue size
   */
  getQueueSize(): number {
    return this.eventQueue.length;
  }

  /**
   * Get failed queue size
   */
  getFailedQueueSize(): number {
    return this.failedEventQueue.length;
  }

  /**
   * Get failed events (for debugging)
   */
  getFailedEvents(): IndexEvent[] {
    return [...this.failedEventQueue];
  }
}

// Export singleton instance
export const indexWorkerService = new IndexWorkerService();
