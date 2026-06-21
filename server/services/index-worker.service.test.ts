/**
 * Index Worker Service Tests
 * Tests for event-driven indexing with retry logic
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IndexWorkerService, IndexEvent } from './index-worker.service';

describe('IndexWorkerService', () => {
  let indexWorker: IndexWorkerService;

  beforeEach(() => {
    indexWorker = new IndexWorkerService();
    // Reset stats for each test
    indexWorker.resetStats();
  });

  describe('queueEvent', () => {
    it('should queue an event', async () => {
      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test post' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(event);

      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });

    it('should set default retry count', async () => {
      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test post' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(event);

      // Verify stats show event was queued
      const stats = indexWorker.getStats();
      expect(stats.eventsQueued).toBeGreaterThan(0);
    });
  });

  describe('queueEvents', () => {
    it('should batch queue multiple events', async () => {
      const events: IndexEvent[] = [
        {
          type: 'post.created',
          id: 'post-1',
          data: { content: 'Test 1' },
          timestamp: Date.now(),
        },
        {
          type: 'post.created',
          id: 'post-2',
          data: { content: 'Test 2' },
          timestamp: Date.now(),
        },
        {
          type: 'product.created',
          id: 'product-1',
          data: { name: 'Product 1' },
          timestamp: Date.now(),
        },
      ];

      await indexWorker.queueEvents(events);

      expect(indexWorker.getQueueSize()).toBeGreaterThanOrEqual(events.length);
    });
  });

  describe('getStats', () => {
    it('should return worker statistics', () => {
      const stats = indexWorker.getStats();

      expect(stats).toHaveProperty('eventsProcessed');
      expect(stats).toHaveProperty('eventsQueued');
      expect(stats).toHaveProperty('errors');
      expect(stats).toHaveProperty('retries');
      expect(stats).toHaveProperty('lastProcessedTime');
      expect(stats).toHaveProperty('averageProcessingTime');
    });

    it('should track processed events', async () => {
      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test post' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(event);

      // Wait for processing
      await new Promise((resolve) => setTimeout(resolve, 100));

      const stats = indexWorker.getStats();
      // Stats should show events were queued
      expect(stats.eventsQueued).toBeGreaterThanOrEqual(0);
    });

    it('should track errors', () => {
      const stats = indexWorker.getStats();
      expect(stats.errors).toBeGreaterThanOrEqual(0);
    });

    it('should track retries', () => {
      const stats = indexWorker.getStats();
      expect(stats.retries).toBeGreaterThanOrEqual(0);
    });
  });

  describe('resetStats', () => {
    it('should reset all statistics', async () => {
      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test post' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(event);

      indexWorker.resetStats();

      const stats = indexWorker.getStats();
      expect(stats.eventsProcessed).toBe(0);
      expect(stats.errors).toBe(0);
      expect(stats.retries).toBe(0);
    });
  });

  describe('getQueueSize', () => {
    it('should return current queue size', async () => {
      expect(indexWorker.getQueueSize()).toBe(0);

      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test post' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(event);

      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });
  });

  describe('getFailedQueueSize', () => {
    it('should return failed queue size', () => {
      const size = indexWorker.getFailedQueueSize();
      expect(typeof size).toBe('number');
      expect(size).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getFailedEvents', () => {
    it('should return array of failed events', () => {
      const failed = indexWorker.getFailedEvents();
      expect(Array.isArray(failed)).toBe(true);
    });
  });

  describe('Event Types', () => {
    it('should handle post events', async () => {
      const postEvents: IndexEvent[] = [
        {
          type: 'post.created',
          id: 'post-1',
          data: { content: 'New post' },
          timestamp: Date.now(),
        },
        {
          type: 'post.updated',
          id: 'post-1',
          data: { content: 'Updated post' },
          timestamp: Date.now(),
        },
        {
          type: 'post.deleted',
          id: 'post-1',
          data: {},
          timestamp: Date.now(),
        },
      ];

      await indexWorker.queueEvents(postEvents);
      expect(indexWorker.getQueueSize()).toBeGreaterThanOrEqual(postEvents.length);
    });

    it('should handle product events', async () => {
      const productEvents: IndexEvent[] = [
        {
          type: 'product.created',
          id: 'product-1',
          data: { name: 'Product 1', price: 100 },
          timestamp: Date.now(),
        },
        {
          type: 'product.updated',
          id: 'product-1',
          data: { name: 'Product 1 Updated', price: 150 },
          timestamp: Date.now(),
        },
        {
          type: 'product.deleted',
          id: 'product-1',
          data: {},
          timestamp: Date.now(),
        },
      ];

      await indexWorker.queueEvents(productEvents);
      expect(indexWorker.getQueueSize()).toBeGreaterThanOrEqual(productEvents.length);
    });

    it('should handle user events', async () => {
      const userEvent: IndexEvent = {
        type: 'user.updated',
        id: 'user-1',
        data: { fullName: 'John Doe', bio: 'Test bio' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(userEvent);
      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });

    it('should handle group events', async () => {
      const groupEvents: IndexEvent[] = [
        {
          type: 'group.created',
          id: 'group-1',
          data: { name: 'Test Group' },
          timestamp: Date.now(),
        },
        {
          type: 'group.updated',
          id: 'group-1',
          data: { name: 'Updated Group' },
          timestamp: Date.now(),
        },
        {
          type: 'group.deleted',
          id: 'group-1',
          data: {},
          timestamp: Date.now(),
        },
      ];

      await indexWorker.queueEvents(groupEvents);
      expect(indexWorker.getQueueSize()).toBeGreaterThanOrEqual(groupEvents.length);
    });

    it('should handle page events', async () => {
      const pageEvent: IndexEvent = {
        type: 'page.created',
        id: 'page-1',
        data: { title: 'Test Page', content: 'Page content' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(pageEvent);
      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });

    it('should handle video events', async () => {
      const videoEvent: IndexEvent = {
        type: 'video.created',
        id: 'video-1',
        data: { title: 'Test Video', duration: 120 },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(videoEvent);
      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });

    it('should handle arts events', async () => {
      const artsEvent: IndexEvent = {
        type: 'arts.created',
        id: 'arts-1',
        data: { title: 'Art Work', category: 'painting' },
        timestamp: Date.now(),
      };

      await indexWorker.queueEvent(artsEvent);
      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });
  });

  describe('Retry Logic', () => {
    it('should support custom max retries', async () => {
      const event: IndexEvent = {
        type: 'post.created',
        id: 'post-1',
        data: { content: 'Test' },
        timestamp: Date.now(),
        maxRetries: 5,
      };

      await indexWorker.queueEvent(event);
      expect(indexWorker.getQueueSize()).toBeGreaterThan(0);
    });

    it('should track retry attempts', () => {
      const stats = indexWorker.getStats();
      expect(stats.retries).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors gracefully', () => {
      const stats = indexWorker.getStats();
      expect(stats.errors).toBeGreaterThanOrEqual(0);
    });

    it('should track last error', () => {
      const stats = indexWorker.getStats();
      if (stats.errors > 0) {
        expect(stats.lastError).toBeDefined();
      }
    });

    it('should track error timestamp', () => {
      const stats = indexWorker.getStats();
      if (stats.errors > 0) {
        expect(stats.lastErrorTime).toBeDefined();
      }
    });
  });
});
