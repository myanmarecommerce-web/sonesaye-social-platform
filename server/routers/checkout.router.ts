/**
 * Checkout Router
 * tRPC procedures for checkout, payment, and order management
 */

import { router, protectedProcedure, publicProcedure } from '../_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';
import { PaymentProcessorService } from '../services/payment-processor.service';
import { InventoryReservationService } from '../services/inventory-reservation.service';
import { WalletService } from '../services/wallet.service';

/**
 * Checkout Router
 */
export const checkoutRouter = router({
  /**
   * Initialize checkout session
   */
  initializeCheckout: protectedProcedure
    .input(
      z.object({
        pinnedProductId: z.string().uuid(),
        quantity: z.number().int().min(1),
        variantSelections: z.record(z.string(), z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Fetch pinned product
        const pinnedProduct = await db.query.pinnedProducts.findFirst({
          where: eq(schema.pinnedProducts.id, input.pinnedProductId as any),
          with: {
            session: true,
            product: true,
          },
        });

        if (!pinnedProduct) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Product not found',
          });
        }

        if (!pinnedProduct.isActive) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Product is no longer available',
          });
        }

        // Check available stock
        const availableStock = await InventoryReservationService.getAvailableStock(
          input.pinnedProductId
        );

        if (availableStock < input.quantity) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Insufficient stock. Available: ${availableStock}, Requested: ${input.quantity}`,
          });
        }

        // Calculate total amount
        const productPrice = parseFloat(pinnedProduct.product.basePrice.toString());
        const totalAmount = productPrice * input.quantity;

        // Create checkout session
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
        const checkoutSession = await db
          .insert(schema.checkoutSessions)
          .values({
            sessionId: pinnedProduct.sessionId,
            buyerId: ctx.user.id as any,
            pinnedProductId: input.pinnedProductId as any,
            quantity: input.quantity,
            variantSelections: input.variantSelections
              ? JSON.stringify(input.variantSelections)
              : null,
            totalAmount: totalAmount.toString(),
            status: 'pending',
            paymentMethod: 'wallet', // default
            expiresAt,
          })
          .returning();

        if (!checkoutSession[0]) {
          throw new Error('Failed to create checkout session');
        }

        // Reserve inventory
        const reservation = await InventoryReservationService.reserveInventory({
          checkoutSessionId: checkoutSession[0].id as string,
          pinnedProductId: input.pinnedProductId,
          quantity: input.quantity,
          variantSelections: input.variantSelections as Record<string, string> | undefined,
        });

        return {
          checkoutSessionId: checkoutSession[0].id,
          reservationId: reservation.reservationId,
          totalAmount,
          productName: pinnedProduct.product.name,
          productImage: pinnedProduct.product.primaryImage,
          quantity: input.quantity,
          expiresIn: 15 * 60, // seconds
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Checkout initialization failed',
        });
      }
    }),

  /**
   * Process payment
   */
  processPayment: protectedProcedure
    .input(
      z.object({
        checkoutSessionId: z.string().uuid(),
        paymentMethod: z.enum(['wallet', 'card', 'bank_transfer']),
        paymentGateway: z.string().optional(),
        shippingAddress: z.object({
          fullName: z.string().min(1),
          phone: z.string().min(1),
          address: z.string().min(1),
          city: z.string().min(1),
          state: z.string().min(1),
          zipCode: z.string().min(1),
        }),
        useBiometric: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Fetch checkout session
        const checkoutSession = await db.query.checkoutSessions.findFirst({
          where: and(
            eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
            eq(schema.checkoutSessions.buyerId, ctx.user.id as any)
          ),
          with: {
            pinnedProduct: true,
          },
        });

        if (!checkoutSession) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Checkout session not found',
          });
        }

        // Check expiration
        if (checkoutSession.expiresAt && new Date() > checkoutSession.expiresAt) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Checkout session expired',
          });
        }

        const amount = parseFloat(checkoutSession?.totalAmount?.toString() || '0');

        // Process payment
        const paymentResult = await PaymentProcessorService.processPayment({
          checkoutSessionId: input.checkoutSessionId,
          amount,
          currency: 'MMK',
          paymentMethod: input.paymentMethod,
          paymentGateway: input.paymentGateway,
          userId: ctx.user.id,
        });

        if (!paymentResult.success) {
          // Update checkout status to failed
          await db
            .update(schema.checkoutSessions)
            .set({
              status: 'failed',
              updatedAt: new Date(),
            })
            .where(eq(schema.checkoutSessions.id, input.checkoutSessionId as any));

          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: paymentResult.message || 'Payment processing failed',
          });
        }

        // Save shipping address
        await db.insert(schema.shippingAddresses).values({
          checkoutSessionId: input.checkoutSessionId as any,
          ...input.shippingAddress,
          country: 'MM',
        });

        // Finalize inventory reservation
        const reservation = await db.query.inventoryReservations.findFirst({
          where: eq(schema.inventoryReservations.checkoutSessionId, input.checkoutSessionId as any),
        });

        if (reservation) {
          await InventoryReservationService.finalizeReservation(reservation.id as string);
        }

        // Update checkout session
        await db
          .update(schema.checkoutSessions)
          .set({
            status: 'completed',
            paymentMethod: input.paymentMethod,
            paymentGateway: input.paymentGateway,
            biometricUsed: input.useBiometric || false,
            updatedAt: new Date(),
          })
          .where(eq(schema.checkoutSessions.id, input.checkoutSessionId as any));

        // Create order confirmation
        const confirmationCode = generateConfirmationCode();
        const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        const estimatedDelivery = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 days

        const orderConfirmation = await db
          .insert(schema.orderConfirmations)
          .values({
            checkoutSessionId: input.checkoutSessionId as any,
            orderId,
            confirmationCode,
            estimatedDelivery,
          })
          .returning();

        // Record purchase in live shopping
        await db.insert(schema.liveShoppingPurchases).values({
          sessionId: checkoutSession.sessionId,
          pinnedProductId: checkoutSession.pinnedProductId,
          buyerId: ctx.user.id as any,
          quantity: checkoutSession.quantity,
          unitPrice: parseFloat(checkoutSession.totalAmount.toString()) / checkoutSession.quantity,
          totalPrice: checkoutSession.totalAmount,
          currency: 'MMK',
          paymentStatus: 'completed',
          orderStatus: 'confirmed',
          shippingAddress: JSON.stringify(input.shippingAddress),
        });

        return {
          success: true,
          confirmationCode,
          orderId,
          estimatedDelivery: estimatedDelivery.toISOString(),
          amount,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Payment processing failed',
        });
      }
    }),

  /**
   * Get checkout session details
   */
  getCheckoutSession: protectedProcedure
    .input(z.object({ checkoutSessionId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      try {
        const checkoutSession = await db.query.checkoutSessions.findFirst({
          where: and(
            eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
            eq(schema.checkoutSessions.buyerId, ctx.user.id as any)
          ),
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

        if (!checkoutSession) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Checkout session not found',
          });
        }

        return {
          ...checkoutSession,
          totalAmount: parseFloat(checkoutSession.totalAmount.toString()),
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch checkout session',
        });
      }
    }),

  /**
   * Cancel checkout session
   */
  cancelCheckout: protectedProcedure
    .input(z.object({ checkoutSessionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const checkoutSession = await db.query.checkoutSessions.findFirst({
          where: and(
            eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
            eq(schema.checkoutSessions.buyerId, ctx.user.id as any)
          ),
        });

        if (!checkoutSession) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Checkout session not found',
          });
        }

        // Release inventory reservation
        const reservation = await db.query.inventoryReservations.findFirst({
          where: eq(schema.inventoryReservations.checkoutSessionId, input.checkoutSessionId as any),
        });

        if (reservation && reservation.status === 'reserved') {
          await InventoryReservationService.releaseReservation(reservation.id as string);
        }

        // Update checkout session
        await db
          .update(schema.checkoutSessions)
          .set({
            status: 'cancelled',
            updatedAt: new Date(),
          })
          .where(eq(schema.checkoutSessions.id, input.checkoutSessionId as any));

        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to cancel checkout',
        });
      }
    }),

  /**
   * Get wallet balance
   */
  getWalletBalance: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await WalletService.getBalance(ctx.user.id);
    } catch (error) {
      if (error instanceof TRPCError) {
        throw error;
      }
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch wallet balance',
      });
    }
  }),

  /**
   * Get wallet transaction history
   */
  getWalletTransactions: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        return await WalletService.getTransactionHistory(ctx.user.id, input.limit, input.offset);
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch transaction history',
        });
      }
    }),
});

/**
 * Generate confirmation code
 */
function generateConfirmationCode(): string {
  return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}
