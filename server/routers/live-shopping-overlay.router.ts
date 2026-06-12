/**
 * Live Shopping Overlay Router
 * tRPC procedures for live shopping product management
 */

import { router, protectedProcedure } from '../_core/trpc';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { z } from 'zod';
import { eq, and, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { realtimeEventsService } from '../services/realtime-events.service';

export const liveShoppingOverlayRouter = router({
  /**
   * Pin product to live session
   */
  pinProduct: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        productId: z.string(),
        isPrimary: z.boolean().default(false),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Verify session exists and user is host
        const session = await db.query.liveSessions.findFirst({
          where: eq(schema.liveSessions.id, input.sessionId as any),
        });

        if (!session) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Live session not found',
          });
        }

        if (session.hostId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the host can pin products',
          });
        }

        // Get product
        const product = await db.query.products.findFirst({
          where: eq(schema.products.id, input.productId as any),
        });

        if (!product) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Product not found',
          });
        }

        // If this is primary, unpin other primary products
        if (input.isPrimary) {
          await db
            .update(schema.pinnedProducts)
            .set({ isPrimary: false })
            .where(
              and(
                eq(schema.pinnedProducts.sessionId, input.sessionId as any),
                eq(schema.pinnedProducts.isPrimary, true)
              )
            );
        }

        // Create pinned product
        const pinnedProduct = await db.insert(schema.pinnedProducts).values({
          sessionId: input.sessionId as any,
          productId: input.productId as any,
          hostId: ctx.user.id as any,
          pinnedAt: new Date(),
          isActive: true,
          isPrimary: input.isPrimary,
          productSnapshot: {
            id: product.id,
            name: product.name,
            description: product.description,
            price: product.basePrice,
            image: product.primaryImage,
            stock: product.availableStock,
            category: product.categoryId,
          },
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Broadcast event
        await realtimeEventsService.broadcastProductPinned(
          input.sessionId,
          pinnedProduct.id,
          product.id,
          product.name,
          product.primaryImage || '',
          parseFloat(product.basePrice?.toString() || '0')
        );

        return {
          success: true,
          pinnedProductId: pinnedProduct.id,
        };
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error pinning product:', error);
        throw error;
      }
    }),

  /**
   * Unpin product from live session
   */
  unpinProduct: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        pinnedProductId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Verify session and authorization
        const session = await db.query.liveSessions.findFirst({
          where: eq(schema.liveSessions.id, input.sessionId as any),
        });

        if (!session || session.hostId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Not authorized to unpin products',
          });
        }

        // Get pinned product
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: eq(schema.pinnedProducts.id, input.pinnedProductId as any),
          with: { product: true },
        });

        if (!pinnedProduct) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Pinned product not found',
          });
        }

        // Update pinned product
        await db
          .update(schema.pinnedProducts)
          .set({
            isActive: false,
            unpinnedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.pinnedProducts.id, input.pinnedProductId as any));

        // Broadcast event
        await realtimeEventsService.broadcastProductUnpinned(
          input.sessionId,
          input.pinnedProductId,
          pinnedProduct.productId,
          pinnedProduct.product?.name || 'Unknown Product'
        );

        return { success: true };
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error unpinning product:', error);
        throw error;
      }
    }),

  /**
   * Get active pinned products for session
   */
  getActivePinnedProducts: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ input }) => {
      try {
        const pinnedProducts = await db.query.pinnedProducts.findMany({
          where: and(
            eq(schema.pinnedProducts.sessionId, input.sessionId as any),
            eq(schema.pinnedProducts.isActive, true)
          ),
          with: {
            product: true,
          },
          orderBy: (table: any) => [table.isPrimary, table.displayOrder],
        });

        return pinnedProducts.map((pp: any) => ({
          id: pp.id,
          productId: pp.productId,
          productName: pp.product?.name,
          productImage: pp.product?.primaryImage,
          price: pp.product?.basePrice,
          stock: pp.product?.availableStock,
          impressions: pp.impressions,
          clicks: pp.clicks,
          purchases: pp.purchases,
          totalRevenue: pp.totalRevenue,
          isPrimary: pp.isPrimary,
          pinnedAt: pp.pinnedAt,
        }));
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error fetching pinned products:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch pinned products',
        });
      }
    }),

  /**
   * Update product stock during live session
   */
  updateProductStock: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        pinnedProductId: z.string(),
        quantity: z.number().int(),
        reason: z.enum(['purchase', 'restock', 'adjustment', 'manual']),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Verify session
        const session = await db.query.liveSessions.findFirst({
          where: eq(schema.liveSessions.id, input.sessionId as any),
        });

        if (!session || session.hostId !== ctx.user.id) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Not authorized to update stock',
          });
        }

        // Get pinned product
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: eq(schema.pinnedProducts.id, input.pinnedProductId as any),
          with: { product: true },
        });

        if (!pinnedProduct) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Pinned product not found',
          });
        }

        const product = pinnedProduct.product;
        const previousStock = product?.availableStock || 0;
        const newStock = Math.max(0, previousStock - input.quantity);

        // Update product stock
        await db
          .update(schema.products)
          .set({
            availableStock: newStock,
            updatedAt: new Date(),
          })
          .where(eq(schema.products.id, product!.id));

        // Broadcast event
        await realtimeEventsService.broadcastInventoryUpdated(
          input.sessionId,
          input.pinnedProductId,
          product!.id,
          previousStock,
          newStock,
          input.reason
        );

        return {
          success: true,
          previousStock,
          newStock,
        };
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error updating stock:', error);
        throw error;
      }
    }),

  /**
   * Get session activity feed
   */
  getActivityFeed: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      try {
        const activities = await db.query.salesActivityLog.findMany({
          where: and(
            eq(schema.salesActivityLog.sessionId, input.sessionId as any),
            eq(schema.salesActivityLog.isPublic, true)
          ),
          orderBy: (table: any) => [desc(table.createdAt)],
          limit: input.limit,
        });

        return activities.map((activity: any) => ({
          id: activity.id,
          type: activity.activityType,
          displayName: activity.displayName,
          displayImage: activity.displayImage,
          quantity: activity.quantity,
          amount: activity.amount,
          timestamp: activity.createdAt,
        }));
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error fetching activity feed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch activity feed',
        });
      }
    }),

  /**
   * Get session statistics
   */
  getSessionStats: protectedProcedure
    .input(z.object({ sessionId: z.string() }))
    .query(async ({ input }) => {
      try {
        const stats = await realtimeEventsService.getSessionStats(input.sessionId);
        return stats;
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error fetching session stats:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch session statistics',
        });
      }
    }),

  /**
   * Record product impression
   */
  recordImpression: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        pinnedProductId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        await db
          .update(schema.pinnedProducts)
          .set({
            impressions: (await db.query.pinnedProducts.findFirst({
              where: eq(schema.pinnedProducts.id, input.pinnedProductId as any),
            })).then((p: any) => (p?.impressions || 0) + 1),
          })
          .where(eq(schema.pinnedProducts.id, input.pinnedProductId as any));

        return { success: true };
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error recording impression:', error);
        // Don't throw - impressions are not critical
        return { success: false };
      }
    }),

  /**
   * Record product click
   */
  recordClick: protectedProcedure
    .input(
      z.object({
        sessionId: z.string(),
        pinnedProductId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: eq(schema.pinnedProducts.id, input.pinnedProductId as any),
        });

        if (pinnedProduct) {
          await db
            .update(schema.pinnedProducts)
            .set({
              clicks: (pinnedProduct.clicks || 0) + 1,
            })
            .where(eq(schema.pinnedProducts.id, input.pinnedProductId as any));
        }

        return { success: true };
      } catch (error) {
        console.error('[LiveShoppingOverlayRouter] Error recording click:', error);
        return { success: false };
      }
    }),
});

export default liveShoppingOverlayRouter;
