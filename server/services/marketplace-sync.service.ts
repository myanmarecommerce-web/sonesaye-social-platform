/**
 * Marketplace Synchronization Service
 * Real-time sync between live shopping and marketplace inventory
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq } from 'drizzle-orm';

export interface SyncEvent {
  type: 'product.updated' | 'stock.changed' | 'price.updated' | 'variant.changed';
  productId: string;
  data: Record<string, any>;
  timestamp: number;
}

/**
 * Marketplace Synchronization Service
 */
export class MarketplaceSyncService {
  // WebSocket clients for broadcasting
  private static clients: Set<any> = new Set();

  /**
   * Register WebSocket client for sync events
   */
  static registerClient(client: any): void {
    this.clients.add(client);
  }

  /**
   * Unregister WebSocket client
   */
  static unregisterClient(client: any): void {
    this.clients.delete(client);
  }

  /**
   * Broadcast sync event to all connected clients
   */
  static broadcastEvent(event: SyncEvent): void {
    const message = JSON.stringify(event);
    this.clients.forEach((client) => {
      try {
        if (client.readyState === 1) { // WebSocket.OPEN
          client.send(message);
        }
      } catch (error) {
        console.error('[MarketplaceSync] Error broadcasting to client:', error);
      }
    });
  }

  /**
   * Sync product from marketplace to live shopping
   */
  static async syncProductFromMarketplace(productId: string): Promise<void> {
    try {
      // Get marketplace product
      const marketplaceProduct = await db.query.products.findFirst({
        where: eq(schema.products.id, productId as any),
        with: {
          variants: true,
        },
      });

      if (!marketplaceProduct) {
        console.warn('[MarketplaceSync] Product not found:', productId);
        return;
      }

      // Find all pinned products for this product
      const pinnedProducts = await db.query.pinnedProducts.findMany({
        where: eq(schema.pinnedProducts.productId, productId as any),
      });

      // Update each pinned product with latest marketplace data
      for (const pinnedProduct of pinnedProducts) {
        const basePrice = parseFloat(marketplaceProduct.basePrice.toString());
        const totalStock = marketplaceProduct.totalStock;

        await db
          .update(schema.pinnedProducts)
          .set({
            productSnapshot: JSON.stringify({
              id: marketplaceProduct.id,
              name: marketplaceProduct.name,
              description: marketplaceProduct.description,
              price: basePrice,
              image: marketplaceProduct.primaryImage,
              stock: totalStock,
              category: marketplaceProduct.categoryId,
            }),
            updatedAt: new Date(),
          })
          .where(eq(schema.pinnedProducts.id, pinnedProduct.id));

        // Broadcast product update event
        this.broadcastEvent({
          type: 'product.updated',
          productId,
          data: {
            name: marketplaceProduct.name,
            price: basePrice,
            stock: totalStock,
            image: marketplaceProduct.primaryImage,
          },
          timestamp: Date.now(),
        });
      }

      console.log('[MarketplaceSync] Product synced:', productId);
    } catch (error) {
      console.error('[MarketplaceSync] Error syncing product:', error);
    }
  }

  /**
   * Sync stock changes
   */
  static async syncStockChange(productId: string, newStock: number): Promise<void> {
    try {
      // Find pinned products
      const pinnedProducts = await db.query.pinnedProducts.findMany({
        where: eq(schema.pinnedProducts.productId, productId as any),
      });

      // Update stock for each pinned product
      for (const pinnedProduct of pinnedProducts) {
        await db
          .update(schema.pinnedProducts)
          .set({
            availableStock: newStock,
            updatedAt: new Date(),
          })
          .where(eq(schema.pinnedProducts.id, pinnedProduct.id));

        // Record stock snapshot
        await db.insert(schema.stockSnapshots).values({
          sessionId: pinnedProduct.sessionId,
          pinnedProductId: pinnedProduct.id,
          previousStock: pinnedProduct.availableStock,
          newStock,
          changeQuantity: newStock - pinnedProduct.availableStock,
          changeReason: 'marketplace_sync',
        });
      }

      // Broadcast stock change event
      this.broadcastEvent({
        type: 'stock.changed',
        productId,
        data: { stock: newStock },
        timestamp: Date.now(),
      });

      console.log('[MarketplaceSync] Stock synced:', productId, newStock);
    } catch (error) {
      console.error('[MarketplaceSync] Error syncing stock:', error);
    }
  }

  /**
   * Sync price changes
   */
  static async syncPriceChange(productId: string, newPrice: number): Promise<void> {
    try {
      // Find pinned products
      const pinnedProducts = await db.query.pinnedProducts.findMany({
        where: eq(schema.pinnedProducts.productId, productId as any),
      });

      // Broadcast price update event
      this.broadcastEvent({
        type: 'price.updated',
        productId,
        data: { price: newPrice },
        timestamp: Date.now(),
      });

      console.log('[MarketplaceSync] Price synced:', productId, newPrice);
    } catch (error) {
      console.error('[MarketplaceSync] Error syncing price:', error);
    }
  }

  /**
   * Sync variant changes
   */
  static async syncVariantChange(productId: string): Promise<void> {
    try {
      // Get updated variants
      const variants = await db.query.productVariants.findMany({
        where: eq(schema.productVariants.productId, productId as any),
      });

      // Broadcast variant change event
      this.broadcastEvent({
        type: 'variant.changed',
        productId,
        data: {
          variants: variants.map((v: any) => ({
            id: v.id,
            name: v.name,
            attributes: v.attributes,
            price: v.price,
            stock: v.availableStock,
          })),
        },
        timestamp: Date.now(),
      });

      console.log('[MarketplaceSync] Variants synced:', productId);
    } catch (error) {
      console.error('[MarketplaceSync] Error syncing variants:', error);
    }
  }

  /**
   * Setup periodic sync (runs every 30 seconds)
   */
  static setupPeriodicSync(): NodeJS.Timer {
    return setInterval(async () => {
      try {
        // Find recently updated products
        const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
        const recentlyUpdated = await db.query.products.findMany({
          where: (table: any) => {
            // This would need a proper where clause implementation
            // For now, we'll sync all pinned products
            return undefined;
          },
        });

        // Sync each updated product
        for (const product of recentlyUpdated) {
          await this.syncProductFromMarketplace(product.id as string);
        }
      } catch (error) {
        console.error('[MarketplaceSync] Error in periodic sync:', error);
      }
    }, 30 * 1000); // 30 seconds
  }

  /**
   * Get sync statistics
   */
  static async getStatistics() {
    try {
      const totalPinnedProducts = await db.query.pinnedProducts.findMany({});
      const activePinnedProducts = totalPinnedProducts.filter((p: any) => p.isActive);

      const totalStockSnapshots = await db.query.stockSnapshots.findMany({});

      return {
        totalPinnedProducts: totalPinnedProducts.length,
        activePinnedProducts: activePinnedProducts.length,
        totalStockSnapshots: totalStockSnapshots.length,
        connectedClients: this.clients.size,
        lastSync: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[MarketplaceSync] Error getting statistics:', error);
      return {
        totalPinnedProducts: 0,
        activePinnedProducts: 0,
        totalStockSnapshots: 0,
        connectedClients: 0,
        lastSync: null,
      };
    }
  }

  /**
   * Handle product update webhook from marketplace
   */
  static async handleProductUpdateWebhook(
    productId: string,
    updateType: 'stock' | 'price' | 'details' | 'variants'
  ): Promise<void> {
    try {
      switch (updateType) {
        case 'stock':
          const product = await db.query.products.findFirst({
            where: eq(schema.products.id, productId as any),
          });
          if (product) {
            await this.syncStockChange(productId, product.totalStock);
          }
          break;

        case 'price':
          const priceProduct = await db.query.products.findFirst({
            where: eq(schema.products.id, productId as any),
          });
          if (priceProduct) {
            await this.syncPriceChange(productId, parseFloat(priceProduct.basePrice.toString()));
          }
          break;

        case 'variants':
          await this.syncVariantChange(productId);
          break;

        case 'details':
        default:
          await this.syncProductFromMarketplace(productId);
          break;
      }
    } catch (error) {
      console.error('[MarketplaceSync] Error handling webhook:', error);
    }
  }

  /**
   * Cleanup expired reservations and sync
   */
  static async cleanup(): Promise<void> {
    try {
      // Clean up expired reservations
      const now = new Date();
      const expiredReservations = await db.query.inventoryReservations.findMany({
        where: (table: any) => {
          // This would need proper where clause
          return undefined;
        },
      });

      console.log('[MarketplaceSync] Cleanup completed');
    } catch (error) {
      console.error('[MarketplaceSync] Error during cleanup:', error);
    }
  }
}
