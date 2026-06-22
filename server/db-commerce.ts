/**
 * Commerce Database Helpers
 * Query helpers for checkout, payment, and inventory operations
 */

import { db } from './db';
import * as schema from '../drizzle/schema-marketplace';
import { eq, and, desc, gt, lt } from 'drizzle-orm';

/**
 * Get checkout session with all related data
 */
export async function getCheckoutSessionWithDetails(checkoutSessionId: string) {
  return db.query.checkoutSessions.findFirst({
    where: eq(schema.checkoutSessions.id, checkoutSessionId as any),
    with: {
      pinnedProduct: {
        with: {
          product: true,
          session: true,
        },
      },
      shippingAddresses: true,
      reservations: true,
    },
  });
}

/**
 * Get user's recent checkouts
 */
export async function getUserRecentCheckouts(userId: string, limit: number = 10) {
  return db.query.checkoutSessions.findMany({
    where: eq(schema.checkoutSessions.buyerId, userId as any),
    orderBy: desc(schema.checkoutSessions.createdAt),
    limit,
    with: {
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get pending checkouts (not completed)
 */
export async function getPendingCheckouts(userId: string) {
  return db.query.checkoutSessions.findMany({
    where: and(
      eq(schema.checkoutSessions.buyerId, userId as any),
      eq(schema.checkoutSessions.status, 'pending')
    ),
    with: {
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get completed orders for user
 */
export async function getUserCompletedOrders(userId: string, limit: number = 20) {
  return db.query.checkoutSessions.findMany({
    where: and(
      eq(schema.checkoutSessions.buyerId, userId as any),
      eq(schema.checkoutSessions.status, 'completed')
    ),
    orderBy: desc(schema.checkoutSessions.createdAt),
    limit,
    with: {
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get order confirmation details
 */
export async function getOrderConfirmation(confirmationCode: string) {
  return db.query.orderConfirmations.findFirst({
    where: eq(schema.orderConfirmations.confirmationCode, confirmationCode),
    with: {
      checkoutSession: {
        with: {
          pinnedProduct: {
            with: {
              product: true,
            },
          },
          shippingAddresses: true,
        },
      },
    },
  });
}

/**
 * Get payment transaction details
 */
export async function getPaymentTransaction(transactionId: string) {
  return db.query.paymentTransactions.findFirst({
    where: eq(schema.paymentTransactions.id, transactionId as any),
    with: {
      checkoutSession: {
        with: {
          pinnedProduct: true,
        },
      },
    },
  });
}

/**
 * Get payment transactions for checkout
 */
export async function getCheckoutPaymentTransactions(checkoutSessionId: string) {
  return db.query.paymentTransactions.findMany({
    where: eq(schema.paymentTransactions.checkoutSessionId, checkoutSessionId as any),
    orderBy: desc(schema.paymentTransactions.createdAt),
  });
}

/**
 * Get inventory reservation details
 */
export async function getInventoryReservation(reservationId: string) {
  return db.query.inventoryReservations.findFirst({
    where: eq(schema.inventoryReservations.id, reservationId as any),
    with: {
      checkoutSession: true,
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get active reservations for product
 */
export async function getActiveReservationsForProduct(pinnedProductId: string) {
  const now = new Date();
  return db.query.inventoryReservations.findMany({
    where: and(
      eq(schema.inventoryReservations.pinnedProductId, pinnedProductId as any),
      eq(schema.inventoryReservations.status, 'reserved'),
      gt(schema.inventoryReservations.expiresAt, now)
    ),
  });
}

/**
 * Get wallet account for user
 */
export async function getUserWallet(userId: string) {
  return db.query.walletAccounts.findFirst({
    where: eq(schema.walletAccounts.userId, userId as any),
  });
}

/**
 * Get wallet transaction details
 */
export async function getWalletTransaction(transactionId: string) {
  return db.query.walletTransactions.findFirst({
    where: eq(schema.walletTransactions.id, transactionId as any),
  });
}

/**
 * Get wallet transactions for user
 */
export async function getUserWalletTransactions(
  userId: string,
  limit: number = 50,
  offset: number = 0
) {
  const wallet = await getUserWallet(userId);
  if (!wallet) return [];

  return db.query.walletTransactions.findMany({
    where: eq(schema.walletTransactions.walletId, wallet.id),
    orderBy: desc(schema.walletTransactions.createdAt),
    limit,
    offset,
  });
}

/**
 * Get shipping address for checkout
 */
export async function getCheckoutShippingAddress(checkoutSessionId: string) {
  return db.query.shippingAddresses.findFirst({
    where: eq(schema.shippingAddresses.checkoutSessionId, checkoutSessionId as any),
  });
}

/**
 * Get live shopping purchases for session
 */
export async function getSessionPurchases(sessionId: string) {
  return db.query.liveShoppingPurchases.findMany({
    where: eq(schema.liveShoppingPurchases.sessionId, sessionId as any),
    orderBy: desc(schema.liveShoppingPurchases.createdAt),
  });
}

/**
 * Get purchase statistics for session
 */
export async function getSessionPurchaseStats(sessionId: string) {
  const purchases = await getSessionPurchases(sessionId);

  const totalPurchases = purchases.length;
  const totalRevenue = purchases.reduce(
    (sum: number, p: any) => sum + parseFloat(p.totalPrice?.toString() || '0'),
    0
  );
  const averageOrderValue = totalPurchases > 0 ? totalRevenue / totalPurchases : 0;

  const uniqueBuyers = new Set(purchases.map((p: any) => p.buyerId)).size;

  return {
    totalPurchases,
    totalRevenue,
    averageOrderValue,
    uniqueBuyers,
  };
}

/**
 * Get stock snapshots for product
 */
export async function getProductStockSnapshots(
  pinnedProductId: string,
  limit: number = 50
) {
  return db.query.stockSnapshots.findMany({
    where: eq(schema.stockSnapshots.pinnedProductId, pinnedProductId as any),
    orderBy: desc(schema.stockSnapshots.createdAt),
    limit,
  });
}

/**
 * Get expired checkouts (for cleanup)
 */
export async function getExpiredCheckouts() {
  const now = new Date();
  return db.query.checkoutSessions.findMany({
    where: and(
      eq(schema.checkoutSessions.status, 'pending'),
      lt(schema.checkoutSessions.expiresAt, now)
    ),
  });
}

/**
 * Get payment methods for user
 */
export async function getUserPaymentMethods(userId: string) {
  return db.query.paymentMethods.findMany({
    where: eq(schema.paymentMethods.userId, userId as any),
    orderBy: desc(schema.paymentMethods.createdAt),
  });
}

/**
 * Get default payment method for user
 */
export async function getUserDefaultPaymentMethod(userId: string) {
  return db.query.paymentMethods.findFirst({
    where: and(
      eq(schema.paymentMethods.userId, userId as any),
      eq(schema.paymentMethods.isDefault, true)
    ),
  });
}

/**
 * Get checkout sessions for live session
 */
export async function getLiveSessionCheckouts(sessionId: string) {
  return db.query.checkoutSessions.findMany({
    where: eq(schema.checkoutSessions.sessionId, sessionId as any),
    with: {
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get completed checkout sessions for live session
 */
export async function getLiveSessionCompletedCheckouts(sessionId: string) {
  return db.query.checkoutSessions.findMany({
    where: and(
      eq(schema.checkoutSessions.sessionId, sessionId as any),
      eq(schema.checkoutSessions.status, 'completed')
    ),
    with: {
      pinnedProduct: {
        with: {
          product: true,
        },
      },
    },
  });
}

/**
 * Get seller's sales activity
 */
export async function getSellerSalesActivity(
  sellerId: string,
  limit: number = 100,
  offset: number = 0
) {
  return db.query.salesActivityLog.findMany({
    where: eq(schema.salesActivityLog.sessionId, sellerId as any),
    orderBy: desc(schema.salesActivityLog.createdAt),
    limit,
    offset,
  });
}

/**
 * Calculate total sales for seller
 */
export async function getSellerTotalSales(sellerId: string) {
  const activities = await db.query.salesActivityLog.findMany({
    where: eq(schema.salesActivityLog.sessionId, sellerId as any),
  });

  const totalSales = activities.reduce(
    (sum: number, a: any) => sum + parseFloat(a.amount?.toString() || '0'),
    0
  );

  return {
    totalSales,
    totalTransactions: activities.length,
  };
}

/**
 * Get checkout session by order ID
 */
export async function getCheckoutByOrderId(orderId: string) {
  const confirmation = await db.query.orderConfirmations.findFirst({
    where: eq(schema.orderConfirmations.orderId, orderId),
  });

  if (!confirmation) return null;

  return getCheckoutSessionWithDetails(confirmation.checkoutSessionId as string);
}
