/**
 * Real-Time Events Service
 * WebSocket event broadcasting for live shopping
 */

import { EventEmitter } from 'events';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';

export type RealtimeEventType =
  | 'product_pinned'
  | 'product_unpinned'
  | 'inventory_updated'
  | 'order_completed'
  | 'purchase_notification'
  | 'price_updated'
  | 'stock_snapshot'
  | 'activity_log';

export interface RealtimeEvent {
  type: RealtimeEventType;
  sessionId: string;
  timestamp: Date;
  data: Record<string, any>;
}

export interface RealtimeSubscriber {
  sessionId: string;
  userId: string;
  callback: (event: RealtimeEvent) => void;
}

/**
 * Real-Time Events Service
 * Manages WebSocket connections and broadcasts events
 */
export class RealtimeEventsService extends EventEmitter {
  private subscribers: Map<string, RealtimeSubscriber[]> = new Map();
  private sessionConnections: Map<string, Set<string>> = new Map();

  constructor() {
    super();
  }

  /**
   * Subscribe to session events
   */
  subscribe(sessionId: string, userId: string, callback: (event: RealtimeEvent) => void): () => void {
    if (!this.subscribers.has(sessionId)) {
      this.subscribers.set(sessionId, []);
    }

    const subscriber: RealtimeSubscriber = { sessionId, userId, callback };
    this.subscribers.get(sessionId)!.push(subscriber);

    // Track connection
    if (!this.sessionConnections.has(sessionId)) {
      this.sessionConnections.set(sessionId, new Set());
    }
    this.sessionConnections.get(sessionId)!.add(userId);

    // Return unsubscribe function
    return () => {
      const subs = this.subscribers.get(sessionId);
      if (subs) {
        const index = subs.indexOf(subscriber);
        if (index > -1) {
          subs.splice(index, 1);
        }
      }

      const connections = this.sessionConnections.get(sessionId);
      if (connections) {
        connections.delete(userId);
        if (connections.size === 0) {
          this.sessionConnections.delete(sessionId);
        }
      }
    };
  }

  /**
   * Broadcast event to all subscribers of a session
   */
  broadcast(event: RealtimeEvent): void {
    const subscribers = this.subscribers.get(event.sessionId);
    if (!subscribers) return;

    subscribers.forEach((subscriber) => {
      try {
        subscriber.callback(event);
      } catch (error) {
        console.error('[RealtimeEventsService] Error in subscriber callback:', error);
      }
    });

    // Emit for internal listeners
    this.emit(event.type, event);
  }

  /**
   * Broadcast product pinned event
   */
  async broadcastProductPinned(
    sessionId: string,
    pinnedProductId: string,
    productId: string,
    productName: string,
    productImage: string,
    price: number
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'product_pinned',
      sessionId,
      timestamp: new Date(),
      data: {
        pinnedProductId,
        productId,
        productName,
        productImage,
        price,
      },
    };

    this.broadcast(event);

    // Log activity
    await this.logActivity(sessionId, 'product_pinned', productId, productName, productImage);
  }

  /**
   * Broadcast product unpinned event
   */
  async broadcastProductUnpinned(
    sessionId: string,
    pinnedProductId: string,
    productId: string,
    productName: string
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'product_unpinned',
      sessionId,
      timestamp: new Date(),
      data: {
        pinnedProductId,
        productId,
        productName,
      },
    };

    this.broadcast(event);

    // Log activity
    await this.logActivity(sessionId, 'product_unpinned', productId, productName);
  }

  /**
   * Broadcast inventory updated event
   */
  async broadcastInventoryUpdated(
    sessionId: string,
    pinnedProductId: string,
    productId: string,
    previousStock: number,
    newStock: number,
    changeReason: 'purchase' | 'restock' | 'adjustment' | 'manual'
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'inventory_updated',
      sessionId,
      timestamp: new Date(),
      data: {
        pinnedProductId,
        productId,
        previousStock,
        newStock,
        changeQuantity: newStock - previousStock,
        changeReason,
      },
    };

    this.broadcast(event);

    // Create stock snapshot
    try {
      await db.insert(schema.stockSnapshots).values({
        sessionId: sessionId as any,
        pinnedProductId: pinnedProductId as any,
        previousStock,
        newStock,
        changeQuantity: newStock - previousStock,
        changeReason,
        createdAt: new Date(),
      });
    } catch (error) {
      console.error('[RealtimeEventsService] Error creating stock snapshot:', error);
    }
  }

  /**
   * Broadcast order completed event
   */
  async broadcastOrderCompleted(
    sessionId: string,
    checkoutSessionId: string,
    orderId: string,
    totalPrice: number
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'order_completed',
      sessionId,
      timestamp: new Date(),
      data: {
        checkoutSessionId,
        orderId,
        totalPrice,
      },
    };

    this.broadcast(event);
  }

  /**
   * Broadcast purchase notification
   */
  async broadcastPurchaseNotification(
    sessionId: string,
    pinnedProductId: string,
    buyerId: string,
    buyerName: string,
    productName: string,
    productImage: string,
    quantity: number,
    totalPrice: number,
    isPublic: boolean = true
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'purchase_notification',
      sessionId,
      timestamp: new Date(),
      data: {
        pinnedProductId,
        buyerId,
        buyerName,
        productName,
        productImage,
        quantity,
        totalPrice,
        isPublic,
      },
    };

    this.broadcast(event);

    // Log activity
    if (isPublic) {
      await this.logActivity(
        sessionId,
        'purchase',
        pinnedProductId,
        productName,
        productImage,
        quantity,
        totalPrice,
        buyerId
      );
    }
  }

  /**
   * Broadcast price updated event
   */
  async broadcastPriceUpdated(
    sessionId: string,
    pinnedProductId: string,
    productId: string,
    productName: string,
    previousPrice: number,
    newPrice: number
  ): Promise<void> {
    const event: RealtimeEvent = {
      type: 'price_updated',
      sessionId,
      timestamp: new Date(),
      data: {
        pinnedProductId,
        productId,
        productName,
        previousPrice,
        newPrice,
        priceChange: newPrice - previousPrice,
        priceChangePercent: ((newPrice - previousPrice) / previousPrice) * 100,
      },
    };

    this.broadcast(event);
  }

  /**
   * Get active connections for session
   */
  getActiveConnections(sessionId: string): number {
    return this.sessionConnections.get(sessionId)?.size || 0;
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): string[] {
    return Array.from(this.sessionConnections.keys());
  }

  /**
   * Log activity to database
   */
  private async logActivity(
    sessionId: string,
    activityType: string,
    productId?: string,
    displayName?: string,
    displayImage?: string,
    quantity?: number,
    amount?: number,
    buyerId?: string
  ): Promise<void> {
    try {
      await db.insert(schema.salesActivityLog).values({
        sessionId: sessionId as any,
        activityType: activityType as any,
        productId: productId as any,
        buyerId: buyerId as any,
        quantity,
        amount: amount ? amount.toString() : undefined,
        displayName,
        displayImage,
        isPublic: true,
        isNotifiable: activityType === 'purchase',
        createdAt: new Date(),
      });
    } catch (error) {
      console.error('[RealtimeEventsService] Error logging activity:', error);
    }
  }

  /**
   * Get recent activity for session
   */
  async getRecentActivity(sessionId: string, limit: number = 50): Promise<any[]> {
    try {
      const activities = await db.query.salesActivityLog.findMany({
        where: and(
          eq(schema.salesActivityLog.sessionId, sessionId as any),
          eq(schema.salesActivityLog.isPublic, true)
        ),
        orderBy: (table: any) => [table.createdAt],
        limit,
      });

      return activities;
    } catch (error) {
      console.error('[RealtimeEventsService] Error fetching recent activity:', error);
      return [];
    }
  }

  /**
   * Get session statistics
   */
  async getSessionStats(sessionId: string): Promise<{
    totalPurchases: number;
    totalRevenue: number;
    uniqueBuyers: number;
    activeViewers: number;
  }> {
    try {
      const purchases = await db.query.liveShoppingPurchases.findMany({
        where: eq(schema.liveShoppingPurchases.sessionId, sessionId as any),
      });

      const totalPurchases = purchases.length;
      const totalRevenue = purchases.reduce((sum: number, p: any) => sum + parseFloat(p.totalPrice?.toString() || '0'), 0);
      const uniqueBuyers = new Set(purchases.map((p: any) => p.buyerId)).size;
      const activeViewers = this.getActiveConnections(sessionId);

      return {
        totalPurchases,
        totalRevenue,
        uniqueBuyers,
        activeViewers,
      };
    } catch (error) {
      console.error('[RealtimeEventsService] Error fetching session stats:', error);
      return {
        totalPurchases: 0,
        totalRevenue: 0,
        uniqueBuyers: 0,
        activeViewers: 0,
      };
    }
  }

  /**
   * Clean up session
   */
  cleanupSession(sessionId: string): void {
    this.subscribers.delete(sessionId);
    this.sessionConnections.delete(sessionId);
  }
}

// Export singleton instance
export const realtimeEventsService = new RealtimeEventsService();
