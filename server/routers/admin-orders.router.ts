/**
 * Admin Orders Router
 * Admin procedures for order management
 */

import { router, protectedProcedure, adminProcedure } from '../_core/trpc';
import { db } from '../db';
import { z } from 'zod';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and, desc, gte, lte } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const adminOrdersRouter = router({
  /**
   * Get all orders with pagination
   */
  getAllOrders: adminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
        status: z.enum(['pending', 'completed', 'cancelled']).optional(),
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const conditions: any[] = [];

        if (input.status) {
          conditions.push(eq(schema.checkoutSessions.status, input.status));
        }

        if (input.dateFrom) {
          conditions.push(gte(schema.checkoutSessions.createdAt, input.dateFrom));
        }

        if (input.dateTo) {
          conditions.push(lte(schema.checkoutSessions.createdAt, input.dateTo));
        }

        const orders = await db.query.checkoutSessions.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: desc(schema.checkoutSessions.createdAt),
          limit: input.limit,
          offset: input.offset,
          with: {
            pinnedProduct: {
              with: {
                product: true,
              },
            },
            shippingAddresses: true,
          },
        });

        return {
          orders,
          limit: input.limit,
          offset: input.offset,
        };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error fetching orders:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch orders',
        });
      }
    }),

  /**
   * Get order details
   */
  getOrderDetails: adminProcedure
    .input(z.object({ checkoutSessionId: z.string() }))
    .query(async ({ input }) => {
      try {
        const order = await db.query.checkoutSessions.findFirst({
          where: eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
          with: {
            pinnedProduct: {
              with: {
                product: true,
              },
            },
            shippingAddresses: true,
            reservations: true,
          },
        });

        if (!order) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Order not found',
          });
        }

        const confirmation = await db.query.orderConfirmations.findFirst({
          where: eq(schema.orderConfirmations.checkoutSessionId, input.checkoutSessionId as any),
        });

        const payments = await db.query.paymentTransactions.findMany({
          where: eq(schema.paymentTransactions.checkoutSessionId, input.checkoutSessionId as any),
        });

        return {
          order,
          confirmation,
          payments,
        };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error fetching order details:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch order details',
        });
      }
    }),

  /**
   * Update order status
   */
  updateOrderStatus: adminProcedure
    .input(
      z.object({
        checkoutSessionId: z.string(),
        status: z.enum(['pending', 'completed', 'cancelled']),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const order = await db.query.checkoutSessions.findFirst({
          where: eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
        });

        if (!order) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Order not found',
          });
        }

        await db
          .update(schema.checkoutSessions)
          .set({
            status: input.status,
            updatedAt: new Date(),
          })
          .where(eq(schema.checkoutSessions.id, input.checkoutSessionId as any));

        // Log action
        console.log('[AdminOrdersRouter] Order status updated:', {
          checkoutSessionId: input.checkoutSessionId,
          newStatus: input.status,
          adminId: ctx.user.id,
          notes: input.notes,
        });

        return { success: true };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error updating order status:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update order status',
        });
      }
    }),

  /**
   * Process refund
   */
  processRefund: adminProcedure
    .input(
      z.object({
        checkoutSessionId: z.string(),
        reason: z.string(),
        amount: z.number().positive(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const order = await db.query.checkoutSessions.findFirst({
          where: eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
        });

        if (!order) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Order not found',
          });
        }

        if (order.status !== 'completed') {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Only completed orders can be refunded',
          });
        }

        // Get buyer wallet
        const wallet = await db.query.walletAccounts.findFirst({
          where: eq(schema.walletAccounts.userId, order.buyerId as any),
        });

        if (!wallet) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Buyer wallet not found',
          });
        }

        // Add refund to wallet
        const newBalance = parseFloat(wallet.balance?.toString() || '0') + input.amount;

        await db
          .update(schema.walletAccounts)
          .set({
            balance: newBalance.toString(),
            updatedAt: new Date(),
          })
          .where(eq(schema.walletAccounts.id, wallet.id));

        // Record transaction
        await db.insert(schema.walletTransactions).values({
          walletId: wallet.id,
          type: 'refund',
          amount: input.amount.toString(),
          description: `Refund for order ${order.id}: ${input.reason}`,
          balanceBefore: wallet.balance?.toString() || '0',
          balanceAfter: newBalance.toString(),
          status: 'completed',
          relatedOrderId: order.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Update order status
        await db
          .update(schema.checkoutSessions)
          .set({
            status: 'cancelled',
            updatedAt: new Date(),
          })
          .where(eq(schema.checkoutSessions.id, input.checkoutSessionId as any));

        console.log('[AdminOrdersRouter] Refund processed:', {
          checkoutSessionId: input.checkoutSessionId,
          amount: input.amount,
          reason: input.reason,
          adminId: ctx.user.id,
        });

        return { success: true };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error processing refund:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to process refund',
        });
      }
    }),

  /**
   * Get sales statistics
   */
  getSalesStats: adminProcedure
    .input(
      z.object({
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const conditions: any[] = [eq(schema.checkoutSessions.status, 'completed')];

        if (input.dateFrom) {
          conditions.push(gte(schema.checkoutSessions.createdAt, input.dateFrom));
        }

        if (input.dateTo) {
          conditions.push(lte(schema.checkoutSessions.createdAt, input.dateTo));
        }

        const completedOrders = await db.query.checkoutSessions.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
        });

        const totalRevenue = completedOrders.reduce((sum: number, order: any) => {
          return sum + parseFloat(order.totalPrice?.toString() || '0');
        }, 0);

        const totalOrders = completedOrders.length;
        const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

        // Get top products
        const topProducts = await db.query.liveShoppingPurchases.findMany({
          limit: 10,
          orderBy: desc(schema.liveShoppingPurchases.createdAt),
        });

        return {
          totalRevenue,
          totalOrders,
          averageOrderValue,
          topProducts,
        };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error fetching sales stats:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch sales statistics',
        });
      }
    }),

  /**
   * Get payment reconciliation report
   */
  getPaymentReconciliation: adminProcedure
    .input(
      z.object({
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const conditions: any[] = [];

        if (input.dateFrom) {
          conditions.push(gte(schema.paymentTransactions.createdAt, input.dateFrom));
        }

        if (input.dateTo) {
          conditions.push(lte(schema.paymentTransactions.createdAt, input.dateTo));
        }

        const transactions = await db.query.paymentTransactions.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: desc(schema.paymentTransactions.createdAt),
        });

        const byStatus = {
          succeeded: 0,
          failed: 0,
          pending: 0,
        };

        const byMethod = {
          wallet: 0,
          card: 0,
          bank_transfer: 0,
        };

        let totalAmount = 0;

        transactions.forEach((txn: any) => {
          byStatus[txn.status as keyof typeof byStatus]++;
          byMethod[txn.paymentMethod as keyof typeof byMethod]++;
          if (txn.status === 'succeeded') {
            totalAmount += parseFloat(txn.amount?.toString() || '0');
          }
        });

        return {
          totalTransactions: transactions.length,
          totalAmount,
          byStatus,
          byMethod,
          transactions,
        };
      } catch (error) {
        console.error('[AdminOrdersRouter] Error fetching payment reconciliation:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch payment reconciliation',
        });
      }
    }),
});

export default adminOrdersRouter;
