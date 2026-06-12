/**
 * Inventory Synchronization Service
 * Keeps marketplace and live shopping inventory in sync
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';
import { realtimeEventsService } from './realtime-events.service';

export interface InventorySyncEvent {
  productId: string;
  previousStock: number;
  newStock: number;
  reservedStock: number;
  reason: 'purchase' | 'restock' | 'adjustment' | 'manual';
  timestamp: Date;
}

/**
 * Inventory Synchronization Service
 * Manages inventory consistency across marketplace and live shopping
 */
export class InventorySyncService {
  /**
   * Update product inventory
   * Handles both marketplace and live shopping inventory
   */
  async updateInventory(
    productId: string,
    quantity: number,
    reason: 'purchase' | 'restock' | 'adjustment' | 'manual',
    sessionId?: string
  ): Promise<InventorySyncEvent> {
    try {
      // Get current product
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      const previousStock = product.availableStock || 0;
      const newStock = Math.max(0, previousStock - quantity);

      // Update product inventory
      await db
        .update(schema.products)
        .set({
          availableStock: newStock,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, productId as any));

      const event: InventorySyncEvent = {
        productId,
        previousStock,
        newStock,
        reservedStock: product.reservedStock || 0,
        reason,
        timestamp: new Date(),
      };

      // Broadcast to live shopping if session provided
      if (sessionId) {
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: and(
            eq(schema.pinnedProducts.sessionId, sessionId as any),
            eq(schema.pinnedProducts.productId, productId as any),
            eq(schema.pinnedProducts.isActive, true)
          ),
        });

        if (pinnedProduct) {
          await realtimeEventsService.broadcastInventoryUpdated(
            sessionId,
            pinnedProduct.id,
            productId,
            previousStock,
            newStock,
            reason
          );
        }
      }

      return event;
    } catch (error) {
      console.error('[InventorySyncService] Error updating inventory:', error);
      throw error;
    }
  }

  /**
   * Reserve inventory for pending order
   */
  async reserveInventory(productId: string, quantity: number): Promise<boolean> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      const availableStock = product.availableStock || 0;
      if (availableStock < quantity) {
        return false; // Not enough stock
      }

      // Update reserved stock
      const newReservedStock = (product.reservedStock || 0) + quantity;
      const newAvailableStock = availableStock - quantity;

      await db
        .update(schema.products)
        .set({
          reservedStock: newReservedStock,
          availableStock: newAvailableStock,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, productId as any));

      return true;
    } catch (error) {
      console.error('[InventorySyncService] Error reserving inventory:', error);
      throw error;
    }
  }

  /**
   * Release reserved inventory (for cancelled orders)
   */
  async releaseReservedInventory(productId: string, quantity: number): Promise<void> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      const newReservedStock = Math.max(0, (product.reservedStock || 0) - quantity);
      const newAvailableStock = (product.availableStock || 0) + quantity;

      await db
        .update(schema.products)
        .set({
          reservedStock: newReservedStock,
          availableStock: newAvailableStock,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, productId as any));
    } catch (error) {
      console.error('[InventorySyncService] Error releasing reserved inventory:', error);
      throw error;
    }
  }

  /**
   * Finalize reserved inventory (for completed orders)
   */
  async finalizeReservedInventory(productId: string, quantity: number): Promise<void> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      const newReservedStock = Math.max(0, (product.reservedStock || 0) - quantity);

      await db
        .update(schema.products)
        .set({
          reservedStock: newReservedStock,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, productId as any));
    } catch (error) {
      console.error('[InventorySyncService] Error finalizing reserved inventory:', error);
      throw error;
    }
  }

  /**
   * Get inventory status
   */
  async getInventoryStatus(productId: string): Promise<{
    totalStock: number;
    availableStock: number;
    reservedStock: number;
    isLowStock: boolean;
  }> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        throw new Error(`Product not found: ${productId}`);
      }

      return {
        totalStock: product.totalStock || 0,
        availableStock: product.availableStock || 0,
        reservedStock: product.reservedStock || 0,
        isLowStock: (product.availableStock || 0) <= (product.lowStockThreshold || 10),
      };
    } catch (error) {
      console.error('[InventorySyncService] Error getting inventory status:', error);
      throw error;
    }
  }

  /**
   * Check if product has sufficient stock
   */
  async hasSufficientStock(productId: string, quantity: number): Promise<boolean> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        return false;
      }

      return (product.availableStock || 0) >= quantity;
    } catch (error) {
      console.error('[InventorySyncService] Error checking stock:', error);
      return false;
    }
  }

  /**
   * Sync inventory across all pinned products in session
   */
  async syncSessionInventory(sessionId: string): Promise<void> {
    try {
      const pinnedProducts = await db.query.pinnedProducts.findMany({
        where: and(
          eq(schema.pinnedProducts.sessionId, sessionId as any),
          eq(schema.pinnedProducts.isActive, true)
        ),
        with: { product: true },
      });

      for (const pp of pinnedProducts) {
        const product = pp.product;
        if (!product) continue;

        // Broadcast current inventory
        await realtimeEventsService.broadcastInventoryUpdated(
          sessionId,
          pp.id,
          product.id,
          product.availableStock || 0,
          product.availableStock || 0,
          'adjustment'
        );
      }
    } catch (error) {
      console.error('[InventorySyncService] Error syncing session inventory:', error);
    }
  }

  /**
   * Prevent overselling - validate purchase before processing
   */
  async validatePurchase(
    productId: string,
    quantity: number,
    sessionId?: string
  ): Promise<{
    valid: boolean;
    availableStock: number;
    message?: string;
  }> {
    try {
      const product = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
      });

      if (!product) {
        return {
          valid: false,
          availableStock: 0,
          message: 'Product not found',
        };
      }

      const availableStock = product.availableStock || 0;

      if (availableStock < quantity) {
        return {
          valid: false,
          availableStock,
          message: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}`,
        };
      }

      return {
        valid: true,
        availableStock,
      };
    } catch (error) {
      console.error('[InventorySyncService] Error validating purchase:', error);
      return {
        valid: false,
        availableStock: 0,
        message: 'Error validating purchase',
      };
    }
  }

  /**
   * Get low stock products
   */
  async getLowStockProducts(sellerId?: string): Promise<any[]> {
    try {
      let lowStockProducts: any[] = [];
      
      if (sellerId) {
        lowStockProducts = await db.query.products.findMany({
          where: eq(schema.products.sellerId, sellerId as any),
          limit: 100,
        });
      } else {
        lowStockProducts = await db.query.products.findMany({
          limit: 100,
        });
      }
      
      lowStockProducts = lowStockProducts.filter((p: any) => p.availableStock <= p.lowStockThreshold);

      return lowStockProducts.map((p: any) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        availableStock: p.availableStock,
        lowStockThreshold: p.lowStockThreshold,
        isLowStock: p.availableStock <= p.lowStockThreshold,
      }));
    } catch (error) {
      console.error('[InventorySyncService] Error getting low stock products:', error);
      return [];
    }
  }
}

// Export singleton instance
export const inventorySyncService = new InventorySyncService();
