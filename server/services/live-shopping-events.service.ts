/**
 * Live Shopping Events Service
 * Handles real-time events for live shopping sessions
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';
import { InventoryReservationService } from './inventory-reservation.service';
import { PaymentProcessorService } from './payment-processor.service';

export interface LiveShoppingEvent {
  type:
    | 'session.started'
    | 'session.ended'
    | 'product.pinned'
    | 'product.unpinned'
    | 'purchase.completed'
    | 'purchase.failed'
    | 'stock.updated'
    | 'price.updated'
    | 'viewer.joined'
    | 'viewer.left'
    | 'comment.posted'
    | 'like.added'
    | 'like.removed';
  sessionId: string;
  data: Record<string, any>;
  timestamp: number;
  userId?: string;
}

/**
 * Live Shopping Events Service
 */
export class LiveShoppingEventsService {
  // Event subscribers
  private static subscribers: Map<string, Set<(event: LiveShoppingEvent) => void>> = new Map();

  /**
   * Subscribe to session events
   */
  static subscribe(
    sessionId: string,
    callback: (event: LiveShoppingEvent) => void
  ): () => void {
    if (!this.subscribers.has(sessionId)) {
      this.subscribers.set(sessionId, new Set());
    }

    const subscribers = this.subscribers.get(sessionId)!;
    subscribers.add(callback);

    // Return unsubscribe function
    return () => {
      subscribers.delete(callback);
      if (subscribers.size === 0) {
        this.subscribers.delete(sessionId);
      }
    };
  }

  /**
   * Emit event to all subscribers
   */
  static emit(event: LiveShoppingEvent): void {
    const subscribers = this.subscribers.get(event.sessionId);
    if (subscribers) {
      subscribers.forEach((callback) => {
        try {
          callback(event);
        } catch (error) {
          console.error('[LiveShoppingEvents] Error in subscriber:', error);
        }
      });
    }
  }

  /**
   * Handle session started
   */
  static async handleSessionStarted(sessionId: string, hostId: string): Promise<void> {
    try {
      const session = await db.query.liveSessions.findFirst({
        where: eq(schema.liveSessions.id, sessionId as any),
      });

      if (!session) {
        console.warn('[LiveShoppingEvents] Session not found:', sessionId);
        return;
      }

      this.emit({
        type: 'session.started',
        sessionId,
        data: {
          title: session.title,
          description: session.description,
          hostId,
          startedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: hostId,
      });

      console.log('[LiveShoppingEvents] Session started:', sessionId);
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling session start:', error);
    }
  }

  /**
   * Handle session ended
   */
  static async handleSessionEnded(sessionId: string, hostId: string): Promise<void> {
    try {
      // Get session statistics
      const purchases = await db.query.liveShoppingPurchases.findMany({
        where: eq(schema.liveShoppingPurchases.sessionId, sessionId as any),
      });

      const totalRevenue = purchases.reduce(
        (sum: number, p: any) => sum + parseFloat(p.totalPrice?.toString() || '0'),
        0
      );

      this.emit({
        type: 'session.ended',
        sessionId,
        data: {
          endedAt: new Date().toISOString(),
          totalPurchases: purchases.length,
          totalRevenue,
        },
        timestamp: Date.now(),
        userId: hostId,
      });

      console.log('[LiveShoppingEvents] Session ended:', sessionId);
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling session end:', error);
    }
  }

  /**
   * Handle product pinned
   */
  static async handleProductPinned(
    sessionId: string,
    pinnedProductId: string,
    hostId: string
  ): Promise<void> {
    try {
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, pinnedProductId as any),
        with: {
          product: true,
        },
      });

      if (!pinnedProduct) {
        console.warn('[LiveShoppingEvents] Pinned product not found:', pinnedProductId);
        return;
      }

      this.emit({
        type: 'product.pinned',
        sessionId,
        data: {
          productId: pinnedProduct.productId,
          productName: pinnedProduct.product?.name,
          price: pinnedProduct.product?.basePrice,
          image: pinnedProduct.product?.primaryImage,
          stock: pinnedProduct.availableStock,
          pinnedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: hostId,
      });

      console.log('[LiveShoppingEvents] Product pinned:', pinnedProductId);
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling product pin:', error);
    }
  }

  /**
   * Handle product unpinned
   */
  static async handleProductUnpinned(
    sessionId: string,
    pinnedProductId: string,
    hostId: string
  ): Promise<void> {
    try {
      this.emit({
        type: 'product.unpinned',
        sessionId,
        data: {
          pinnedProductId,
          unpinnedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: hostId,
      });

      console.log('[LiveShoppingEvents] Product unpinned:', pinnedProductId);
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling product unpin:', error);
    }
  }

  /**
   * Handle purchase completed
   */
  static async handlePurchaseCompleted(
    sessionId: string,
    buyerId: string,
    pinnedProductId: string,
    quantity: number,
    totalPrice: number
  ): Promise<void> {
    try {
      const pinnedProduct = await db.query.pinnedProducts.findFirst({
        where: eq(schema.pinnedProducts.id, pinnedProductId as any),
        with: {
          product: true,
        },
      });

      this.emit({
        type: 'purchase.completed',
        sessionId,
        data: {
          buyerId,
          productId: pinnedProduct?.productId,
          productName: pinnedProduct?.product?.name,
          quantity,
          totalPrice,
          purchasedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: buyerId,
      });

      console.log('[LiveShoppingEvents] Purchase completed:', {
        sessionId,
        buyerId,
        quantity,
        totalPrice,
      });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling purchase completion:', error);
    }
  }

  /**
   * Handle purchase failed
   */
  static async handlePurchaseFailed(
    sessionId: string,
    buyerId: string,
    pinnedProductId: string,
    reason: string
  ): Promise<void> {
    try {
      this.emit({
        type: 'purchase.failed',
        sessionId,
        data: {
          buyerId,
          pinnedProductId,
          reason,
          failedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: buyerId,
      });

      console.log('[LiveShoppingEvents] Purchase failed:', {
        sessionId,
        buyerId,
        reason,
      });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling purchase failure:', error);
    }
  }

  /**
   * Handle stock updated
   */
  static async handleStockUpdated(
    sessionId: string,
    pinnedProductId: string,
    newStock: number,
    previousStock: number
  ): Promise<void> {
    try {
      this.emit({
        type: 'stock.updated',
        sessionId,
        data: {
          pinnedProductId,
          newStock,
          previousStock,
          change: newStock - previousStock,
          updatedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
      });

      console.log('[LiveShoppingEvents] Stock updated:', {
        sessionId,
        pinnedProductId,
        newStock,
      });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling stock update:', error);
    }
  }

  /**
   * Handle price updated
   */
  static async handlePriceUpdated(
    sessionId: string,
    pinnedProductId: string,
    newPrice: number,
    previousPrice: number
  ): Promise<void> {
    try {
      this.emit({
        type: 'price.updated',
        sessionId,
        data: {
          pinnedProductId,
          newPrice,
          previousPrice,
          change: newPrice - previousPrice,
          updatedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
      });

      console.log('[LiveShoppingEvents] Price updated:', {
        sessionId,
        pinnedProductId,
        newPrice,
      });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling price update:', error);
    }
  }

  /**
   * Handle viewer joined
   */
  static async handleViewerJoined(sessionId: string, viewerId: string): Promise<void> {
    try {
      this.emit({
        type: 'viewer.joined',
        sessionId,
        data: {
          viewerId,
          joinedAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: viewerId,
      });

      console.log('[LiveShoppingEvents] Viewer joined:', { sessionId, viewerId });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling viewer join:', error);
    }
  }

  /**
   * Handle viewer left
   */
  static async handleViewerLeft(sessionId: string, viewerId: string): Promise<void> {
    try {
      this.emit({
        type: 'viewer.left',
        sessionId,
        data: {
          viewerId,
          leftAt: new Date().toISOString(),
        },
        timestamp: Date.now(),
        userId: viewerId,
      });

      console.log('[LiveShoppingEvents] Viewer left:', { sessionId, viewerId });
    } catch (error) {
      console.error('[LiveShoppingEvents] Error handling viewer leave:', error);
    }
  }

  /**
   * Get session statistics
   */
  static async getSessionStatistics(sessionId: string) {
    try {
      const session = await db.query.liveSessions.findFirst({
        where: eq(schema.liveSessions.id, sessionId as any),
      });

      // Note: Viewer tracking would require additional table
      const viewers: any[] = [];

      const purchases = await db.query.liveShoppingPurchases.findMany({
        where: eq(schema.liveShoppingPurchases.sessionId, sessionId as any),
      });

      const pinnedProducts = await db.query.pinnedProducts.findMany({
        where: eq(schema.pinnedProducts.sessionId, sessionId as any),
      });

      const totalRevenue = purchases.reduce(
        (sum: number, p: any) => sum + parseFloat(p.totalPrice?.toString() || '0'),
        0
      );

      return {
        sessionId,
        title: session?.title,
        totalViewers: viewers.length,
        totalPurchases: purchases.length,
        totalRevenue,
        totalPinnedProducts: pinnedProducts.length,
        averageOrderValue: purchases.length > 0 ? totalRevenue / purchases.length : 0,
      };
    } catch (error) {
      console.error('[LiveShoppingEvents] Error getting statistics:', error);
      return {
        sessionId,
        title: null,
        totalViewers: 0,
        totalPurchases: 0,
        totalRevenue: 0,
        totalPinnedProducts: 0,
        averageOrderValue: 0,
      };
    }
  }

  /**
   * Clear old subscribers
   */
  static cleanup(): void {
    // Remove subscribers for sessions that no longer exist
    const sessionIds = Array.from(this.subscribers.keys());
    sessionIds.forEach((sessionId) => {
      const subscribers = this.subscribers.get(sessionId);
      if (subscribers && subscribers.size === 0) {
        this.subscribers.delete(sessionId);
      }
    });
  }
}
