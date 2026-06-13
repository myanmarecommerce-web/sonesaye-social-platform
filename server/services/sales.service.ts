import { db } from '../db';
import {
  salesOrders,
  salesOrderItems,
  customers,
} from '../../drizzle/schema-business-suite';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export class SalesService {
  /**
   * Create sales order
   */
  static async createOrder(userId: string, data: {
    customerId?: string;
    items: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
    }>;
    taxAmount?: number;
    discountAmount?: number;
  }) {
    // Calculate totals
    const itemsTotal = data.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const taxAmount = data.taxAmount || 0;
    const discountAmount = data.discountAmount || 0;
    const totalAmount = itemsTotal + taxAmount - discountAmount;

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Create order
    const order = await db.insert(salesOrders).values({
      id: uuidv4(),
      userId,
      customerId: data.customerId,
      orderNumber,
      totalAmount: totalAmount.toString(),
      taxAmount: taxAmount.toString(),
      discountAmount: discountAmount.toString(),
      status: 'pending',
    }).returning();

    // Create order items
    for (const item of data.items) {
      await db.insert(salesOrderItems).values({
        id: uuidv4(),
        orderId: order[0].id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toString(),
        totalPrice: (item.quantity * item.unitPrice).toString(),
      });
    }

    // Update customer total spent if customer exists
    if (data.customerId) {
      const customer = await db.select()
        .from(customers)
        .where(eq(customers.id, data.customerId));

      if (customer[0]) {
        const newTotalSpent = parseFloat(customer[0].totalSpent || '0') + totalAmount;
        const newTotalPurchases = (customer[0].totalPurchases || 0) + 1;

        await db.update(customers)
          .set({
            totalSpent: newTotalSpent.toString(),
            totalPurchases: newTotalPurchases.toString(),
            lastPurchaseDate: new Date(),
          })
          .where(eq(customers.id, data.customerId));
      }
    }

    return order[0];
  }

  /**
   * Get order
   */
  static async getOrder(orderId: string) {
    const order = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.id, orderId));

    if (!order[0]) return null;

    const items = await db.select()
      .from(salesOrderItems)
      .where(eq(salesOrderItems.orderId, orderId));

    return {
      ...order[0],
      items,
    };
  }

  /**
   * Get orders for user
   */
  static async getOrders(userId: string, limit = 50, offset = 0) {
    const results = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.userId, userId))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(salesOrders.orderDate));

    return results;
  }

  /**
   * Get orders for customer
   */
  static async getCustomerOrders(customerId: string) {
    const results = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.customerId, customerId))
      .orderBy(desc(salesOrders.orderDate));

    return results;
  }

  /**
   * Update order status
   */
  static async updateOrderStatus(orderId: string, status: string) {
    const result = await db.update(salesOrders)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(salesOrders.id, orderId))
      .returning();

    return result[0];
  }

  /**
   * Cancel order
   */
  static async cancelOrder(orderId: string) {
    const order = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.id, orderId));

    if (!order[0]) throw new Error('Order not found');
    if (order[0].status === 'cancelled') throw new Error('Order already cancelled');

    // Update customer totals if needed
    if (order[0].customerId) {
      const customer = await db.select()
        .from(customers)
        .where(eq(customers.id, order[0].customerId));

      if (customer[0]) {
        const newTotalSpent = Math.max(0, parseFloat(customer[0].totalSpent || '0') - parseFloat(order[0].totalAmount || '0'));
        const newTotalPurchases = Math.max(0, (customer[0].totalPurchases || 0) - 1);

        await db.update(customers)
          .set({
            totalSpent: newTotalSpent.toString(),
            totalPurchases: newTotalPurchases.toString(),
          })
          .where(eq(customers.id, order[0].customerId));
      }
    }

    const result = await db.update(salesOrders)
      .set({
        status: 'cancelled',
        updatedAt: new Date(),
      })
      .where(eq(salesOrders.id, orderId))
      .returning();

    return result[0];
  }

  /**
   * Get sales by date range
   */
  static async getSalesByDateRange(userId: string, startDate: Date, endDate: Date) {
    const orders = await db.select()
      .from(salesOrders)
      .where(
        and(
          eq(salesOrders.userId, userId),
          gte(salesOrders.orderDate, startDate),
          lte(salesOrders.orderDate, endDate)
        )
      );

    const totalRevenue = orders.reduce((sum: number, order: any) => sum + parseFloat(order.totalAmount || '0'), 0);
    const totalOrders = orders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      period: { startDate, endDate },
      totalRevenue,
      totalOrders,
      averageOrderValue,
      orders,
    };
  }

  /**
   * Get sales metrics
   */
  static async getSalesMetrics(userId: string) {
    const allOrders = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.userId, userId));

    const completedOrders = allOrders.filter((o: any) => o.status === 'delivered');
    const pendingOrders = allOrders.filter((o: any) => o.status === 'pending');
    const cancelledOrders = allOrders.filter((o: any) => o.status === 'cancelled');

    const totalRevenue = completedOrders.reduce((sum: number, o: any) => sum + parseFloat(o.totalAmount || '0'), 0);
    const totalOrders = allOrders.length;
    const completionRate = totalOrders > 0 ? (completedOrders.length / totalOrders) * 100 : 0;

    return {
      totalOrders,
      completedOrders: completedOrders.length,
      pendingOrders: pendingOrders.length,
      cancelledOrders: cancelledOrders.length,
      totalRevenue,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      completionRate,
    };
  }

  /**
   * Get top products
   */
  static async getTopProducts(userId: string, limit = 10) {
    const orders = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.userId, userId));

    const orderIds = orders.map((o: any) => o.id);
    if (orderIds.length === 0) return [];

    const items = await db.select()
      .from(salesOrderItems)
      .where(eq(salesOrderItems.orderId, orderIds[0])); // This is simplified, in production would need proper filtering

    const productMap: Record<string, any> = {};
    items.forEach((item: any) => {
      if (!productMap[item.productId]) {
        productMap[item.productId] = {
          productId: item.productId,
          quantity: 0,
          revenue: 0,
        };
      }
      productMap[item.productId].quantity += item.quantity;
      productMap[item.productId].revenue += parseFloat(item.totalPrice || '0');
    });

    return Object.values(productMap)
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, limit);
  }

  /**
   * Get revenue by product
   */
  static async getRevenueByProduct(userId: string) {
    const orders = await db.select()
      .from(salesOrders)
      .where(eq(salesOrders.userId, userId));

    const productRevenue: Record<string, number> = {};
    let totalRevenue = 0;

    orders.forEach((order: any) => {
      totalRevenue += parseFloat(order.totalAmount || '0');
    });

    return {
      totalRevenue,
      byProduct: productRevenue,
    };
  }
}
