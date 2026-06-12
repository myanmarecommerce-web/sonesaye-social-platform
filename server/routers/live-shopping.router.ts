import { z } from 'zod';
import { protectedProcedure, publicProcedure, router } from '../_core/trpc';
import { TRPCError } from '@trpc/server';
import { eq, and, desc, asc } from 'drizzle-orm';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { users } from '../../drizzle/schema';

/**
 * Live Shopping Router
 * Handles all live shopping operations including product pinning, purchases, and stock management
 */

// ============================================================================
// TYPES & SCHEMAS
// ============================================================================

const PinProductSchema = z.object({
  sessionId: z.string().uuid(),
  productId: z.string().uuid(),
  displayDuration: z.number().optional(),
  isPrimary: z.boolean().default(false),
});

const UnpinProductSchema = z.object({
  pinnedProductId: z.string().uuid(),
  reason: z.enum(['manual', 'duration_expired', 'stream_ended', 'stock_exhausted']).default('manual'),
});

const PurchaseProductSchema = z.object({
  pinnedProductId: z.string().uuid(),
  quantity: z.number().int().min(1).max(1000),
  shippingAddress: z.object({
    fullName: z.string().min(1),
    phone: z.string().min(1),
    address: z.string().min(1),
    city: z.string().min(1),
    state: z.string().optional(),
    zipCode: z.string().optional(),
  }).optional(),
});

const GetPinnedProductsSchema = z.object({
  sessionId: z.string().uuid(),
  limit: z.number().int().min(1).max(100).default(10),
  offset: z.number().int().min(0).default(0),
});

const GetSalesActivitySchema = z.object({
  sessionId: z.string().uuid(),
  limit: z.number().int().min(1).max(50).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// ROUTER DEFINITION
// ============================================================================

export const liveShoppingRouter = router({
  /**
   * Pin a product during live stream (Host only)
   */
  pinProduct: protectedProcedure
    .input(PinProductSchema)
    .mutation(async ({ input, ctx }) => {
      const { sessionId, productId, isPrimary } = input;
      const userId = ctx.user.id;

      // Get session
      const sessions = await db
        .select()
        .from(schema.liveSessions)
        .where(eq(schema.liveSessions.id, sessionId as any))
        .limit(1);

      const session = sessions[0];

      if (!session) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Live session not found',
        });
      }

      // Verify host ownership
      if (session.sellerId !== userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the host can pin products',
        });
      }

      // Get product details
      const products = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, productId as any))
        .limit(1);

      const product = products[0];

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Product not found',
        });
      }

      // Create pinned product record
      const now = new Date();
      const productSnapshot = {
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        primaryImage: product.primaryImage,
        availableStock: product.availableStock,
        category: product.categoryId,
      };

      const result = await db.insert(schema.pinnedProducts).values({
        sessionId: sessionId as any,
        productId: productId as any,
        hostId: userId as any,
        pinnedAt: now,
        isActive: true,
        displayOrder: 0,
        isPrimary,
        impressions: 0,
        clicks: 0,
        purchases: 0,
        totalRevenue: '0' as any,
        productSnapshot: JSON.stringify(productSnapshot) as any,
        createdAt: now,
        updatedAt: now,
      }).returning();

      const pinnedProduct = result[0];

      // Create activity log
      await db.insert(schema.salesActivityLog).values({
        sessionId: sessionId as any,
        activityType: 'product_pinned',
        productId: productId as any,
        pinnedProductId: pinnedProduct.id,
        displayName: product.name,
        displayImage: product.primaryImage,
        isPublic: true,
        isNotifiable: true,
        metadata: JSON.stringify({ isPrimary }) as any,
        createdAt: now,
      });

      return {
        id: pinnedProduct.id,
        sessionId: pinnedProduct.sessionId,
        productId: pinnedProduct.productId,
        pinnedAt: pinnedProduct.pinnedAt,
        isActive: pinnedProduct.isActive,
        isPrimary: pinnedProduct.isPrimary,
      };
    }),

  /**
   * Unpin a product (Host only)
   */
  unpinProduct: protectedProcedure
    .input(UnpinProductSchema)
    .mutation(async ({ input, ctx }) => {
      const { pinnedProductId, reason } = input;
      const userId = ctx.user.id;

      // Get pinned product
      const pinnedProducts = await db
        .select()
        .from(schema.pinnedProducts)
        .where(eq(schema.pinnedProducts.id, pinnedProductId as any))
        .limit(1);

      const pinnedProduct = pinnedProducts[0];

      if (!pinnedProduct) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Pinned product not found',
        });
      }

      // Verify host ownership
      if (pinnedProduct.hostId !== userId) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the host can unpin products',
        });
      }

      const now = new Date();

      // Update pinned product
      await db.update(schema.pinnedProducts)
        .set({
          isActive: false,
          unpinnedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.pinnedProducts.id, pinnedProductId as any));

      // Create activity log
      const productResults = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, pinnedProduct.productId))
        .limit(1);

      const product = productResults[0];

      await db.insert(schema.salesActivityLog).values({
        sessionId: pinnedProduct.sessionId,
        activityType: 'product_unpinned',
        productId: pinnedProduct.productId,
        pinnedProductId,
        displayName: product?.name || 'Unknown Product',
        displayImage: product?.primaryImage,
        isPublic: true,
        isNotifiable: false,
        metadata: JSON.stringify({ reason }) as any,
        createdAt: now,
      });

      return {
        id: pinnedProductId,
        unpinnedAt: now,
        reason,
      };
    }),

  /**
   * Purchase a pinned product
   */
  purchaseProduct: protectedProcedure
    .input(PurchaseProductSchema)
    .mutation(async ({ input, ctx }) => {
      const { pinnedProductId, quantity, shippingAddress } = input;
      const userId = ctx.user.id;

      // Get pinned product
      const pinnedProducts = await db
        .select()
        .from(schema.pinnedProducts)
        .where(eq(schema.pinnedProducts.id, pinnedProductId as any))
        .limit(1);

      const pinnedProduct = pinnedProducts[0];

      if (!pinnedProduct) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Pinned product not found',
        });
      }

      if (!pinnedProduct.isActive) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This product is no longer available',
        });
      }

      // Get product details
      const productResults = await db
        .select()
        .from(schema.products)
        .where(eq(schema.products.id, pinnedProduct.productId))
        .limit(1);

      const product = productResults[0];

      if (!product) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Product not found',
        });
      }

      // Check stock
      if ((product.availableStock || 0) < quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Insufficient stock. Available: ${product.availableStock}`,
        });
      }

      const now = new Date();
      const unitPrice = Number(product.basePrice);
      const totalPrice = unitPrice * quantity;

      // Create purchase record
      const purchaseResult = await db.insert(schema.liveShoppingPurchases).values({
        sessionId: pinnedProduct.sessionId,
        pinnedProductId,
        buyerId: userId as any,
        quantity,
        unitPrice: unitPrice.toString() as any,
        totalPrice: totalPrice.toString() as any,
        currency: 'MMK',
        paymentStatus: 'pending',
        orderStatus: 'confirmed',
        shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null as any,
        createdAt: now,
        updatedAt: now,
      }).returning();

      const purchase = purchaseResult[0];

      // Update product stock
      const newStock = (product.availableStock || 0) - quantity;
      await db.update(schema.products)
        .set({ 
          availableStock: newStock,
          totalStock: (product.totalStock || 0) - quantity,
        })
        .where(eq(schema.products.id, pinnedProduct.productId));

      // Create stock snapshot
      await db.insert(schema.stockSnapshots).values({
        sessionId: pinnedProduct.sessionId,
        pinnedProductId,
        previousStock: product.availableStock || 0,
        newStock,
        changeQuantity: -quantity,
        changeReason: 'purchase',
        relatedPurchaseId: purchase.id,
        createdAt: now,
      });

      // Update pinned product stats
      await db.update(schema.pinnedProducts)
        .set({
          purchases: (pinnedProduct.purchases || 0) + 1,
          totalRevenue: ((Number(pinnedProduct.totalRevenue) || 0) + totalPrice).toString() as any,
          updatedAt: now,
        })
        .where(eq(schema.pinnedProducts.id, pinnedProductId));

      // Create activity log
      const buyerResults = await db
        .select()
        .from(users)
        .where(eq(users.id, userId as any))
        .limit(1);

      const buyer = buyerResults[0];

      await db.insert(schema.salesActivityLog).values({
        sessionId: pinnedProduct.sessionId,
        activityType: 'purchase',
        productId: pinnedProduct.productId,
        pinnedProductId,
        buyerId: userId as any,
        quantity,
        amount: totalPrice.toString() as any,
        displayName: buyer?.displayName || 'Customer',
        displayImage: buyer?.avatar,
        isPublic: true,
        isNotifiable: true,
        metadata: JSON.stringify({ purchaseId: purchase.id }) as any,
        createdAt: now,
      });

      return {
        id: purchase.id,
        pinnedProductId,
        quantity,
        totalPrice,
        status: 'confirmed',
        createdAt: now,
      };
    }),

  /**
   * Get all pinned products for a live session
   */
  getPinnedProducts: publicProcedure
    .input(GetPinnedProductsSchema)
    .query(async ({ input }) => {
      const { sessionId, limit, offset } = input;

      const pinnedProducts = await db
        .select()
        .from(schema.pinnedProducts)
        .where(
          and(
            eq(schema.pinnedProducts.sessionId, sessionId as any),
            eq(schema.pinnedProducts.isActive, true)
          )
        )
        .orderBy(desc(schema.pinnedProducts.isPrimary), asc(schema.pinnedProducts.displayOrder))
        .limit(limit)
        .offset(offset);

      return pinnedProducts.map((p: any) => ({
        ...p,
        productSnapshot: p.productSnapshot ? JSON.parse(p.productSnapshot) : {},
      }));
    }),

  /**
   * Get sales activity feed
   */
  getSalesActivity: publicProcedure
    .input(GetSalesActivitySchema)
    .query(async ({ input }) => {
      const { sessionId, limit, offset } = input;

      const activities = await db
        .select()
        .from(schema.salesActivityLog)
        .where(
          and(
            eq(schema.salesActivityLog.sessionId, sessionId as any),
            eq(schema.salesActivityLog.isPublic, true)
          )
        )
        .orderBy(desc(schema.salesActivityLog.createdAt))
        .limit(limit)
        .offset(offset);

      return activities.map((a: any) => ({
        ...a,
        metadata: a.metadata ? JSON.parse(a.metadata) : {},
      }));
    }),

  /**
   * Get purchase history for a user
   */
  getUserPurchaseHistory: protectedProcedure
    .input(z.object({
      limit: z.number().int().min(1).max(100).default(20),
      offset: z.number().int().min(0).default(0),
    }))
    .query(async ({ input, ctx }) => {
      const { limit, offset } = input;
      const userId = ctx.user.id;

      const purchases = await db
        .select()
        .from(schema.liveShoppingPurchases)
        .where(eq(schema.liveShoppingPurchases.buyerId, userId as any))
        .orderBy(desc(schema.liveShoppingPurchases.createdAt))
        .limit(limit)
        .offset(offset);

      return purchases.map((p: any) => ({
        ...p,
        shippingAddress: p.shippingAddress ? JSON.parse(p.shippingAddress) : null,
      }));
    }),

  /**
   * Get session statistics
   */
  getSessionStats: publicProcedure
    .input(z.object({ sessionId: z.string().uuid() }))
    .query(async ({ input }) => {
      const { sessionId } = input;

      const sessions = await db
        .select()
        .from(schema.liveSessions)
        .where(eq(schema.liveSessions.id, sessionId as any))
        .limit(1);

      const session = sessions[0];

      if (!session) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Session not found',
        });
      }

      const purchases = await db
        .select()
        .from(schema.liveShoppingPurchases)
        .where(eq(schema.liveShoppingPurchases.sessionId, sessionId as any));

      const totalRevenue = purchases.reduce((sum: number, p: any) => sum + Number(p.totalPrice), 0);
      const averageOrderValue = purchases.length > 0 ? totalRevenue / purchases.length : 0;

      return {
        sessionId: session.id,
        totalSales: totalRevenue,
        totalTransactions: purchases.length,
        totalProductsPinned: session.productsSold || 0,
        averageOrderValue,
        totalPurchases: purchases.length,
      };
    }),
});
