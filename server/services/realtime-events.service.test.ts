/**
 * Real-Time Events Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { realtimeEventsService, RealtimeEvent } from './realtime-events.service';

describe('RealtimeEventsService', () => {
  beforeEach(() => {
    // Clear subscribers before each test
    realtimeEventsService.cleanupSession('test-session');
  });

  describe('subscribe', () => {
    it('should subscribe to session events', () => {
      const callback = vi.fn();
      const unsubscribe = realtimeEventsService.subscribe('test-session', 'user-123', callback);

      expect(typeof unsubscribe).toBe('function');
    });

    it('should return unsubscribe function', () => {
      const callback = vi.fn();
      const unsubscribe = realtimeEventsService.subscribe('test-session', 'user-123', callback);

      unsubscribe();
      // Should not throw
    });
  });

  describe('broadcast', () => {
    it('should broadcast event to subscribers', () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      const event: RealtimeEvent = {
        type: 'product_pinned',
        sessionId: 'test-session',
        timestamp: new Date(),
        data: { productId: 'product-123' },
      };

      realtimeEventsService.broadcast(event);

      expect(callback).toHaveBeenCalledWith(event);
    });

    it('should handle multiple subscribers', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      realtimeEventsService.subscribe('test-session', 'user-123', callback1);
      realtimeEventsService.subscribe('test-session', 'user-456', callback2);

      const event: RealtimeEvent = {
        type: 'product_pinned',
        sessionId: 'test-session',
        timestamp: new Date(),
        data: { productId: 'product-123' },
      };

      realtimeEventsService.broadcast(event);

      expect(callback1).toHaveBeenCalledWith(event);
      expect(callback2).toHaveBeenCalledWith(event);
    });

    it('should not broadcast to different session subscribers', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();

      realtimeEventsService.subscribe('session-1', 'user-123', callback1);
      realtimeEventsService.subscribe('session-2', 'user-456', callback2);

      const event: RealtimeEvent = {
        type: 'product_pinned',
        sessionId: 'session-1',
        timestamp: new Date(),
        data: { productId: 'product-123' },
      };

      realtimeEventsService.broadcast(event);

      expect(callback1).toHaveBeenCalledWith(event);
      expect(callback2).not.toHaveBeenCalled();
    });
  });

  describe('broadcastProductPinned', () => {
    it('should broadcast product pinned event', async () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      await realtimeEventsService.broadcastProductPinned(
        'test-session',
        'pinned-789',
        'product-123',
        'Test Product',
        'image.jpg',
        100
      );

      expect(callback).toHaveBeenCalled();
      const event = callback.mock.calls[0][0];
      expect(event.type).toBe('product_pinned');
      expect(event.data.productName).toBe('Test Product');
    });
  });

  describe('broadcastProductUnpinned', () => {
    it('should broadcast product unpinned event', async () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      await realtimeEventsService.broadcastProductUnpinned(
        'test-session',
        'pinned-789',
        'product-123',
        'Test Product'
      );

      expect(callback).toHaveBeenCalled();
      const event = callback.mock.calls[0][0];
      expect(event.type).toBe('product_unpinned');
    });
  });

  describe('broadcastInventoryUpdated', () => {
    it('should broadcast inventory updated event', async () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      await realtimeEventsService.broadcastInventoryUpdated(
        'test-session',
        'pinned-789',
        'product-123',
        100,
        95,
        'purchase'
      );

      expect(callback).toHaveBeenCalled();
      const event = callback.mock.calls[0][0];
      expect(event.type).toBe('inventory_updated');
      expect(event.data.changeQuantity).toBe(-5);
    });
  });

  describe('broadcastPurchaseNotification', () => {
    it('should broadcast purchase notification', async () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      await realtimeEventsService.broadcastPurchaseNotification(
        'test-session',
        'pinned-789',
        'buyer-123',
        'John Doe',
        'Test Product',
        'image.jpg',
        2,
        200,
        true
      );

      expect(callback).toHaveBeenCalled();
      const event = callback.mock.calls[0][0];
      expect(event.type).toBe('purchase_notification');
      expect(event.data.quantity).toBe(2);
    });
  });

  describe('broadcastPriceUpdated', () => {
    it('should broadcast price updated event', async () => {
      const callback = vi.fn();
      realtimeEventsService.subscribe('test-session', 'user-123', callback);

      await realtimeEventsService.broadcastPriceUpdated(
        'test-session',
        'pinned-789',
        'product-123',
        'Test Product',
        100,
        120
      );

      expect(callback).toHaveBeenCalled();
      const event = callback.mock.calls[0][0];
      expect(event.type).toBe('price_updated');
      expect(event.data.priceChange).toBe(20);
    });
  });

  describe('getActiveConnections', () => {
    it('should return number of active connections', () => {
      realtimeEventsService.subscribe('test-session', 'user-123', vi.fn());
      realtimeEventsService.subscribe('test-session', 'user-456', vi.fn());

      const connections = realtimeEventsService.getActiveConnections('test-session');
      expect(connections).toBe(2);
    });

    it('should return 0 for session with no connections', () => {
      const connections = realtimeEventsService.getActiveConnections('empty-session');
      expect(connections).toBe(0);
    });
  });

  describe('getActiveSessions', () => {
    it('should return list of active sessions', () => {
      realtimeEventsService.subscribe('session-1', 'user-123', vi.fn());
      realtimeEventsService.subscribe('session-2', 'user-456', vi.fn());

      const sessions = realtimeEventsService.getActiveSessions();
      expect(sessions).toContain('session-1');
      expect(sessions).toContain('session-2');
    });
  });

  describe('getSessionStats', () => {
    it('should return session statistics', async () => {
      const stats = await realtimeEventsService.getSessionStats('test-session');

      expect(stats).toHaveProperty('totalPurchases');
      expect(stats).toHaveProperty('totalRevenue');
      expect(stats).toHaveProperty('uniqueBuyers');
      expect(stats).toHaveProperty('activeViewers');
    });

    it('should have non-negative values', async () => {
      const stats = await realtimeEventsService.getSessionStats('test-session');

      expect(stats.totalPurchases).toBeGreaterThanOrEqual(0);
      expect(stats.totalRevenue).toBeGreaterThanOrEqual(0);
      expect(stats.uniqueBuyers).toBeGreaterThanOrEqual(0);
      expect(stats.activeViewers).toBeGreaterThanOrEqual(0);
    });
  });

  describe('cleanupSession', () => {
    it('should cleanup session resources', () => {
      realtimeEventsService.subscribe('test-session', 'user-123', vi.fn());
      expect(realtimeEventsService.getActiveConnections('test-session')).toBeGreaterThan(0);

      realtimeEventsService.cleanupSession('test-session');
      expect(realtimeEventsService.getActiveConnections('test-session')).toBe(0);
    });
  });
});
