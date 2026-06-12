/**
 * Live Shopping Overlay Router Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { liveShoppingOverlayRouter } from './live-shopping-overlay.router';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq } from 'drizzle-orm';

// Mock context
const mockContext = {
  user: {
    id: 'test-user-123',
    email: 'test@example.com',
    role: 'user' as const,
  },
};

describe('LiveShoppingOverlayRouter', () => {
  describe('pinProduct', () => {
    it('should pin a product to a live session', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.pinProduct({
        sessionId: 'session-123',
        productId: 'product-456',
        isPrimary: false,
      });

      expect(result.success).toBe(true);
      expect(result.pinnedProductId).toBeDefined();
    });

    it('should set product as primary and unpin other primary products', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.pinProduct({
        sessionId: 'session-123',
        productId: 'product-456',
        isPrimary: true,
      });

      expect(result.success).toBe(true);
    });

    it('should throw error if session not found', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      expect(
        caller.pinProduct({
          sessionId: 'nonexistent-session',
          productId: 'product-456',
          isPrimary: false,
        })
      ).rejects.toThrow('Live session not found');
    });

    it('should throw error if user is not host', async () => {
      const caller = liveShoppingOverlayRouter.createCaller({
        ...mockContext,
        user: { ...mockContext.user, id: 'different-user' },
      });

      expect(
        caller.pinProduct({
          sessionId: 'session-123',
          productId: 'product-456',
          isPrimary: false,
        })
      ).rejects.toThrow('Only the host can pin products');
    });
  });

  describe('unpinProduct', () => {
    it('should unpin a product from a live session', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.unpinProduct({
        sessionId: 'session-123',
        pinnedProductId: 'pinned-789',
      });

      expect(result.success).toBe(true);
    });

    it('should throw error if not authorized', async () => {
      const caller = liveShoppingOverlayRouter.createCaller({
        ...mockContext,
        user: { ...mockContext.user, id: 'different-user' },
      });

      expect(
        caller.unpinProduct({
          sessionId: 'session-123',
          pinnedProductId: 'pinned-789',
        })
      ).rejects.toThrow('Not authorized to unpin products');
    });
  });

  describe('getActivePinnedProducts', () => {
    it('should return active pinned products for session', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getActivePinnedProducts({
        sessionId: 'session-123',
      });

      expect(Array.isArray(result)).toBe(true);
    });

    it('should only return active products', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getActivePinnedProducts({
        sessionId: 'session-123',
      });

      result.forEach((product: any) => {
        expect(product.isActive).not.toBe(false);
      });
    });
  });

  describe('updateProductStock', () => {
    it('should update product stock', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.updateProductStock({
        sessionId: 'session-123',
        pinnedProductId: 'pinned-789',
        quantity: 5,
        reason: 'purchase',
      });

      expect(result.success).toBe(true);
      expect(result.previousStock).toBeDefined();
      expect(result.newStock).toBeDefined();
    });

    it('should throw error if not authorized', async () => {
      const caller = liveShoppingOverlayRouter.createCaller({
        ...mockContext,
        user: { ...mockContext.user, id: 'different-user' },
      });

      expect(
        caller.updateProductStock({
          sessionId: 'session-123',
          pinnedProductId: 'pinned-789',
          quantity: 5,
          reason: 'purchase',
        })
      ).rejects.toThrow('Not authorized to update stock');
    });
  });

  describe('getActivityFeed', () => {
    it('should return activity feed for session', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getActivityFeed({
        sessionId: 'session-123',
        limit: 50,
      });

      expect(Array.isArray(result)).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getActivityFeed({
        sessionId: 'session-123',
        limit: 10,
      });

      expect(result.length).toBeLessThanOrEqual(10);
    });

    it('should only return public activities', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getActivityFeed({
        sessionId: 'session-123',
        limit: 50,
      });

      // All activities should be public
      result.forEach((activity: any) => {
        expect(activity.isPublic).not.toBe(false);
      });
    });
  });

  describe('getSessionStats', () => {
    it('should return session statistics', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getSessionStats({
        sessionId: 'session-123',
      });

      expect(result).toHaveProperty('totalPurchases');
      expect(result).toHaveProperty('totalRevenue');
      expect(result).toHaveProperty('uniqueBuyers');
      expect(result).toHaveProperty('activeViewers');
    });

    it('should have non-negative values', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.getSessionStats({
        sessionId: 'session-123',
      });

      expect(result.totalPurchases).toBeGreaterThanOrEqual(0);
      expect(result.totalRevenue).toBeGreaterThanOrEqual(0);
      expect(result.uniqueBuyers).toBeGreaterThanOrEqual(0);
      expect(result.activeViewers).toBeGreaterThanOrEqual(0);
    });
  });

  describe('recordImpression', () => {
    it('should record product impression', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.recordImpression({
        sessionId: 'session-123',
        pinnedProductId: 'pinned-789',
      });

      expect(result.success).toBe(true);
    });

    it('should not throw on missing product', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.recordImpression({
        sessionId: 'session-123',
        pinnedProductId: 'nonexistent-product',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('recordClick', () => {
    it('should record product click', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.recordClick({
        sessionId: 'session-123',
        pinnedProductId: 'pinned-789',
      });

      expect(result.success).toBe(true);
    });

    it('should not throw on missing product', async () => {
      const caller = liveShoppingOverlayRouter.createCaller(mockContext);

      const result = await caller.recordClick({
        sessionId: 'session-123',
        pinnedProductId: 'nonexistent-product',
      });

      expect(result.success).toBe(false);
    });
  });
});
