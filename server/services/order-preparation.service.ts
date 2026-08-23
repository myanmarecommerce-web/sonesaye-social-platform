/**
 * Order Preparation Service
 * Handles order creation, confirmation, and multi-business order grouping
 */

import { db } from '../db';
import * as schema from '../../drizzle/schema-marketplace';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

/**
 * Order preparation input
 */
export interface OrderPreparationInput {
  checkoutSessionId: string;
  userId: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
  paymentMethod: string;
  paymentGateway?: string;
}

/**
 * Order confirmation data
 */
export interface OrderConfirmationData {
  orderId: string;
  confirmationCode: string;
  estimatedDelivery: Date;
  totalAmount: number;
  currency: string;
  status: string;
}

/**
 * Multi-business order group
 */
export interface MultiBusinessOrderGroup {
  groupId: string;
  orders: OrderConfirmationData[];
  totalAmount: number;
  currency: string;
  createdAt: Date;
}

/**
 * Order Preparation Service
 */
export class OrderPreparationService {
  /**
   * Generate unique order ID
   */
  static generateOrderId(): string {
    return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  /**
   * Generate confirmation code
   */
  static generateConfirmationCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 12; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Calculate estimated delivery date
   */
  static calculateEstimatedDelivery(
    shippingMethod: string = 'standard',
    baseDate: Date = new Date()
  ): Date {
    const deliveryDays = {
      standard: 3,
      express: 1,
      overnight: 0,
    };

    const days = deliveryDays[shippingMethod as keyof typeof deliveryDays] || 3;
    const estimatedDelivery = new Date(baseDate);
    estimatedDelivery.setDate(estimatedDelivery.getDate() + days);

    // Skip weekends
    while (estimatedDelivery.getDay() === 0 || estimatedDelivery.getDay() === 6) {
      estimatedDelivery.setDate(estimatedDelivery.getDate() + 1);
    }

    return estimatedDelivery;
  }

  /**
   * Prepare order from checkout session
   */
  static async prepareOrder(input: OrderPreparationInput): Promise<OrderConfirmationData> {
    try {
      // Fetch checkout session
      const checkoutSession = await db.query.checkoutSessions.findFirst({
        where: and(
          eq(schema.checkoutSessions.id, input.checkoutSessionId as any),
          eq(schema.checkoutSessions.buyerId, input.userId as any)
        ),
        with: {
          pinnedProduct: {
            with: {
              product: true,
            },
          },
        },
      });

      if (!checkoutSession) {
        throw new Error('Checkout session not found');
      }

      // Generate order IDs
      const orderId = this.generateOrderId();
      const confirmationCode = this.generateConfirmationCode();
      const estimatedDelivery = this.calculateEstimatedDelivery('standard');

      // Create order confirmation
      const orderConfirmation = await db
        .insert(schema.orderConfirmations)
        .values({
          checkoutSessionId: input.checkoutSessionId as any,
          orderId,
          confirmationCode,
          estimatedDelivery,
        })
        .returning();

      if (!orderConfirmation[0]) {
        throw new Error('Failed to create order confirmation');
      }

      const totalAmount = parseFloat(checkoutSession.totalAmount.toString());

      return {
        orderId,
        confirmationCode,
        estimatedDelivery,
        totalAmount,
        currency: 'MMK',
        status: 'confirmed',
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Order preparation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Create order items from checkout session
   */
  static async createOrderItems(
    checkoutSessionId: string,
    orderId: string
  ): Promise<void> {
    try {
      const checkoutSession = await db.query.checkoutSessions.findFirst({
        where: eq(schema.checkoutSessions.id, checkoutSessionId as any),
        with: {
          pinnedProduct: {
            with: {
              product: true,
            },
          },
        },
      });

      if (!checkoutSession) {
        throw new Error('Checkout session not found');
      }

      // Create order item
      await db.insert(schema.orderItems).values({
        orderId: orderId as any,
        productId: checkoutSession.pinnedProduct.productId,
        quantity: checkoutSession.quantity,
        unitPrice: parseFloat(checkoutSession.totalAmount.toString()) / checkoutSession.quantity,
        totalPrice: checkoutSession.totalAmount,
        variantSelections: checkoutSession.variantSelections,
      });
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Order items creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Group multiple orders by business
   */
  static async groupOrdersByBusiness(
    checkoutSessionIds: string[],
    userId: string
  ): Promise<MultiBusinessOrderGroup> {
    try {
      const groupId = `GRP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      const orders: OrderConfirmationData[] = [];
      let totalAmount = 0;

      // Process each checkout session
      for (const sessionId of checkoutSessionIds) {
        const orderData = await this.prepareOrder({
          checkoutSessionId: sessionId,
          userId,
          shippingAddress: {
            fullName: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
          },
          paymentMethod: 'wallet',
        });

        orders.push(orderData);
        totalAmount += orderData.totalAmount;
      }

      return {
        groupId,
        orders,
        totalAmount,
        currency: 'MMK',
        createdAt: new Date(),
      };
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Order grouping failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Update order status
   */
  static async updateOrderStatus(
    orderId: string,
    status: string,
    notes?: string
  ): Promise<void> {
    try {
      await db
        .update(schema.orders)
        .set({
          status: status as any,
          notes,
          updatedAt: new Date(),
        })
        .where(eq(schema.orders.id, orderId as any));
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Order status update failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get order details
   */
  static async getOrderDetails(orderId: string) {
    try {
      const order = await db.query.orders.findFirst({
        where: eq(schema.orders.id, orderId as any),
        with: {
          items: true,
          confirmation: true,
          shippingAddress: true,
        },
      });

      if (!order) {
        throw new Error('Order not found');
      }

      return order;
    } catch (error) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Failed to fetch order: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Cancel order
   */
  static async cancelOrder(orderId: string, reason: string): Promise<void> {
    try {
      const order = await db.query.orders.findFirst({
        where: eq(schema.orders.id, orderId as any),
      });

      if (!order) {
        throw new Error('Order not found');
      }

      if (order.status === 'shipped' || order.status === 'delivered') {
        throw new Error('Cannot cancel shipped or delivered orders');
      }

      await this.updateOrderStatus(orderId, 'cancelled', reason);
    } catch (error) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Order cancellation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get user orders
   */
  static async getUserOrders(userId: string, limit: number = 20, offset: number = 0) {
    try {
      const orders = await db.query.orders.findMany({
        where: eq(schema.orders.buyerId, userId as any),
        limit,
        offset,
        orderBy: (orders: any, { desc }: any) => [desc(orders.createdAt)],
        with: {
          items: true,
          confirmation: true,
        },
      });

      return orders;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to fetch user orders: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }

  /**
   * Get order statistics
   */
  static async getOrderStatistics(userId: string) {
    try {
      const orders = await db.query.orders.findMany({
        where: eq(schema.orders.buyerId, userId as any),
      });

      const stats = {
        total: orders.length,
        pending: orders.filter((o: any) => o.status === 'pending').length,
        confirmed: orders.filter((o: any) => o.status === 'confirmed').length,
        shipped: orders.filter((o: any) => o.status === 'shipped').length,
        delivered: orders.filter((o: any) => o.status === 'delivered').length,
        cancelled: orders.filter((o: any) => o.status === 'cancelled').length,
        totalSpent: orders.reduce((sum: number, o: any) => sum + parseFloat(o.totalAmount.toString()), 0),
      };

      return stats;
    } catch (error) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to fetch order statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}

/**
 * Export singleton instance
 */
export const orderPreparationService = OrderPreparationService;
